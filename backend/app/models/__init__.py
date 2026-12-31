from datetime import datetime, timezone
import json
from sqlalchemy import Boolean, Column, DateTime, Float, ForeignKey, Integer, String
from sqlalchemy.orm import relationship

from app.core.database import Base


def utc_now_naive() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)


class DbFreightType(Base):
    __tablename__ = "freight_types"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, unique=True, nullable=False)
    status = Column(String, default="ACTIVE")


class DbEquipmentType(Base):
    __tablename__ = "equipment_types"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, unique=True, nullable=False)
    status = Column(String, default="ACTIVE")


class DbCustomer(Base):
    __tablename__ = "customers"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False, index=True)
    vat_number = Column(String, nullable=True, index=True)
    reg_number = Column(String, nullable=True)
    payment_terms = Column(Integer, default=30)
    rating = Column(String, default="A")
    address = Column(String, nullable=True)
    city = Column(String, nullable=True)
    country = Column(String, default="RO", nullable=True)
    zip_code = Column(String, nullable=True)
    # Legacy optional columns kept for DB backward compatibility
    mc_number = Column(String, nullable=True)
    dot_number = Column(String, nullable=True)
    state = Column(String, nullable=True)
    status = Column(String, default="ACTIVE")


class DbDispatcher(Base):
    __tablename__ = "dispatchers"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False, index=True)
    office = Column(String, nullable=True)
    manager = Column(String, nullable=True)
    status = Column(String, default="ACTIVE")


class DbLocation(Base):
    __tablename__ = "locations"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False, index=True)
    address = Column(String, nullable=False)
    city = Column(String, nullable=False, index=True)
    state = Column(String, default="", nullable=True)
    zip_code = Column(String, nullable=False, index=True)
    country = Column(String, default="RO", nullable=False, index=True)
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    usage_count = Column(Integer, default=0, nullable=False)
    status = Column(String, default="ACTIVE")


class DbDriver(Base):
    __tablename__ = "drivers"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False, index=True)
    phone = Column(String, nullable=True)
    license_number = Column(String, nullable=True)
    status = Column(String, default="ACTIVE")


class DbTruck(Base):
    __tablename__ = "trucks"
    id = Column(Integer, primary_key=True, index=True)
    unit_number = Column(String, unique=True, nullable=False, index=True)
    make_model = Column(String, nullable=True)
    vin = Column(String, nullable=True)
    plate_number = Column(String, nullable=True)
    status = Column(String, default="ACTIVE")


class DbTrailer(Base):
    __tablename__ = "trailers"
    id = Column(Integer, primary_key=True, index=True)
    unit_number = Column(String, unique=True, nullable=False, index=True)
    type = Column(String, nullable=True)
    plate_number = Column(String, nullable=True)
    status = Column(String, default="ACTIVE")


class DbPowerUnit(Base):
    __tablename__ = "power_units"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    truck_id = Column(Integer, ForeignKey("trucks.id", ondelete="RESTRICT"), nullable=False)
    driver_id = Column(Integer, ForeignKey("drivers.id", ondelete="RESTRICT"), nullable=False)
    driver2_id = Column(Integer, ForeignKey("drivers.id", ondelete="SET NULL"), nullable=True)
    trailer_id = Column(Integer, ForeignKey("trailers.id", ondelete="SET NULL"), nullable=True)
    dispatcher_id = Column(Integer, ForeignKey("dispatchers.id", ondelete="SET NULL"), nullable=True)
    current_lat = Column(Float, nullable=True)
    current_lng = Column(Float, nullable=True)
    status = Column(String, default="ACTIVE")


