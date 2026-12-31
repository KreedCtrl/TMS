from typing import List, Type
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import or_
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app import models, schemas
from app.core.database import get_db
from app.services.postal_service import resolve_eu_postal_code

router = APIRouter(tags=["Resources"])


def _commit_or_409(db: Session, entity_label: str) -> None:
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail=f"Conflict de unicitate sau referință invalidă pentru {entity_label}: valoarea există deja sau este utilizată.",
        ) from exc


def _update_entity(db: Session, model_cls: Type, item_id: int, data: dict, label: str):
    db_item = db.query(model_cls).filter(model_cls.id == item_id).first()
    if not db_item:
        raise HTTPException(status_code=404, detail=f"{label} #{item_id} not found.")
    for k, v in data.items():
        setattr(db_item, k, v)
    _commit_or_409(db, label)
    db.refresh(db_item)
    return db_item


def _validate_power_unit(db: Session, item: schemas.PowerUnitCreate, exclude_id: int | None = None) -> None:
    truck = db.query(models.DbTruck).filter(models.DbTruck.id == item.truck_id).first()
    if not truck:
        raise HTTPException(status_code=422, detail="Camionul selectat (Truck) nu există.")

    driver1 = db.query(models.DbDriver).filter(models.DbDriver.id == item.driver_id).first()
    if not driver1:
        raise HTTPException(status_code=422, detail="Șoferul principal selectat (Driver 1) nu există.")

    if item.driver2_id:
        if item.driver2_id == item.driver_id:
            raise HTTPException(status_code=422, detail="Driver 1 și Co-Driver nu pot fi aceeași persoană.")
        driver2 = db.query(models.DbDriver).filter(models.DbDriver.id == item.driver2_id).first()
        if not driver2:
            raise HTTPException(status_code=422, detail="Co-Driver-ul selectat nu există.")

    if item.trailer_id:
        trailer = db.query(models.DbTrailer).filter(models.DbTrailer.id == item.trailer_id).first()
        if not trailer:
            raise HTTPException(status_code=422, detail="Remorca selectată (Trailer) nu există.")

    if item.dispatcher_id:
        disp = db.query(models.DbDispatcher).filter(models.DbDispatcher.id == item.dispatcher_id).first()
        if not disp:
            raise HTTPException(status_code=422, detail="Dispecerul selectat nu există.")

    if (item.status or "ACTIVE").upper() == "ACTIVE":
        q = db.query(models.DbPowerUnit).filter(models.DbPowerUnit.status == "ACTIVE")
        if exclude_id is not None:
            q = q.filter(models.DbPowerUnit.id != exclude_id)
        active_units = q.all()

        for other in active_units:
            if other.truck_id == item.truck_id:
                raise HTTPException(
                    status_code=409,
                    detail=f"Camionul {truck.unit_number} este deja alocat pe unitatea activă '{other.name}'.",
                )
            if item.trailer_id and other.trailer_id == item.trailer_id:
                raise HTTPException(
                    status_code=409,
                    detail=f"Remorca selectată este deja alocată pe unitatea activă '{other.name}'.",
                )
            other_drivers = {d for d in (other.driver_id, other.driver2_id) if d is not None}
            if item.driver_id in other_drivers:
                raise HTTPException(
                    status_code=409,
                    detail=f"Șoferul '{driver1.name}' este deja alocat pe unitatea activă '{other.name}'.",
                )
            if item.driver2_id and item.driver2_id in other_drivers:
                raise HTTPException(
                    status_code=409,
                    detail=f"Co-Driver-ul selectat este deja alocat pe unitatea activă '{other.name}'.",
                )


# --- European Postal Code Lookup ---
@router.get("/postal_lookup/", response_model=schemas.PostalLookupOut)
def lookup_postal_code(
    country: str = Query(default="RO"),
    postal_code: str = Query(default=""),
    db: Session = Depends(get_db),
):
    c = (country or "RO").strip().upper()
    p = (postal_code or "").strip()
    if not p:
        return {"found": False, "country": c, "postalCode": p}

    # Check saved facilities first for exact postal match
    saved = (
        db.query(models.DbLocation)
        .filter(models.DbLocation.country == c, models.DbLocation.zip_code == p)
        .order_by(models.DbLocation.usage_count.desc())
        .first()
    )
    if saved:
        return {
            "found": True,
            "country": c,
            "postalCode": p,
            "city": saved.city,
            "latitude": saved.latitude,
            "longitude": saved.longitude,
        }

    resolved = resolve_eu_postal_code(c, p)
    if resolved:
        return {
            "found": True,
            "country": c,
            "postalCode": p,
            "city": resolved[0],
            "latitude": resolved[1],
            "longitude": resolved[2],
        }

    return {"found": False, "country": c, "postalCode": p}


