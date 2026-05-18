from datetime import datetime
from pydantic import AliasChoices, BaseModel, ConfigDict, Field
from typing import Any, List, Optional

from pydantic import AliasChoices, BaseModel, ConfigDict, Field
from typing import Optional

# --- SCHEME RESURSE ---

class EquipmentTypeCreate(BaseModel):
    name: str

class EquipmentType(EquipmentTypeCreate):
    id: int
    model_config = ConfigDict(from_attributes=True, populate_by_name=True)

class FreightTypeCreate(BaseModel):
    name: str

class FreightType(FreightTypeCreate):
    id: int
    model_config = ConfigDict(from_attributes=True, populate_by_name=True)

class CustomerCreate(BaseModel):
    name: str
    mc_number: Optional[str] = None
    dot_number: Optional[str] = Field(default=None, validation_alias=AliasChoices("dot_number", "dotNumber"))
    rating: str = "N"
    address: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    zip_code: Optional[str] = Field(default=None, validation_alias=AliasChoices("zip_code", "zipCode"))
    status: str = "ACTIVE"

class Customer(CustomerCreate):
    id: int
    model_config = ConfigDict(from_attributes=True, populate_by_name=True)

class DispatcherCreate(BaseModel):
    name: str
    office: Optional[str] = None
    manager: Optional[str] = None
    status: str = "ACTIVE"

class Dispatcher(DispatcherCreate):
    id: int
    model_config = ConfigDict(from_attributes=True, populate_by_name=True)

class LocationCreate(BaseModel):
    name: str
    address: str
    city: str
    state: str
    zip_code: str = Field(validation_alias=AliasChoices("zip_code", "zipCode"))

class Location(LocationCreate):
    id: int
    model_config = ConfigDict(from_attributes=True, populate_by_name=True)

class DriverCreate(BaseModel):
    name: str
    phone: Optional[str] = None
    license_number: Optional[str] = None
    status: str = "ACTIVE"

class Driver(DriverCreate):
    id: int
    model_config = ConfigDict(from_attributes=True, populate_by_name=True)

class TruckCreate(BaseModel):
    unit_number: str = Field(validation_alias=AliasChoices("unit_number", "unitNumber"))
    make_model: Optional[str] = None
    vin: Optional[str] = None
    plate_number: Optional[str] = Field(default=None, validation_alias=AliasChoices("plate_number", "plateNumber"))
    status: str = "ACTIVE"

class Truck(TruckCreate):
    id: int
    model_config = ConfigDict(from_attributes=True, populate_by_name=True)

class TrailerCreate(BaseModel):
    unit_number: str = Field(validation_alias=AliasChoices("unit_number", "unitNumber"))
    type: Optional[str] = None
    plate_number: Optional[str] = Field(default=None, validation_alias=AliasChoices("plate_number", "plateNumber"))
    status: str = "ACTIVE"

class Trailer(TrailerCreate):
    id: int
    model_config = ConfigDict(from_attributes=True, populate_by_name=True)

class PowerUnitCreate(BaseModel):
    name: str
    truck_id: int = Field(validation_alias=AliasChoices("truck_id", "truckId"))
    driver_id: int = Field(validation_alias=AliasChoices("driver_id", "driverId"))
    driver2_id: Optional[int] = Field(default=None, validation_alias=AliasChoices("driver2_id", "driver2Id")) # NOU
    trailer_id: Optional[int] = Field(default=None, validation_alias=AliasChoices("trailer_id", "trailerId"))
    dispatcher_id: Optional[int] = Field(default=None, validation_alias=AliasChoices("dispatcher_id", "dispatcherId")) # NOU
    status: str = "ACTIVE"

class PowerUnit(PowerUnitCreate):
    id: int
    model_config = ConfigDict(from_attributes=True, populate_by_name=True)

class HealthStatus(BaseModel):
    status: str

# --- SCHEMAS PRINCIPALE (STOP & ORDER) ---

