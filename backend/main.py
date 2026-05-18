from fastapi import FastAPI, Depends, HTTPException, Query
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import inspect, text
from fastapi.middleware.cors import CORSMiddleware
from typing import List
from datetime import datetime
import json
import os

import models, schemas
from database import SessionLocal, engine

models.Base.metadata.create_all(bind=engine)


def _table_columns(insp, table: str) -> set:
    if table not in insp.get_table_names():
        return set()
    return {c["name"] for c in insp.get_columns(table)}


def _add_column(conn, insp, table: str, column: str, ddl: str) -> None:
    if column not in _table_columns(insp, table):
        conn.execute(text(ddl))


def _migrate_sqlite() -> None:
    """Add columns introduced after first DB create (SQLite has no ALTER migration framework)."""
    if engine.dialect.name != "sqlite":
        return
    with engine.begin() as conn:
        insp = inspect(conn)

        for column, ddl in [
            ("invoice_status", "ALTER TABLE orders ADD COLUMN invoice_status VARCHAR DEFAULT 'UNBILLABLE'"),
            ("added_by", "ALTER TABLE orders ADD COLUMN added_by VARCHAR"),
            ("added_at", "ALTER TABLE orders ADD COLUMN added_at DATETIME"),
            ("rate_units", "ALTER TABLE orders ADD COLUMN rate_units FLOAT DEFAULT 1.0"),
            ("general_meta", "ALTER TABLE orders ADD COLUMN general_meta TEXT"),
            ("truck", "ALTER TABLE orders ADD COLUMN truck VARCHAR"),
            ("trailer", "ALTER TABLE orders ADD COLUMN trailer VARCHAR"),
            ("driver1", "ALTER TABLE orders ADD COLUMN driver1 VARCHAR"),
            ("driver2", "ALTER TABLE orders ADD COLUMN driver2 VARCHAR"),
            ("is_high_value", "ALTER TABLE orders ADD COLUMN is_high_value BOOLEAN DEFAULT 0"),
            ("extra_charges", "ALTER TABLE orders ADD COLUMN extra_charges TEXT"),
        ]:
            _add_column(conn, insp, "orders", column, ddl)

        _add_column(conn, insp, "stops", "extra_json", "ALTER TABLE stops ADD COLUMN extra_json TEXT")
        _add_column(conn, insp, "stops", "actual_in", "ALTER TABLE stops ADD COLUMN actual_in VARCHAR")
        _add_column(conn, insp, "stops", "actual_out", "ALTER TABLE stops ADD COLUMN actual_out VARCHAR")

        for column, ddl in [
            ("dot_number", "ALTER TABLE customers ADD COLUMN dot_number VARCHAR"),
            ("rating", "ALTER TABLE customers ADD COLUMN rating VARCHAR DEFAULT 'N'"),
            ("city", "ALTER TABLE customers ADD COLUMN city VARCHAR"),
            ("state", "ALTER TABLE customers ADD COLUMN state VARCHAR"),
            ("zip_code", "ALTER TABLE customers ADD COLUMN zip_code VARCHAR"),
            ("status", "ALTER TABLE customers ADD COLUMN status VARCHAR DEFAULT 'ACTIVE'"),
        ]:
            _add_column(conn, insp, "customers", column, ddl)

        for column, ddl in [
            ("office", "ALTER TABLE dispatchers ADD COLUMN office VARCHAR"),
            ("manager", "ALTER TABLE dispatchers ADD COLUMN manager VARCHAR"),
            ("status", "ALTER TABLE dispatchers ADD COLUMN status VARCHAR DEFAULT 'ACTIVE'"),
        ]:
            _add_column(conn, insp, "dispatchers", column, ddl)

        _add_column(conn, insp, "trucks", "plate_number", "ALTER TABLE trucks ADD COLUMN plate_number VARCHAR")
        _add_column(conn, insp, "trailers", "plate_number", "ALTER TABLE trailers ADD COLUMN plate_number VARCHAR")


