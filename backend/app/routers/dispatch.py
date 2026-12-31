from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session, joinedload

from app import models, schemas
from app.core.database import get_db
from app.core.datetime_utils import normalize_datetime_str, parse_tms_datetime
from app.services.audit import log_order_event
from app.services.order_rules import ensure_no_other_active_trip, ensure_schedule_is_free, schedule_window

router = APIRouter(tags=["Dispatch & Execution"])


@router.put("/orders/{order_id}/assign/{pu_id}", response_model=schemas.Order)
def assign_order_to_power_unit(
    order_id: int,
    pu_id: int,
    force: bool = Query(default=False),
    db: Session = Depends(get_db),
):
    db_order = (
        db.query(models.Order)
        .options(joinedload(models.Order.stops))
        .filter(models.Order.id == order_id)
        .first()
    )
    db_pu = db.query(models.DbPowerUnit).filter(models.DbPowerUnit.id == pu_id).first()

    if not db_order:
        raise HTTPException(status_code=404, detail="Order not found.")
    if not db_pu:
        raise HTTPException(status_code=404, detail="Power Unit not found.")
    if (db_pu.status or "ACTIVE").upper() == "INACTIVE":
        raise HTTPException(status_code=422, detail="Power Unit-ul selectat este INACTIVE și nu poate prelua comenzi.")
    if db_order.is_hold:
        raise HTTPException(
            status_code=422,
            detail=f"Comanda #{db_order.order_number} este pe ON HOLD ({db_order.hold_reason or 'fără motiv'}) și nu poate fi alocată.",
        )
    if db_order.status in {"DELIVERED", "VOID"}:
        raise HTTPException(
            status_code=422,
            detail=f"Nu se poate aloca o unitate unei comenzi cu status {db_order.status}.",
        )

    truck = db.query(models.DbTruck).filter(models.DbTruck.id == db_pu.truck_id).first()
    trailer = db.query(models.DbTrailer).filter(models.DbTrailer.id == db_pu.trailer_id).first() if db_pu.trailer_id else None
    driver1 = db.query(models.DbDriver).filter(models.DbDriver.id == db_pu.driver_id).first()
    driver2 = db.query(models.DbDriver).filter(models.DbDriver.id == db_pu.driver2_id).first() if db_pu.driver2_id else None

    has_started = any(s.actual_in or s.actual_out for s in db_order.stops)
    truck_number = truck.unit_number if truck else db_pu.name
    if has_started:
        ensure_no_other_active_trip(db, truck_number, db_order.id)
    if not force:
        ensure_schedule_is_free(db, truck_number, schedule_window(db_order.stops), db_order.id)

    db_order.status = "IN PROGRESS" if has_started else "PREASSIGNED"
    db_order.truck = truck_number
    db_order.trailer = trailer.unit_number if trailer else None
    db_order.driver1 = driver1.name if driver1 else None
    db_order.driver2 = driver2.name if driver2 else None

    log_order_event(
        db,
        db_order.id,
        action="Power Unit Assigned",
        details=f"Assigned Trk {db_order.truck} / Trl {db_order.trailer or 'None'} (Driver: {db_order.driver1 or 'N/A'}).",
        category="OPS",
    )

    db.commit()
    db.refresh(db_order)
    return db_order