class StopBase(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    sequence: int
    stopType: str = Field(validation_alias=AliasChoices("stop_type", "stopType"))

    address1: str = Field(..., min_length=1)
    city: str = Field(..., min_length=1)
    state: str = Field(..., min_length=1)
    zipCode: str = Field(
        ...,
        min_length=1,
        validation_alias=AliasChoices("zip_code", "zipCode"),
    )
    dateFrom: str = Field(validation_alias=AliasChoices("date_from", "dateFrom"))

    locationName: Optional[str] = Field(
        default=None,
        validation_alias=AliasChoices("location_name", "locationName"),
    )
    address2: Optional[str] = None
    timeFrom: Optional[str] = Field(
        default=None,
        validation_alias=AliasChoices("time_from", "timeFrom"),
    )
    dateTill: Optional[str] = Field(
        default=None,
        validation_alias=AliasChoices("date_till", "dateTill"),
    )
    timeTill: Optional[str] = Field(
        default=None,
        validation_alias=AliasChoices("time_till", "timeTill"),
    )
    contactName: Optional[str] = Field(
        default=None,
        validation_alias=AliasChoices("contact_name", "contactName"),
    )
    phone: Optional[str] = None
    email: Optional[str] = None
    isStrict: bool = Field(
        default=False,
        validation_alias=AliasChoices("is_strict", "isStrict"),
    )
    notes: Optional[str] = None

class StopCreate(StopBase):
    stopMeta: Optional[dict[str, Any]] = Field(
        default=None,
        validation_alias=AliasChoices("stop_meta", "stopMeta"),
    )

class Stop(StopBase):
    model_config = ConfigDict(from_attributes=True, populate_by_name=True)

    id: int
    orderId: int = Field(validation_alias=AliasChoices("order_id", "orderId"))
    extraJson: Optional[str] = Field(
        default=None,
        validation_alias=AliasChoices("extra_json", "extraJson"),
    )
    actualIn: Optional[str] = Field(
        default=None,
        validation_alias=AliasChoices("actual_in", "actualIn"),
    )
    actualOut: Optional[str] = Field(
        default=None,
        validation_alias=AliasChoices("actual_out", "actualOut"),
    )


class StopActualsUpdate(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    actualIn: Optional[str] = Field(
        default=None,
        validation_alias=AliasChoices("actual_in", "actualIn"),
    )
    actualOut: Optional[str] = Field(
        default=None,
        validation_alias=AliasChoices("actual_out", "actualOut"),
    )

class OrderBase(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    orderNumber: str = Field(validation_alias=AliasChoices("order_number", "orderNumber"))
    refNumber: str = Field(validation_alias=AliasChoices("ref_number", "refNumber"))
    customer: str
    dispatcher: str

    truck: Optional[str] = None
    trailer: Optional[str] = None
    driver1: Optional[str] = None
    driver2: Optional[str] = None

    freightType: Optional[str] = Field(
        default=None,
        validation_alias=AliasChoices("freight_type", "freightType"),
    )
    weight: Optional[float] = 0
    pallets: Optional[int] = 0
    cases: Optional[int] = 0
    isHazmat: bool = Field(
        default=False,
        validation_alias=AliasChoices("is_hazmat", "isHazmat"),
    )
    tempType: Optional[str] = Field(
        default=None,
        validation_alias=AliasChoices("temp_type", "tempType"),
    )
    tempMin: Optional[float] = Field(
        default=None,
        validation_alias=AliasChoices("temp_min", "tempMin"),
    )
    tempMax: Optional[float] = Field(
        default=None,
        validation_alias=AliasChoices("temp_max", "tempMax"),
    )
    precool: Optional[float] = 0
    equipmentRequired: Optional[str] = Field(
        default=None,
        validation_alias=AliasChoices("equipment_required", "equipmentRequired"),
    )

    rateMethod: str = Field(
        default="Flat Rate",
        validation_alias=AliasChoices("rate_method", "rateMethod"),
    )
    rate: float = 0
    billTo: Optional[str] = Field(
        default=None,
        validation_alias=AliasChoices("bill_to", "billTo"),
    )

    status: str
    isHold: bool = Field(
        default=False,
        validation_alias=AliasChoices("is_hold", "isHold"),
    )
    holdReason: Optional[str] = Field(
        default=None,
        validation_alias=AliasChoices("hold_reason", "holdReason"),
    )
    isHighValue: bool = Field(
        default=False,
        validation_alias=AliasChoices("is_high_value", "isHighValue"),
    )
    invoiceStatus: str = Field(
        default="UNBILLABLE",
        validation_alias=AliasChoices("invoice_status", "invoiceStatus"),
    )
    addedBy: Optional[str] = Field(
        default=None,
        validation_alias=AliasChoices("added_by", "addedBy"),
    )
    addedAt: Optional[datetime] = Field(
        default=None,
        validation_alias=AliasChoices("added_at", "addedAt"),
    )
    rateUnits: float = Field(
        default=1.0,
        validation_alias=AliasChoices("rate_units", "rateUnits"),
    )
    revision: int = Field(default=1, validation_alias=AliasChoices("revision"))
    extraCharges: Optional[str] = Field(
        default=None,
        validation_alias=AliasChoices("extra_charges", "extraCharges"),
    )

class OrderCreate(OrderBase):
    stops: List[StopCreate]
    generalMeta: Optional[dict[str, Any]] = Field(
        default=None,
        validation_alias=AliasChoices("general_meta", "generalMeta"),
    )

class Order(OrderBase):
    model_config = ConfigDict(from_attributes=True, populate_by_name=True)

    id: int
    stops: List[Stop] = []
    generalMeta: Optional[str] = Field(
        default=None,
        validation_alias=AliasChoices("general_meta", "generalMeta"),
    )