_migrate_sqlite()

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=os.getenv("CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173").split(","),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

@app.get("/health", response_model=schemas.HealthStatus)
def healthcheck():
    return {"status": "ok"}

@app.get("/customers/", response_model=List[schemas.Customer])
def get_customers(db: Session = Depends(get_db)):
    return db.query(models.DbCustomer).all()

@app.post("/customers/", response_model=schemas.Customer)
def create_customer(item: schemas.CustomerCreate, db: Session = Depends(get_db)):
    db_item = models.DbCustomer(**item.model_dump(by_alias=True))
    db.add(db_item)
    db.commit()
    db.refresh(db_item)
    return db_item

@app.put("/customers/{item_id}", response_model=schemas.Customer)
def update_customer(item_id: int, item: schemas.CustomerCreate, db: Session = Depends(get_db)):
    db_item = db.query(models.DbCustomer).filter(models.DbCustomer.id == item_id).first()
    for k, v in item.model_dump(by_alias=True).items():
        setattr(db_item, k, v)
    db.commit()
    return db_item

@app.get("/dispatchers/", response_model=List[schemas.Dispatcher])
def get_dispatchers(db: Session = Depends(get_db)):
    return db.query(models.DbDispatcher).all()

@app.post("/dispatchers/", response_model=schemas.Dispatcher)
def create_dispatcher(item: schemas.DispatcherCreate, db: Session = Depends(get_db)):
    db_item = models.DbDispatcher(**item.model_dump(by_alias=True))
    db.add(db_item)
    db.commit()
    db.refresh(db_item)
    return db_item

@app.put("/dispatchers/{item_id}", response_model=schemas.Dispatcher)
def update_dispatcher(item_id: int, item: schemas.DispatcherCreate, db: Session = Depends(get_db)):
    db_item = db.query(models.DbDispatcher).filter(models.DbDispatcher.id == item_id).first()
    for k, v in item.model_dump(by_alias=True).items():
        setattr(db_item, k, v)
    db.commit()
    return db_item

@app.get("/locations/", response_model=List[schemas.Location])
def get_locations(db: Session = Depends(get_db)):
    return db.query(models.DbLocation).all()

@app.post("/locations/", response_model=schemas.Location)
def create_location(item: schemas.LocationCreate, db: Session = Depends(get_db)):
    db_item = models.DbLocation(**item.model_dump(by_alias=True))
    db.add(db_item)
    db.commit()
    db.refresh(db_item)
    return db_item

@app.put("/locations/{item_id}", response_model=schemas.Location)
def update_location(item_id: int, item: schemas.LocationCreate, db: Session = Depends(get_db)):
    db_item = db.query(models.DbLocation).filter(models.DbLocation.id == item_id).first()
    for k, v in item.model_dump(by_alias=True).items():
        setattr(db_item, k, v)
    db.commit()
    return db_item

@app.get("/freight_types/", response_model=List[schemas.FreightType])
def get_freight_types(db: Session = Depends(get_db)):
    return db.query(models.DbFreightType).all()

@app.post("/freight_types/", response_model=schemas.FreightType)
def create_freight_type(item: schemas.FreightTypeCreate, db: Session = Depends(get_db)):
    db_item = models.DbFreightType(**item.model_dump(by_alias=True))
    db.add(db_item)
    db.commit()
    db.refresh(db_item)
    return db_item

@app.put("/freight_types/{item_id}", response_model=schemas.FreightType)
def update_freight_type(item_id: int, item: schemas.FreightTypeCreate, db: Session = Depends(get_db)):
    db_item = db.query(models.DbFreightType).filter(models.DbFreightType.id == item_id).first()
    for k, v in item.model_dump(by_alias=True).items():
        setattr(db_item, k, v)
    db.commit()
    return db_item

@app.get("/equipment_types/", response_model=List[schemas.EquipmentType])
def get_equipment_types(db: Session = Depends(get_db)):
    return db.query(models.DbEquipmentType).all()