@router.put("/orders/{order_id}/dispatch", response_model=schemas.Order)
def dispatch_order(order_id: int, db: Session = Depends(get_db)):
    db_order = (
        db.query(models.Order)
        .options(joinedload(models.Order.stops))
        .filter(models.Order.id == order_id)
        .first()
    )
    if not db_order:
        raise HTTPException(status_code=404, detail="Order not found.")
    if db_order.is_hold:
        raise HTTPException(
            status_code=422,
            detail=f"Comanda #{db_order.order_number} este pe ON HOLD ({db_order.hold_reason or ''}) și nu poate fi dispecerizată.",
        )
    if not db_order.truck:
        raise HTTPException(status_code=422, detail="Alocați un Power Unit înainte de dispatch.")
    if db_order.status in {"VOID", "DELIVERED"}:
        raise HTTPException(status_code=422, detail=f"Nu se poate dispeceriza o comandă cu status {db_order.status}.")

    ensure_no_other_active_trip(db, db_order.truck, db_order.id)
    db_order.status = "IN PROGRESS"
    log_order_event(
        db,
        db_order.id,
        action="Order Dispatched",
        details=f"Dispatched manually on Truck {db_order.truck} ({db_order.driver1 or 'N/A'}).",
        category="OPS",
    )
    db.commit()
    db.refresh(db_order)
    return db_order


@router.put("/orders/{order_id}/unassign")
def unassign_order_from_fleet(order_id: int, db: Session = Depends(get_db)):
    db_order = (
        db.query(models.Order)
        .options(joinedload(models.Order.stops))
        .filter(models.Order.id == order_id)
        .first()
    )
    if not db_order:
        raise HTTPException(status_code=404, detail="Order not found.")
    if db_order.status in {"DELIVERED", "VOID"}:
        raise HTTPException(
            status_code=422,
            detail=f"Comanda #{db_order.order_number} este {db_order.status} și nu poate fi dezalocată.",
        )
    if any(s.actual_in or s.actual_out for s in db_order.stops):
        raise HTTPException(
            status_code=422,
            detail="Comanda are deja timpi reali (Actual In/Out) înregistrați pe opriri. Ștergeți timpii reali din Dispatch Console înainte de Unassign.",
        )

    prev_truck = db_order.truck
    prev_driver = db_order.driver1
    db_order.status = "AVAILABLE"
    db_order.truck = None
    db_order.trailer = None
    db_order.driver1 = None
    db_order.driver2 = None

    if prev_truck or prev_driver:
        log_order_event(
            db,
            db_order.id,
            action="Power Unit Unassigned",
            details=f"Unassigned Truck {prev_truck or 'N/A'} / Driver {prev_driver or 'N/A'}. Order returned to AVAILABLE.",
            category="OPS",
        )

    db.commit()
    return {"status": "success", "message": "Order unassigned successfully"}


