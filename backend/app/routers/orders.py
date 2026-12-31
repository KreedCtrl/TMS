from datetime import datetime
from typing import List
import json
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, joinedload

from app import models, schemas
from app.core.database import get_db
from app.services.audit import log_order_event
from app.services.order_rules import (
    ensure_no_other_active_trip,
    ensure_schedule_is_free,
    schedule_window,
    validate_invoice_status,
    validate_status,
)
from app.services.order_service import (
    generate_next_order_number,
    normalize_and_validate_stops,
    sync_order_stops_in_place,
    validate_hold_rules,
)

router = APIRouter(tags=["Orders"])


def _search_pattern(value: str) -> str:
    if not value:
        return ""
    v = value.strip().replace("*", "%")
    return v if "%" in v else f"%{v}%"


@router.get("/orders/", response_model=List[schemas.Order])
def get_orders(
    order_number: str = Query(default=""),
    ref_number: str = Query(default=""),
    customer: str = Query(default=""),
    dispatcher: str = Query(default=""),
    status: str = Query(default=""),
    invoice_status: str = Query(default=""),
    added_by: str = Query(default=""),
    added_date: str = Query(default=""),
    truck: str = Query(default=""),
    db: Session = Depends(get_db),
):
    query = db.query(models.Order)
    if order_number:
        query = query.filter(models.Order.order_number.ilike(_search_pattern(order_number)))
    if ref_number:
        query = query.filter(models.Order.ref_number.ilike(_search_pattern(ref_number)))
    if customer:
        query = query.filter(models.Order.customer.ilike(_search_pattern(customer)))
    if dispatcher:
        query = query.filter(models.Order.dispatcher.ilike(_search_pattern(dispatcher)))
    if status:
        query = query.filter(models.Order.status == status)
    if invoice_status:
        query = query.filter(models.Order.invoice_status == invoice_status)
    if added_by:
        query = query.filter(models.Order.added_by.ilike(_search_pattern(added_by)))
    if truck:
        query = query.filter(models.Order.truck.ilike(_search_pattern(truck)))
    if added_date:
        date_prefix = added_date.strip()[:10]
        try:
            start_dt = datetime.strptime(date_prefix, "%Y-%m-%d")
            end_dt = start_dt.replace(hour=23, minute=59, second=59)
            query = query.filter(models.Order.added_at >= start_dt, models.Order.added_at <= end_dt)
        except ValueError:
            pass

    return (
        query.options(joinedload(models.Order.stops))
        .order_by(models.Order.id.desc())
        .all()
    )


@router.get("/orders/{order_id}", response_model=schemas.Order)
def get_order(order_id: int, db: Session = Depends(get_db)):
    db_order = (
        db.query(models.Order)
        .options(joinedload(models.Order.stops))
        .filter(models.Order.id == order_id)
        .first()
    )
    if not db_order:
        raise HTTPException(status_code=404, detail="Order not found.")
    return db_order


@router.get("/orders/{order_id}/logs", response_model=List[schemas.OrderLogOut])
def get_order_logs(order_id: int, db: Session = Depends(get_db)):
    exists = db.query(models.Order.id).filter(models.Order.id == order_id).first()
    if not exists:
        raise HTTPException(status_code=404, detail="Order not found.")
    return (
        db.query(models.OrderLog)
        .filter(models.OrderLog.order_id == order_id)
        .order_by(models.OrderLog.timestamp.desc(), models.OrderLog.id.desc())
        .all()
    )