@app.post("/equipment_types/", response_model=schemas.EquipmentType)
def create_equipment_type(item: schemas.EquipmentTypeCreate, db: Session = Depends(get_db)):
    db_item = models.DbEquipmentType(**item.model_dump(by_alias=True))
    db.add(db_item)
    db.commit()
    db.refresh(db_item)
    return db_item

@app.put("/equipment_types/{item_id}", response_model=schemas.EquipmentType)
def update_equipment_type(item_id: int, item: schemas.EquipmentTypeCreate, db: Session = Depends(get_db)):
    db_item = db.query(models.DbEquipmentType).filter(models.DbEquipmentType.id == item_id).first()
    for k, v in item.model_dump(by_alias=True).items():
        setattr(db_item, k, v)
    db.commit()
    return db_item

@app.get("/drivers/", response_model=List[schemas.Driver])
def get_drivers(db: Session = Depends(get_db)):
    return db.query(models.DbDriver).all()

@app.post("/drivers/", response_model=schemas.Driver)
def create_driver(item: schemas.DriverCreate, db: Session = Depends(get_db)):
    db_item = models.DbDriver(**item.model_dump(by_alias=True))
    db.add(db_item)
    db.commit()
    db.refresh(db_item)
    return db_item

@app.put("/drivers/{item_id}", response_model=schemas.Driver)
def update_driver(item_id: int, item: schemas.DriverCreate, db: Session = Depends(get_db)):
    db_item = db.query(models.DbDriver).filter(models.DbDriver.id == item_id).first()
    for k, v in item.model_dump(by_alias=True).items():
        setattr(db_item, k, v)
    db.commit()
    return db_item

@app.get("/trucks/", response_model=List[schemas.Truck])
def get_trucks(db: Session = Depends(get_db)):
    return db.query(models.DbTruck).all()

@app.post("/trucks/", response_model=schemas.Truck)
def create_truck(item: schemas.TruckCreate, db: Session = Depends(get_db)):
    db_item = models.DbTruck(**item.model_dump(by_alias=True))
    db.add(db_item)
    db.commit()
    db.refresh(db_item)
    return db_item

@app.put("/trucks/{item_id}", response_model=schemas.Truck)
def update_truck(item_id: int, item: schemas.TruckCreate, db: Session = Depends(get_db)):
    db_item = db.query(models.DbTruck).filter(models.DbTruck.id == item_id).first()
    for k, v in item.model_dump(by_alias=True).items():
        setattr(db_item, k, v)
    db.commit()
    return db_item

@app.get("/trailers/", response_model=List[schemas.Trailer])
def get_trailers(db: Session = Depends(get_db)):
    return db.query(models.DbTrailer).all()

@app.post("/trailers/", response_model=schemas.Trailer)
def create_trailer(item: schemas.TrailerCreate, db: Session = Depends(get_db)):
    db_item = models.DbTrailer(**item.model_dump(by_alias=True))
    db.add(db_item)
    db.commit()
    db.refresh(db_item)
    return db_item

@app.put("/trailers/{item_id}", response_model=schemas.Trailer)
def update_trailer(item_id: int, item: schemas.TrailerCreate, db: Session = Depends(get_db)):
    db_item = db.query(models.DbTrailer).filter(models.DbTrailer.id == item_id).first()
    for k, v in item.model_dump(by_alias=True).items():
        setattr(db_item, k, v)
    db.commit()
    return db_item

@app.get("/power_units/", response_model=List[schemas.PowerUnit])
def get_power_units(db: Session = Depends(get_db)):
    return db.query(models.DbPowerUnit).all()

@app.post("/power_units/", response_model=schemas.PowerUnit)
def create_power_unit(item: schemas.PowerUnitCreate, db: Session = Depends(get_db)):
    db_item = models.DbPowerUnit(**item.model_dump(by_alias=True))
    db.add(db_item)
    db.commit()
    db.refresh(db_item)
    return db_item