@router.put("/stops/{stop_id}/actuals", response_model=schemas.Stop)
def update_stop_actuals(stop_id: int, payload: schemas.StopActualsUpdate, db: Session = Depends(get_db)):
    db_stop = db.query(models.Stop).filter(models.Stop.id == stop_id).first()
    if not db_stop:
        raise HTTPException(status_code=404, detail="Stop not found.")

    db_order = db.query(models.Order).filter(models.Order.id == db_stop.order_id).first()
    if not db_order:
        raise HTTPException(status_code=404, detail="Parent order not found.")
    if db_order.is_hold:
        raise HTTPException(
            status_code=422,
            detail=f"Comanda #{db_order.order_number} este pe ON HOLD și nu permite actualizarea execuției.",
        )
    if db_order.status == "VOID":
        raise HTTPException(status_code=422, detail="Comanda este VOID și nu permite actualizarea execuției.")

    order_stops = (
        db.query(models.Stop)
        .filter(models.Stop.order_id == db_order.id)
        .order_by(models.Stop.sequence)
        .all()
    )
    if not order_stops:
        raise HTTPException(status_code=422, detail="Order has no stops.")

    stop_idx = next((i for i, s in enumerate(order_stops) if s.id == db_stop.id), -1)

    # Determine new actual_in / actual_out allowing explicit clear (empty string or null)
    new_in = db_stop.actual_in
    new_out = db_stop.actual_out

    if "actualIn" in payload.model_fields_set:
        new_in = normalize_datetime_str(payload.actualIn, "Actual In")
    if "actualOut" in payload.model_fields_set:
        new_out = normalize_datetime_str(payload.actualOut, "Actual Out")

    if new_out and not new_in:
        raise HTTPException(
            status_code=422,
            detail="Nu puteți seta timpul de plecare (Actual Out) fără timpul de sosire (Actual In).",
        )

    # Enforce chronological consistency on the same stop
    if new_in and new_out:
        dt_in = parse_tms_datetime(new_in)
        dt_out = parse_tms_datetime(new_out)
        if dt_in and dt_out and dt_out < dt_in:
            raise HTTPException(
                status_code=422,
                detail=f"Actual Out ({new_out}) nu poate fi cronologic înainte de Actual In ({new_in}).",
            )

    # Enforce sequential execution across stops
    if stop_idx > 0 and (new_in or new_out):
        prev_stop = order_stops[stop_idx - 1]
        if not prev_stop.actual_out:
            raise HTTPException(
                status_code=422,
                detail=f"Stopul anterior (#{prev_stop.sequence} {prev_stop.city}) nu are completat 'Actual Out'.",
            )
        dt_prev_out = parse_tms_datetime(prev_stop.actual_out)
        dt_curr_in = parse_tms_datetime(new_in)
        if dt_prev_out and dt_curr_in and dt_curr_in < dt_prev_out:
            raise HTTPException(
                status_code=422,
                detail=f"Actual In ({new_in}) la Stop #{db_stop.sequence} nu poate fi înaintea plecării de la Stop #{prev_stop.sequence} ({prev_stop.actual_out}).",
            )

    # Prevent clearing Actual Out if a subsequent stop already started
    if stop_idx >= 0 and stop_idx < len(order_stops) - 1 and not new_out:
        next_stop = order_stops[stop_idx + 1]
        if next_stop.actual_in or next_stop.actual_out:
            raise HTTPException(
                status_code=422,
                detail=f"Nu puteți șterge Actual Out la Stop #{db_stop.sequence} deoarece Stop #{next_stop.sequence} are deja timpi înregistrați.",
            )

    if (new_in or new_out) and not db_order.truck:
        raise HTTPException(status_code=422, detail="Alocați un camion înainte de a înregistra timpii reali.")

    db_stop.actual_in = new_in
    db_stop.actual_out = new_out

    # Server-authoritative order lifecycle inference
    first_stop = order_stops[0]
    last_stop = order_stops[-1]
    prev_status = db_order.status

    if last_stop.actual_out:
        db_order.status = "DELIVERED"
        if db_order.invoice_status == "UNBILLABLE":
            db_order.invoice_status = "PENDING"
    elif first_stop.actual_in:
        db_order.status = "IN PROGRESS"
        if prev_status == "DELIVERED" and db_order.invoice_status == "PENDING":
            db_order.invoice_status = "UNBILLABLE"
    else:
        if prev_status in {"IN PROGRESS", "DELIVERED"}:
            db_order.status = "PREASSIGNED" if db_order.truck else "AVAILABLE"
            if db_order.invoice_status == "PENDING":
                db_order.invoice_status = "UNBILLABLE"

    if prev_status == "DELIVERED" and db_order.status != "DELIVERED" and db_order.invoice_status != "UNBILLABLE":
        raise HTTPException(
            status_code=422,
            detail=f"Livrarea nu poate fi anulată: comanda are statusul de facturare {db_order.invoice_status}.",
        )
    if db_order.status == "IN PROGRESS" and prev_status != "IN PROGRESS":
        with db.no_autoflush:
            ensure_no_other_active_trip(db, db_order.truck, db_order.id)

    log_order_event(
        db,
        db_order.id,
        action=f"Stop #{db_stop.sequence} ({db_stop.stop_type}) Actuals",
        details=f"{db_stop.country or 'RO'}-{db_stop.zip_code} {db_stop.city} -> In: {new_in or '—'} | Out: {new_out or '—'} (Order Status: {db_order.status})",
        category="OPS",
    )

    db.commit()
    db.refresh(db_stop)
    return db_stop