@router.post("/orders/", response_model=schemas.Order)
def create_order(order: schemas.OrderCreate, force: bool = Query(default=False), db: Session = Depends(get_db)):
    normalized_stops = normalize_and_validate_stops(order.stops)
    actor = (order.addedBy or "Admin").strip() or "Admin"
    is_hold, hold_reason, hold_by = validate_hold_rules(order.isHold, order.holdReason, order.holdBy, actor)

    raw_order_num = (order.orderNumber or "").strip()
    if not raw_order_num or raw_order_num.upper() == "NEW":
        final_order_number = generate_next_order_number(db)
    else:
        final_order_number = raw_order_num

    status = (order.status or "AVAILABLE").strip().upper()
    if status == "VOID":
        truck = trailer = driver1 = driver2 = None
    else:
        truck = order.truck or None
        trailer = order.trailer or None
        driver1 = order.driver1 or None
        driver2 = order.driver2 or None
        if is_hold and truck:
            raise HTTPException(
                status_code=422,
                detail="O comandă aflată pe ON HOLD nu poate fi creată direct cu camion alocat sau în cursă.",
            )

    invoice_status = (order.invoiceStatus or "UNBILLABLE").strip().upper()
    validate_status(status, truck)
    validate_invoice_status(invoice_status, status)
    if not force:
        ensure_schedule_is_free(db, truck, schedule_window(normalized_stops), None)

    db_order = models.Order(
        order_number=final_order_number,
        ref_number=order.refNumber.strip(),
        customer=order.customer.strip(),
        dispatcher=order.dispatcher.strip(),
        truck=truck,
        trailer=trailer,
        driver1=driver1,
        driver2=driver2,
        status=status,
        invoice_status=invoice_status,
        added_by=actor,
        freight_type=order.freightType,
        weight=order.weight or 0.0,
        pallets=order.pallets or 0,
        ldm=order.ldm or 0.0,
        cases=order.cases or 0,
        is_hazmat=order.isHazmat,
        is_high_value=order.isHighValue,
        temp_type=order.tempType or "C",
        temp_min=order.tempMin,
        temp_max=order.tempMax,
        precool=order.precool,
        equipment_required=order.equipmentRequired,
        currency=order.currency or "EUR",
        rate_method=order.rateMethod or "Flat Rate",
        rate=order.rate or 0.0,
        rate_units=order.rateUnits if order.rateMethod != "Flat Rate" else 1.0,
        rate_qty_unit=order.rateQtyUnit or "Pallets",
        bill_to=(order.billTo or order.customer).strip(),
        is_hold=is_hold,
        hold_by=hold_by,
        hold_reason=hold_reason,
        revision=max(1, order.revision or 1),
        general_meta=json.dumps(order.generalMeta) if order.generalMeta is not None else None,
        extra_charges=order.extraCharges,
    )
    db.add(db_order)
    try:
        db.flush()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail=f"Order #{final_order_number} există deja în sistem.",
        ) from exc

    sync_order_stops_in_place(db, db_order, normalized_stops, increment_usage=True)
    log_order_event(
        db,
        db_order.id,
        action="Order Created",
        details=f"Order #{final_order_number} created for {db_order.customer} ({len(normalized_stops)} stops, €{db_order.rate:.2f}).",
        category="CREATE",
        user=actor,
    )
    if is_hold:
        log_order_event(
            db,
            db_order.id,
            action="Order Placed On Hold",
            details=f"Hold activated by {hold_by}: {hold_reason}",
            category="OPS",
            user=hold_by or actor,
        )

    db.commit()
    return get_order(db_order.id, db)