# --- Customers ---
@router.get("/customers/", response_model=List[schemas.Customer])
def get_customers(db: Session = Depends(get_db)):
    return db.query(models.DbCustomer).order_by(models.DbCustomer.name).all()


@router.post("/customers/", response_model=schemas.Customer)
def create_customer(item: schemas.CustomerCreate, db: Session = Depends(get_db)):
    db_item = models.DbCustomer(**item.model_dump())
    db.add(db_item)
    _commit_or_409(db, "Customer")
    db.refresh(db_item)
    return db_item


@router.put("/customers/{item_id}", response_model=schemas.Customer)
def update_customer(item_id: int, item: schemas.CustomerCreate, db: Session = Depends(get_db)):
    return _update_entity(db, models.DbCustomer, item_id, item.model_dump(), "Customer")


# --- Dispatchers ---
@router.get("/dispatchers/", response_model=List[schemas.Dispatcher])
def get_dispatchers(db: Session = Depends(get_db)):
    return db.query(models.DbDispatcher).order_by(models.DbDispatcher.name).all()


@router.post("/dispatchers/", response_model=schemas.Dispatcher)
def create_dispatcher(item: schemas.DispatcherCreate, db: Session = Depends(get_db)):
    db_item = models.DbDispatcher(**item.model_dump())
    db.add(db_item)
    _commit_or_409(db, "Dispatcher")
    db.refresh(db_item)
    return db_item


@router.put("/dispatchers/{item_id}", response_model=schemas.Dispatcher)
def update_dispatcher(item_id: int, item: schemas.DispatcherCreate, db: Session = Depends(get_db)):
    return _update_entity(db, models.DbDispatcher, item_id, item.model_dump(), "Dispatcher")


# --- Locations (Frequent Facilities ordered by usage_count DESC, server-side search) ---
@router.get("/locations/", response_model=List[schemas.Location])
def get_locations(
    q: str = Query(default=""),
    limit: int = Query(default=100, ge=1, le=500),
    db: Session = Depends(get_db),
):
    query = db.query(models.DbLocation)
    if q.strip():
        pat = f"%{q.strip()}%"
        query = query.filter(
            or_(
                models.DbLocation.name.ilike(pat),
                models.DbLocation.city.ilike(pat),
                models.DbLocation.zip_code.ilike(pat),
                models.DbLocation.country.ilike(pat),
            )
        )
    return (
        query.order_by(models.DbLocation.usage_count.desc(), models.DbLocation.name.asc())
        .limit(limit)
        .all()
    )


@router.post("/locations/", response_model=schemas.Location)
def create_location(item: schemas.LocationCreate, db: Session = Depends(get_db)):
    data = item.model_dump()
    if data.get("latitude") is None or data.get("longitude") is None:
        resolved = resolve_eu_postal_code(data.get("country") or "RO", data.get("zip_code") or "")
        if resolved:
            data["latitude"], data["longitude"] = resolved[1], resolved[2]
    db_item = models.DbLocation(**data)
    db.add(db_item)
    _commit_or_409(db, "Location")
    db.refresh(db_item)
    return db_item


@router.put("/locations/{item_id}", response_model=schemas.Location)
def update_location(item_id: int, item: schemas.LocationCreate, db: Session = Depends(get_db)):
    return _update_entity(db, models.DbLocation, item_id, item.model_dump(), "Location")


# --- Freight Types ---
@router.get("/freight_types/", response_model=List[schemas.FreightType])
def get_freight_types(db: Session = Depends(get_db)):
    return db.query(models.DbFreightType).order_by(models.DbFreightType.name).all()


@router.post("/freight_types/", response_model=schemas.FreightType)
def create_freight_type(item: schemas.FreightTypeCreate, db: Session = Depends(get_db)):
    db_item = models.DbFreightType(**item.model_dump())
    db.add(db_item)
    _commit_or_409(db, "Freight Type")
    db.refresh(db_item)
    return db_item


@router.put("/freight_types/{item_id}", response_model=schemas.FreightType)
def update_freight_type(item_id: int, item: schemas.FreightTypeCreate, db: Session = Depends(get_db)):
    return _update_entity(db, models.DbFreightType, item_id, item.model_dump(), "Freight Type")


# --- Equipment Types ---
@router.get("/equipment_types/", response_model=List[schemas.EquipmentType])
def get_equipment_types(db: Session = Depends(get_db)):
    return db.query(models.DbEquipmentType).order_by(models.DbEquipmentType.name).all()


@router.post("/equipment_types/", response_model=schemas.EquipmentType)
def create_equipment_type(item: schemas.EquipmentTypeCreate, db: Session = Depends(get_db)):
    db_item = models.DbEquipmentType(**item.model_dump())
    db.add(db_item)
    _commit_or_409(db, "Equipment Type")
    db.refresh(db_item)
    return db_item