class Order(Base):
    __tablename__ = "orders"
    id = Column(Integer, primary_key=True, index=True)

    order_number = Column(String, unique=True, nullable=False, index=True)
    ref_number = Column(String, nullable=False, index=True)
    customer = Column(String, nullable=False)
    dispatcher = Column(String, nullable=False)

    status = Column(String, default="AVAILABLE", index=True)
    invoice_status = Column(String, default="UNBILLABLE", index=True)
    added_by = Column(String, nullable=True)
    added_at = Column(DateTime, default=utc_now_naive, nullable=True)
    updated_at = Column(DateTime, default=utc_now_naive, onupdate=utc_now_naive, nullable=True)

    is_hold = Column(Boolean, default=False)
    hold_by = Column(String, nullable=True)
    hold_reason = Column(String, nullable=True)

    freight_type = Column(String, nullable=True)
    weight = Column(Float, default=0.0)   # kg (European standard)
    pallets = Column(Integer, default=0)  # EUR Pallets
    ldm = Column(Float, default=0.0)      # Loading Meters (0 - 13.6m)
    cases = Column(Integer, default=0)    # Colli / Packages
    is_hazmat = Column(Boolean, default=False)  # ADR in Europe
    is_high_value = Column(Boolean, default=False)
    equipment_required = Column(String, nullable=True)

    temp_type = Column(String, default="C", nullable=True)
    temp_min = Column(Float, nullable=True)
    temp_max = Column(Float, nullable=True)
    precool = Column(Float, nullable=True)

    currency = Column(String, default="EUR")
    rate_method = Column(String, default="Flat Rate")
    rate = Column(Float, default=0.0)
    rate_units = Column(Float, default=1.0)
    rate_qty_unit = Column(String, default="Pallets", nullable=True)
    bill_to = Column(String, nullable=False)
    revision = Column(Integer, default=1)
    general_meta = Column(String, nullable=True)
    extra_charges = Column(String, nullable=True)

    truck = Column(String, nullable=True, index=True)
    trailer = Column(String, nullable=True)
    driver1 = Column(String, nullable=True)
    driver2 = Column(String, nullable=True)

    stops = relationship(
        "Stop",
        back_populates="order",
        cascade="all, delete-orphan",
        order_by="Stop.sequence",
    )
    logs = relationship(
        "OrderLog",
        back_populates="order",
        cascade="all, delete-orphan",
        order_by="OrderLog.timestamp.desc(), OrderLog.id.desc()",
    )

    @property
    def distance_km(self) -> float:
        return round(sum(float(s.distance_km or 0.0) for s in (self.stops or [])), 1)

    @property
    def rate_total(self) -> float:
        units = 1.0 if (self.rate_method or "Flat Rate") == "Flat Rate" else float(self.rate_units or 1.0)
        base = float(self.rate or 0.0) * units
        add_sum = 0.0
        ded_sum = 0.0
        if self.extra_charges:
            try:
                parsed = json.loads(self.extra_charges) if isinstance(self.extra_charges, str) else self.extra_charges
                if isinstance(parsed, dict):
                    add_sum = sum(float(x.get("amount") or 0.0) for x in (parsed.get("additions") or []))
                    ded_sum = sum(float(x.get("amount") or 0.0) for x in (parsed.get("deductions") or []))
            except Exception:
                pass
        return round(base + add_sum - ded_sum, 2)


class Stop(Base):
    __tablename__ = "stops"
    id = Column(Integer, primary_key=True, index=True)
    order_id = Column(Integer, ForeignKey("orders.id", ondelete="CASCADE"), nullable=False, index=True)

    sequence = Column(Integer, nullable=False)
    stop_type = Column(String, nullable=False)

    location_name = Column(String, nullable=True)
    address1 = Column(String, nullable=False)
    address2 = Column(String, nullable=True)
    country = Column(String, default="RO", nullable=False)
    zip_code = Column(String, nullable=False)
    city = Column(String, nullable=False)
    state = Column(String, default="", nullable=True)
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    distance_km = Column(Float, default=0.0)
    distance_miles = Column(Float, default=0.0)

    contact_name = Column(String, nullable=True)
    phone = Column(String, nullable=True)
    email = Column(String, nullable=True)

    is_strict = Column(Boolean, default=False)
    date_from = Column(String, nullable=False)
    time_from = Column(String, nullable=True)
    date_till = Column(String, nullable=True)
    time_till = Column(String, nullable=True)

    notes = Column(String, nullable=True)
    extra_json = Column(String, nullable=True)
    actual_in = Column(String, nullable=True)
    actual_out = Column(String, nullable=True)

    order = relationship("Order", back_populates="stops")


class OrderLog(Base):
    __tablename__ = "order_logs"
    id = Column(Integer, primary_key=True, index=True)
    order_id = Column(Integer, ForeignKey("orders.id", ondelete="CASCADE"), nullable=False, index=True)
    user = Column(String, default="Admin", nullable=False)
    user_role = Column(String, default="Dispatcher", nullable=True)
    category = Column(String, default="SYSTEM", nullable=False)
    action = Column(String, nullable=False)
    details = Column(String, nullable=False)
    timestamp = Column(DateTime, default=utc_now_naive, nullable=False)

    order = relationship("Order", back_populates="logs")