@app.put("/power_units/{item_id}", response_model=schemas.PowerUnit)
def update_power_unit(item_id: int, item: schemas.PowerUnitCreate, db: Session = Depends(get_db)):
    db_item = db.query(models.DbPowerUnit).filter(models.DbPowerUnit.id == item_id).first()
    for k, v in item.model_dump(by_alias=True).items():
        setattr(db_item, k, v)
    db.commit()
    return db_item

@app.delete("/power_units/{item_id}")
def delete_power_unit(item_id: int, db: Session = Depends(get_db)):
    db_item = db.query(models.DbPowerUnit).filter(models.DbPowerUnit.id == item_id).first()
    if not db_item:
        raise HTTPException(status_code=404, detail="Power Unit not found")
    
    
    db.delete(db_item)
    db.commit()
    return {"status": "success", "message": "Power Unit deleted successfully"}

def _search_pattern(value: str) -> str:
    if not value:
        return ""
    v = value.strip().replace("*", "%")
    if "%" not in v:
        return f"%{v}%"
    return v


@app.get("/orders/", response_model=List[schemas.Order])
def get_orders(
    order_number: str = Query(default=""),
    ref_number: str = Query(default=""),
    customer: str = Query(default=""),
    dispatcher: str = Query(default=""),
    status: str = Query(default=""),
    invoice_status: str = Query(default=""),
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
    return (
        query.options(joinedload(models.Order.stops))
        .order_by(models.Order.id.desc())
        .all()
    )

@app.get("/orders/{order_id}", response_model=schemas.Order)
def get_order(order_id: int, db: Session = Depends(get_db)):
    db_order = (
        db.query(models.Order)
        .options(joinedload(models.Order.stops))
        .filter(models.Order.id == order_id)
        .first()
    )
    if not db_order:
        raise HTTPException(status_code=404, detail="Order not found")
    return db_order

def _apply_order_payload(db_order: models.Order, order: schemas.OrderCreate):
    final_bill_to = order.billTo if order.billTo else order.customer
    db_order.order_number = order.orderNumber
    db_order.ref_number = order.refNumber
    db_order.customer = order.customer
    db_order.dispatcher = order.dispatcher
    db_order.truck = order.truck
    db_order.trailer = order.trailer
    db_order.driver1 = order.driver1
    db_order.driver2 = order.driver2
    db_order.status = order.status
    db_order.invoice_status = order.invoiceStatus
    db_order.freight_type = order.freightType
    db_order.weight = order.weight
    db_order.pallets = order.pallets
    db_order.cases = order.cases
    db_order.is_hazmat = order.isHazmat
    db_order.is_high_value = order.isHighValue
    db_order.temp_type = order.tempType
    db_order.temp_min = order.tempMin
    db_order.temp_max = order.tempMax
    db_order.precool = order.precool
    db_order.equipment_required = order.equipmentRequired
    db_order.rate_method = order.rateMethod
    db_order.rate = order.rate
    db_order.rate_units = order.rateUnits
    db_order.bill_to = final_bill_to
    db_order.is_hold = order.isHold
    db_order.hold_reason = order.holdReason
    db_order.revision = order.revision
    if order.addedBy:
        db_order.added_by = order.addedBy
    if order.generalMeta is not None:
        db_order.general_meta = json.dumps(order.generalMeta)
    if order.extraCharges is not None:
        db_order.extra_charges = order.extraCharges

def _normalize_and_validate_stops(stops: List[schemas.StopCreate]) -> List[schemas.StopCreate]:
    if len(stops) < 2:
        raise HTTPException(status_code=422, detail="Order must contain at least 2 stops.")

    first_type = (stops[0].stopType or "").strip().upper()
    last_type = (stops[-1].stopType or "").strip().upper()
    if first_type != "PU":
        raise HTTPException(status_code=422, detail="First stop must be PU.")
    if last_type != "DEL":
        raise HTTPException(status_code=422, detail="Last stop must be DEL.")

    normalized: List[schemas.StopCreate] = []
    for idx, stop in enumerate(stops, start=1):
        data = stop.model_dump()
        data["sequence"] = idx
        data["stopType"] = (stop.stopType or "").strip().upper()
        normalized.append(schemas.StopCreate.model_validate(data))
    return normalized

def _replace_order_stops(db: Session, db_order: models.Order, stops: List[schemas.StopCreate]):
    db.query(models.Stop).filter(models.Stop.order_id == db_order.id).delete()
    normalized_stops = _normalize_and_validate_stops(stops)
    for stop in normalized_stops:
        extra = json.dumps(stop.stopMeta) if stop.stopMeta else None
        db_stop = models.Stop(
            order_id=db_order.id,
            sequence=stop.sequence,
            stop_type=stop.stopType,
            location_name=stop.locationName,
            address1=stop.address1,
            address2=stop.address2,
            city=stop.city,
            state=stop.state,
            zip_code=stop.zipCode,
            date_from=stop.dateFrom,
            time_from=stop.timeFrom,
            date_till=stop.dateTill,
            time_till=stop.timeTill,
            contact_name=stop.contactName,
            phone=stop.phone,
            email=stop.email,
            is_strict=stop.isStrict,
            notes=stop.notes,
            extra_json=extra,
        )
        db.add(db_stop)

@app.post("/orders/", response_model=schemas.Order)
def create_order(order: schemas.OrderCreate, db: Session = Depends(get_db)):
    normalized_stops = _normalize_and_validate_stops(order.stops)
    final_order_number = order.orderNumber
    if final_order_number == "NEW" or final_order_number == "":
        count = db.query(models.Order).count()
        final_order_number = f"{count + 1:06d}"

    db_order = models.Order(
        order_number=final_order_number,
        ref_number=order.refNumber,
        customer=order.customer,
        dispatcher=order.dispatcher,
        truck=order.truck,
        trailer=order.trailer,
        driver1=order.driver1,
        driver2=order.driver2,
        status=order.status,
        invoice_status=order.invoiceStatus,
        added_by=order.addedBy or "Admin",
        added_at=datetime.utcnow(),
        freight_type=order.freightType,
        weight=order.weight,
        pallets=order.pallets,
        cases=order.cases,
        is_hazmat=order.isHazmat,
        is_high_value=order.isHighValue,
        temp_type=order.tempType,
        temp_min=order.tempMin,
        temp_max=order.tempMax,
        precool=order.precool,
        equipment_required=order.equipmentRequired,
        rate_method=order.rateMethod,
        rate=order.rate,
        rate_units=order.rateUnits,
        bill_to=order.billTo if order.billTo else order.customer,
        is_hold=order.isHold,
        hold_reason=order.holdReason,
        revision=order.revision,
        general_meta=json.dumps(order.generalMeta) if order.generalMeta else None,
        extra_charges=order.extraCharges,
    )
    db.add(db_order)
    db.commit()
    db.refresh(db_order)
    _replace_order_stops(db, db_order, normalized_stops)
    db.commit()
    db.refresh(db_order)
    return db_order

@app.put("/orders/{order_id}", response_model=schemas.Order)
def update_order(order_id: int, order: schemas.OrderCreate, db: Session = Depends(get_db)):
    db_order = db.query(models.Order).filter(models.Order.id == order_id).first()
    if not db_order:
        raise HTTPException(status_code=404, detail="Order not found")
    normalized_stops = _normalize_and_validate_stops(order.stops)
    _apply_order_payload(db_order, order)
    _replace_order_stops(db, db_order, normalized_stops)
    db.commit()
    db.refresh(db_order)
    return db_order

@app.put("/orders/{order_id}/assign/{pu_id}", response_model=schemas.Order)
def assign_order_to_power_unit(order_id: int, pu_id: int, db: Session = Depends(get_db)):
    db_order = db.query(models.Order).filter(models.Order.id == order_id).first()
    db_pu = db.query(models.DbPowerUnit).filter(models.DbPowerUnit.id == pu_id).first()
    
    if not db_order:
        raise HTTPException(status_code=404, detail="Order not found")
    if not db_pu:
        raise HTTPException(status_code=404, detail="Power Unit not found")
        
    truck = db.query(models.DbTruck).filter(models.DbTruck.id == db_pu.truck_id).first()
    trailer = db.query(models.DbTrailer).filter(models.DbTrailer.id == db_pu.trailer_id).first() if db_pu.trailer_id else None
    driver1 = db.query(models.DbDriver).filter(models.DbDriver.id == db_pu.driver_id).first()
    driver2 = db.query(models.DbDriver).filter(models.DbDriver.id == db_pu.driver2_id).first() if db_pu.driver2_id else None

    db_order.status = "PREASSIGNED"
    db_order.truck = truck.unit_number if truck else ""
    db_order.trailer = trailer.unit_number if trailer else ""
    db_order.driver1 = driver1.name if driver1 else ""
    db_order.driver2 = driver2.name if driver2 else ""
    
    db.commit()
    db.refresh(db_order)
    return db_order

@app.put("/orders/{order_id}/dispatch", response_model=schemas.Order)
def dispatch_order(order_id: int, db: Session = Depends(get_db)):
    db_order = db.query(models.Order).filter(models.Order.id == order_id).first()
    if not db_order:
        raise HTTPException(status_code=404, detail="Order not found")
    if not db_order.truck:
        raise HTTPException(status_code=422, detail="Assign a power unit before dispatch.")
    if db_order.status == "VOID":
        raise HTTPException(status_code=422, detail="Cannot dispatch a void order.")
    db_order.status = "IN PROGRESS"
    db.commit()
    db.refresh(db_order)
    return db_order

@app.put("/stops/{stop_id}/actuals", response_model=schemas.Stop)
def update_stop_actuals(stop_id: int, payload: schemas.StopActualsUpdate, db: Session = Depends(get_db)):
    db_stop = db.query(models.Stop).filter(models.Stop.id == stop_id).first()
    if not db_stop:
        raise HTTPException(status_code=404, detail="Stop not found")

    if payload.actualIn is not None:
        db_stop.actual_in = payload.actualIn.strip() if payload.actualIn else None
    if payload.actualOut is not None:
        if payload.actualOut and not db_stop.actual_in:
            raise HTTPException(
                status_code=422,
                detail="Cannot set actual out without actual in.",
            )
        db_stop.actual_out = payload.actualOut.strip() if payload.actualOut else None

    db_order = db.query(models.Order).filter(models.Order.id == db_stop.order_id).first()
    if not db_order:
        raise HTTPException(status_code=404, detail="Parent order not found")

    order_stops = (
        db.query(models.Stop)
        .filter(models.Stop.order_id == db_order.id)
        .order_by(models.Stop.sequence)
        .all()
    )
    if not order_stops:
        raise HTTPException(status_code=422, detail="Order has no stops.")

    first_stop = order_stops[0]
    last_stop = order_stops[-1]

    if (
        db_stop.id == first_stop.id
        and db_stop.actual_in
        and db_order.status == "PREASSIGNED"
    ):
        db_order.status = "IN PROGRESS"

    if (
        db_stop.id == last_stop.id
        and db_stop.actual_out
        and db_order.status == "IN PROGRESS"
    ):
        db_order.status = "DELIVERED"

    db.commit()
    db.refresh(db_stop)
    return db_stop


@app.put("/orders/{order_id}/unassign")
def unassign_order_from_fleet(order_id: int, db: Session = Depends(get_db)):
    db_order = db.query(models.Order).filter(models.Order.id == order_id).first()
    if not db_order:
        raise HTTPException(status_code=404, detail="Order not found")
        
    db_order.status = "AVAILABLE"
    db_order.truck = ""
    db_order.trailer = ""
    db_order.driver1 = ""
    db_order.driver2 = ""
    
    db.commit()
    return {"status": "success", "message": "Order unassigned successfully"}