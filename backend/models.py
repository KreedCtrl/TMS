from sqlalchemy import Boolean, Column, ForeignKey, Integer, String, Float, DateTime
from sqlalchemy.orm import relationship
from database import Base
from datetime import datetime


class DbFreightType(Base):
    __tablename__ = "freight_types"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String)

class DbCustomer(Base):
    __tablename__ = "customers"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String)
    mc_number = Column(String, nullable=True)
    dot_number = Column(String, nullable=True)
    rating = Column(String, default="N")
    address = Column(String, nullable=True)
    city = Column(String, nullable=True)
    state = Column(String, nullable=True)
    zip_code = Column(String, nullable=True)
    status = Column(String, default="ACTIVE")

class DbDispatcher(Base):
    __tablename__ = "dispatchers"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String)
    office = Column(String, nullable=True)
    manager = Column(String, nullable=True)
    status = Column(String, default="ACTIVE")

class DbLocation(Base):
    __tablename__ = "locations"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String)
    address = Column(String)
    city = Column(String)
    state = Column(String)
    zip_code = Column(String)

class DbAsset(Base):
    __tablename__ = "assets"
    id = Column(Integer, primary_key=True, index=True)
    truck = Column(String)
    trailer = Column(String)
    driver1 = Column(String)
    driver2 = Column(String, nullable=True)

class DbEquipmentType(Base):
    __tablename__ = "equipment_types"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String)

class Order(Base):
    __tablename__ = "orders"
    id = Column(Integer, primary_key=True, index=True)
    
    order_number = Column(String, unique=True, index=True)
    ref_number = Column(String)
    customer = Column(String)
    dispatcher = Column(String)
    
    status = Column(String, default="AVAILABLE")
    invoice_status = Column(String, default="UNBILLABLE")
    added_by = Column(String, nullable=True)
    added_at = Column(DateTime, nullable=True)
    is_hold = Column(Boolean, default=False)
    hold_by = Column(String, nullable=True)     
    hold_reason = Column(String, nullable=True) 
    
    freight_type = Column(String, nullable=True)
    weight = Column(Float, default=0)
    pallets = Column(Integer, default=0)
    cases = Column(Integer, default=0)
    is_hazmat = Column(Boolean, default=False)
    is_high_value = Column(Boolean, default=False)
    equipment_required = Column(String, nullable=True)
    
    temp_type = Column(String, nullable=True)
    temp_min = Column(Float, nullable=True)
    temp_max = Column(Float, nullable=True)
    precool = Column(Float, nullable=True)
    
    rate_method = Column(String, default="Flat Rate")
    rate = Column(Float, default=0.0)
    rate_units = Column(Float, default=1.0)
    bill_to = Column(String)
    revision = Column(Integer, default=1)
    general_meta = Column(String, nullable=True)
    extra_charges = Column(String, nullable=True)
    
    truck = Column(String, nullable=True)
    trailer = Column(String, nullable=True)
    driver1 = Column(String, nullable=True)
    driver2 = Column(String, nullable=True)

    stops = relationship("Stop", back_populates="order", cascade="all, delete-orphan")
    logs = relationship("OrderLog", back_populates="order", cascade="all, delete-orphan")
    charges = relationship("ExtraCharge", back_populates="order", cascade="all, delete-orphan")

class Stop(Base):
    __tablename__ = "stops"
    id = Column(Integer, primary_key=True, index=True)
    order_id = Column(Integer, ForeignKey("orders.id"))
    
    sequence = Column(Integer)
    stop_type = Column(String)
    
    location_name = Column(String, nullable=True)
    address1 = Column(String)
    address2 = Column(String, nullable=True)
    city = Column(String)
    state = Column(String)
    zip_code = Column(String)
    
    contact_name = Column(String, nullable=True)
    phone = Column(String, nullable=True)
    email = Column(String, nullable=True)
    
    is_strict = Column(Boolean, default=False)
    date_from = Column(String)
    time_from = Column(String)
    date_till = Column(String, nullable=True)
    time_till = Column(String, nullable=True)
    
    notes = Column(String, nullable=True)
    extra_json = Column(String, nullable=True)
    actual_in = Column(String, nullable=True)
    actual_out = Column(String, nullable=True)

    order = relationship("Order", back_populates="stops")


class ExtraCharge(Base):
    __tablename__ = "extra_charges"
    id = Column(Integer, primary_key=True, index=True)
    order_id = Column(Integer, ForeignKey("orders.id"))
    category = Column(String)
    description = Column(String)
    amount = Column(Float)
    
    order = relationship("Order", back_populates="charges")

class OrderLog(Base):
    __tablename__ = "order_logs"
    id = Column(Integer, primary_key=True, index=True)
    order_id = Column(Integer, ForeignKey("orders.id"))
    user = Column(String)
    action = Column(String)
    details = Column(String)
    timestamp = Column(DateTime, default=datetime.utcnow)
    
    order = relationship("Order", back_populates="logs")

class DbDriver(Base):
    __tablename__ = "drivers"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, index=True)
    phone = Column(String, nullable=True)
    license_number = Column(String, nullable=True)
    status = Column(String, default="ACTIVE")

class DbTruck(Base):
    __tablename__ = "trucks"
    id = Column(Integer, primary_key=True, index=True)
    unit_number = Column(String, unique=True, index=True)
    make_model = Column(String, nullable=True)
    vin = Column(String, nullable=True)
    plate_number = Column(String, nullable=True)
    status = Column(String, default="ACTIVE")

class DbTrailer(Base):
    __tablename__ = "trailers"
    id = Column(Integer, primary_key=True, index=True)
    unit_number = Column(String, unique=True, index=True)
    type = Column(String, nullable=True) 
    plate_number = Column(String, nullable=True)
    status = Column(String, default="ACTIVE")

class DbPowerUnit(Base):
    __tablename__ = "power_units"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String) 
    truck_id = Column(Integer, ForeignKey("trucks.id"))
    driver_id = Column(Integer, ForeignKey("drivers.id"))
    driver2_id = Column(Integer, ForeignKey("drivers.id"), nullable=True)
    trailer_id = Column(Integer, ForeignKey("trailers.id"), nullable=True)
    dispatcher_id = Column(Integer, ForeignKey("dispatchers.id"), nullable=True)
    status = Column(String, default="ACTIVE")