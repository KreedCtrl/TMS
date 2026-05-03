from fastapi import FastAPI, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from fastapi.middleware.cors import CORSMiddleware
from typing import List
import os

import models, schemas
from database import SessionLocal, engine

models.Base.metadata.create_all(bind=engine)

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=os.getenv("CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173").split(","),
    allow_credentials=True,
    allow_methods=["*"], #not secured, but for development it's fine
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

@app.get("/dispatchers/", response_model=List[schemas.Dispatcher])
def get_dispatchers(db: Session = Depends(get_db)):
    return db.query(models.DbDispatcher).all()

@app.get("/locations/", response_model=List[schemas.Location])
def get_locations(search: str = "", db: Session = Depends(get_db)):
    query = db.query(models.DbLocation)
    if search:
        search_fmt = f"%{search}%"
        query = query.filter(
            (models.DbLocation.name.ilike(search_fmt)) | 
            (models.DbLocation.city.ilike(search_fmt))
        )
    return query.all()

@app.get("/assets/", response_model=List[schemas.Asset])
def get_assets(db: Session = Depends(get_db)):
    return db.query(models.DbAsset).all()

@app.get("/freight_types/", response_model=List[schemas.FreightType])
def get_freight_types(db: Session = Depends(get_db)):
    return db.query(models.DbFreightType).all()

@app.get("/equipment/", response_model=List[schemas.EquipmentType])
def get_equipment(db: Session = Depends(get_db)):
    return db.query(models.DbEquipmentType).all()

@app.get("/orders/", response_model=List[schemas.Order])
def get_orders(
    order_number: str = Query(default=""),
    customer: str = Query(default=""),
    dispatcher: str = Query(default=""),
    status: str = Query(default=""),
    db: Session = Depends(get_db),
):
    query = db.query(models.Order)
    if order_number:
        query = query.filter(models.Order.order_number.ilike(f"%{order_number}%"))
    if customer:
        query = query.filter(models.Order.customer.ilike(f"%{customer}%"))
    if dispatcher:
        query = query.filter(models.Order.dispatcher.ilike(f"%{dispatcher}%"))
    if status:
        query = query.filter(models.Order.status == status)
    return query.order_by(models.Order.id.desc()).all()

@app.get("/orders/{order_id}", response_model=schemas.Order)
def get_order(order_id: int, db: Session = Depends(get_db)):
    db_order = db.query(models.Order).filter(models.Order.id == order_id).first()
    if not db_order:
        raise HTTPException(status_code=404, detail="Order not found")
    return db_order

def _apply_order_payload(db_order: models.Order, order: schemas.OrderCreate):
    final_bill_to = order.billTo if order.billTo else order.customer
    db_order.order_number = order.orderNumber
    db_order.ref_number = order.refNumber
    db_order.customer = order.customer
    db_order.dispatcher = order.dispatcher
    db_order.status = order.status
    db_order.freight_type = order.freightType
    db_order.weight = order.weight
    db_order.pallets = order.pallets
    db_order.cases = order.cases
    db_order.is_hazmat = order.isHazmat
    db_order.temp_type = order.tempType
    db_order.temp_min = order.tempMin
    db_order.temp_max = order.tempMax
    db_order.precool = order.precool
    db_order.equipment_required = order.equipmentRequired
    db_order.rate_method = order.rateMethod
    db_order.rate = order.rate
    db_order.bill_to = final_bill_to
    db_order.is_hold = order.isHold
    db_order.hold_reason = order.holdReason

def _replace_order_stops(db: Session, db_order: models.Order, stops: List[schemas.StopCreate]):
    db.query(models.Stop).filter(models.Stop.order_id == db_order.id).delete()
    for stop in stops:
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
        )
        db.add(db_stop)

@app.post("/orders/", response_model=schemas.Order)
def create_order(order: schemas.OrderCreate, db: Session = Depends(get_db)):
    final_order_number = order.orderNumber
    if final_order_number == "NEW" or final_order_number == "":
        count = db.query(models.Order).count()
        final_order_number = f"{count + 1:06d}"

    db_order = models.Order(
        order_number=final_order_number,
        ref_number=order.refNumber,
        customer=order.customer,
        dispatcher=order.dispatcher,
        status=order.status,
        freight_type=order.freightType,
        weight=order.weight,
        pallets=order.pallets,
        cases=order.cases,
        is_hazmat=order.isHazmat,
        temp_type=order.tempType,
        temp_min=order.tempMin,
        temp_max=order.tempMax,
        precool=order.precool,
        equipment_required=order.equipmentRequired,
        rate_method=order.rateMethod,
        rate=order.rate,
        bill_to=order.billTo if order.billTo else order.customer,
        is_hold=order.isHold,
        hold_reason=order.holdReason
    )
    db.add(db_order)
    db.commit()
    db.refresh(db_order)
    _replace_order_stops(db, db_order, order.stops)
    db.commit()
    db.refresh(db_order)
    return db_order

@app.put("/orders/{order_id}", response_model=schemas.Order)
def update_order(order_id: int, order: schemas.OrderCreate, db: Session = Depends(get_db)):
    db_order = db.query(models.Order).filter(models.Order.id == order_id).first()
    if not db_order:
        raise HTTPException(status_code=404, detail="Order not found")
    _apply_order_payload(db_order, order)
    _replace_order_stops(db, db_order, order.stops)
    db.commit()
    db.refresh(db_order)
    return db_order