@router.put("/equipment_types/{item_id}", response_model=schemas.EquipmentType)
def update_equipment_type(item_id: int, item: schemas.EquipmentTypeCreate, db: Session = Depends(get_db)):
    return _update_entity(db, models.DbEquipmentType, item_id, item.model_dump(), "Equipment Type")


# --- Drivers ---
@router.get("/drivers/", response_model=List[schemas.Driver])
def get_drivers(db: Session = Depends(get_db)):
    return db.query(models.DbDriver).order_by(models.DbDriver.name).all()


@router.post("/drivers/", response_model=schemas.Driver)
def create_driver(item: schemas.DriverCreate, db: Session = Depends(get_db)):
    db_item = models.DbDriver(**item.model_dump())
    db.add(db_item)
    _commit_or_409(db, "Driver")
    db.refresh(db_item)
    return db_item


@router.put("/drivers/{item_id}", response_model=schemas.Driver)
def update_driver(item_id: int, item: schemas.DriverCreate, db: Session = Depends(get_db)):
    return _update_entity(db, models.DbDriver, item_id, item.model_dump(), "Driver")


# --- Trucks ---
@router.get("/trucks/", response_model=List[schemas.Truck])
def get_trucks(db: Session = Depends(get_db)):
    return db.query(models.DbTruck).order_by(models.DbTruck.unit_number).all()


@router.post("/trucks/", response_model=schemas.Truck)
def create_truck(item: schemas.TruckCreate, db: Session = Depends(get_db)):
    db_item = models.DbTruck(**item.model_dump())
    db.add(db_item)
    _commit_or_409(db, "Truck")
    db.refresh(db_item)
    return db_item


@router.put("/trucks/{item_id}", response_model=schemas.Truck)
def update_truck(item_id: int, item: schemas.TruckCreate, db: Session = Depends(get_db)):
    return _update_entity(db, models.DbTruck, item_id, item.model_dump(), "Truck")


# --- Trailers ---
@router.get("/trailers/", response_model=List[schemas.Trailer])
def get_trailers(db: Session = Depends(get_db)):
    return db.query(models.DbTrailer).order_by(models.DbTrailer.unit_number).all()


@router.post("/trailers/", response_model=schemas.Trailer)
def create_trailer(item: schemas.TrailerCreate, db: Session = Depends(get_db)):
    db_item = models.DbTrailer(**item.model_dump())
    db.add(db_item)
    _commit_or_409(db, "Trailer")
    db.refresh(db_item)
    return db_item


@router.put("/trailers/{item_id}", response_model=schemas.Trailer)
def update_trailer(item_id: int, item: schemas.TrailerCreate, db: Session = Depends(get_db)):
    return _update_entity(db, models.DbTrailer, item_id, item.model_dump(), "Trailer")


# --- Power Units ---
@router.get("/power_units/", response_model=List[schemas.PowerUnit])
def get_power_units(db: Session = Depends(get_db)):
    return db.query(models.DbPowerUnit).order_by(models.DbPowerUnit.name).all()


@router.post("/power_units/", response_model=schemas.PowerUnit)
def create_power_unit(item: schemas.PowerUnitCreate, db: Session = Depends(get_db)):
    _validate_power_unit(db, item)
    db_item = models.DbPowerUnit(**item.model_dump())
    db.add(db_item)
    _commit_or_409(db, "Power Unit")
    db.refresh(db_item)
    return db_item


@router.put("/power_units/{item_id}", response_model=schemas.PowerUnit)
def update_power_unit(item_id: int, item: schemas.PowerUnitCreate, db: Session = Depends(get_db)):
    _validate_power_unit(db, item, exclude_id=item_id)
    return _update_entity(db, models.DbPowerUnit, item_id, item.model_dump(), "Power Unit")


@router.delete("/power_units/{item_id}")
def delete_power_unit(item_id: int, db: Session = Depends(get_db)):
    db_item = db.query(models.DbPowerUnit).filter(models.DbPowerUnit.id == item_id).first()
    if not db_item:
        raise HTTPException(status_code=404, detail="Power Unit not found.")

    truck = db.query(models.DbTruck).filter(models.DbTruck.id == db_item.truck_id).first()
    if truck:
        active_order = (
            db.query(models.Order)
            .filter(
                models.Order.truck == truck.unit_number,
                models.Order.status.in_(["PREASSIGNED", "IN PROGRESS"]),
            )
            .first()
        )
        if active_order:
            raise HTTPException(
                status_code=409,
                detail=f"Unitatea nu poate fi ștearsă deoarece are comanda activă #{active_order.order_number} ({active_order.status}). Dezalocați comanda mai întâi.",
            )

    db.delete(db_item)
    db.commit()
    return {"status": "success", "message": "Power Unit deleted successfully"}