@router.put("/orders/{order_id}", response_model=schemas.Order)
def update_order(
    order_id: int,
    order: schemas.OrderCreate,
    force: bool = Query(default=False),
    db: Session = Depends(get_db),
):
    db_order = (
        db.query(models.Order)
        .options(joinedload(models.Order.stops))
        .filter(models.Order.id == order_id)
        .first()
    )
    if not db_order:
        raise HTTPException(status_code=404, detail="Order not found.")

    actor = (order.addedBy or db_order.added_by or "Admin").strip() or "Admin"
    is_hold, hold_reason, hold_by = validate_hold_rules(
        order.isHold,
        order.holdReason,
        order.holdBy or db_order.hold_by,
        actor,
    )

    new_status = (order.status or db_order.status or "AVAILABLE").strip().upper()
    old_status = (db_order.status or "AVAILABLE").upper()

    has_executed_stops = any(s.actual_in or s.actual_out for s in db_order.stops)
    if new_status == "VOID" and old_status != "VOID":
        if old_status in {"DELIVERED"} or db_order.invoice_status in {"INVOICED", "PAID"}:
            raise HTTPException(
                status_code=422,
                detail="O comandă deja livrată sau facturată nu poate fi anulată (VOID).",
            )
        if has_executed_stops:
            raise HTTPException(
                status_code=422,
                detail="Comanda are opriri deja executate (Actual In/Out) și nu poate fi anulată direct.",
            )

    old_rate = float(db_order.rate or 0.0)
    old_rate_method = db_order.rate_method
    old_rate_units = float(db_order.rate_units or 1.0)
    old_extra = db_order.extra_charges or ""
    old_bill_to = db_order.bill_to or ""
    old_hold = bool(db_order.is_hold)
    old_inv_status = db_order.invoice_status or "UNBILLABLE"
    old_problems: list = []
    if db_order.general_meta:
        try:
            old_problems = json.loads(db_order.general_meta).get("problems") or []
        except Exception:
            old_problems = []
    new_problems = (order.generalMeta or {}).get("problems") if isinstance(order.generalMeta, dict) else None

    new_bill_to = (order.billTo or order.customer).strip()
    new_rate = float(order.rate or 0.0)
    new_rate_units = float(order.rateUnits if order.rateMethod != "Flat Rate" else 1.0)
    new_extra = order.extraCharges or ""

    financial_changed = (
        abs(old_rate - new_rate) > 1e-6
        or old_rate_method != order.rateMethod
        or abs(old_rate_units - new_rate_units) > 1e-6
        or old_extra != new_extra
        or old_bill_to != new_bill_to
    )

    if new_status == "VOID":
        final_truck = final_trailer = final_driver1 = final_driver2 = None
        final_inv_status = "UNBILLABLE"
    else:
        final_truck = order.truck or None
        final_trailer = order.trailer or None
        final_driver1 = order.driver1 or None
        final_driver2 = order.driver2 or None
        final_inv_status = (order.invoiceStatus or db_order.invoice_status or "UNBILLABLE").strip().upper()
        if old_status == "VOID" and new_status == "AVAILABLE" and final_truck:
            final_truck = final_trailer = final_driver1 = final_driver2 = None
        if is_hold and not old_hold and new_status in {"IN PROGRESS"}:
            raise HTTPException(
                status_code=422,
                detail="Nu puteți pune pe ON HOLD o comandă aflată deja IN PROGRESS.",
            )
        if is_hold and final_truck and not db_order.truck:
            raise HTTPException(
                status_code=422,
                detail="Nu puteți aloca un camion unei comenzi aflate pe ON HOLD.",
            )

    validate_status(new_status, final_truck, old_status, has_executed_stops)
    validate_invoice_status(final_inv_status, new_status)
    if final_truck and final_truck != db_order.truck:
        if new_status == "IN PROGRESS":
            ensure_no_other_active_trip(db, final_truck, db_order.id)
        if not force:
            ensure_schedule_is_free(db, final_truck, schedule_window(order.stops), db_order.id)

    db_order.ref_number = order.refNumber.strip()
    db_order.customer = order.customer.strip()
    db_order.dispatcher = order.dispatcher.strip()
    db_order.truck = final_truck
    db_order.trailer = final_trailer
    db_order.driver1 = final_driver1
    db_order.driver2 = final_driver2
    db_order.status = new_status
    db_order.invoice_status = final_inv_status
    db_order.freight_type = order.freightType
    db_order.weight = order.weight or 0.0
    db_order.pallets = order.pallets or 0
    db_order.ldm = order.ldm or 0.0
    db_order.cases = order.cases or 0
    db_order.is_hazmat = order.isHazmat
    db_order.is_high_value = order.isHighValue
    db_order.temp_type = order.tempType or "C"
    db_order.temp_min = order.tempMin
    db_order.temp_max = order.tempMax
    db_order.precool = order.precool
    db_order.equipment_required = order.equipmentRequired
    db_order.currency = order.currency or "EUR"
    db_order.rate_method = order.rateMethod or "Flat Rate"
    db_order.rate = new_rate
    db_order.rate_units = new_rate_units
    db_order.rate_qty_unit = order.rateQtyUnit or "Pallets"
    db_order.bill_to = new_bill_to
    db_order.is_hold = is_hold
    db_order.hold_by = hold_by
    db_order.hold_reason = hold_reason
    if financial_changed:
        db_order.revision = (db_order.revision or 1) + 1
    if order.generalMeta is not None:
        db_order.general_meta = json.dumps(order.generalMeta)
    if order.extraCharges is not None:
        db_order.extra_charges = order.extraCharges

    sync_order_stops_in_place(db, db_order, order.stops, increment_usage=False)

    if old_hold != is_hold:
        if is_hold:
            log_order_event(
                db,
                db_order.id,
                action="Order Placed On Hold",
                details=f"Hold ON ({hold_reason})",
                category="OPS",
                user=hold_by or actor,
            )
        else:
            log_order_event(
                db,
                db_order.id,
                action="Order Hold Released",
                details="Operational hold removed.",
                category="OPS",
                user=actor,
            )

    if financial_changed:
        log_order_event(
            db,
            db_order.id,
            action=f"Updated Rating (Rev #{db_order.revision})",
            details=f"Method: {db_order.rate_method}, Rate: €{old_rate:.2f} -> €{new_rate:.2f}, Bill To: {new_bill_to}",
            category="FINANCE",
            user=actor,
        )

    if old_inv_status != final_inv_status:
        log_order_event(
            db,
            db_order.id,
            action="Invoice Status Changed",
            details=f"Invoice status changed from {old_inv_status} to {final_inv_status}.",
            category="FINANCE",
            user=actor,
        )

    if new_problems is not None and json.dumps(old_problems, sort_keys=True) != json.dumps(new_problems, sort_keys=True):
        open_cnt = sum(1 for p in new_problems if isinstance(p, dict) and p.get("status") == "OPEN")
        log_order_event(
            db,
            db_order.id,
            action="Problems Updated",
            details=f"Excepții operaționale actualizate ({len(new_problems)} total, {open_cnt} active).",
            category="PROBLEM",
            user=actor,
        )

    if old_status != new_status:
        log_order_event(
            db,
            db_order.id,
            action=f"Status Changed: {new_status}",
            details=f"Order status transitioned from {old_status} to {new_status}.",
            category="OPS",
            user=actor,
        )
    elif not financial_changed and old_hold == is_hold and old_inv_status == final_inv_status:
        log_order_event(
            db,
            db_order.id,
            action="Order Updated",
            details=f"Updated order details / stops for {db_order.customer}.",
            category="UPDATE",
            user=actor,
        )

    db.commit()
    return get_order(db_order.id, db)
