from datetime import datetime
from typing import Any, List, Optional
from pydantic import AliasChoices, BaseModel, ConfigDict, Field


class HealthStatus(BaseModel):
    status: str


class PostalLookupOut(BaseModel):
    found: bool
    country: str
    postalCode: str
    city: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None


class EquipmentTypeCreate(BaseModel):
    model_config = ConfigDict(populate_by_name=True)
    name: str = Field(..., min_length=1)
    status: str = "ACTIVE"


class EquipmentType(EquipmentTypeCreate):
    id: int
    model_config = ConfigDict(from_attributes=True, populate_by_name=True)


class FreightTypeCreate(BaseModel):
    model_config = ConfigDict(populate_by_name=True)
    name: str = Field(..., min_length=1)
    status: str = "ACTIVE"


class FreightType(FreightTypeCreate):
    id: int
    model_config = ConfigDict(from_attributes=True, populate_by_name=True)


class CustomerCreate(BaseModel):
    model_config = ConfigDict(populate_by_name=True)
    name: str = Field(..., min_length=1)
    vat_number: Optional[str] = Field(default=None, validation_alias=AliasChoices("vat_number", "vatNumber"))
    reg_number: Optional[str] = Field(default=None, validation_alias=AliasChoices("reg_number", "regNumber"))
    payment_terms: int = Field(default=30, validation_alias=AliasChoices("payment_terms", "paymentTerms"))
    rating: str = "A"
    address: Optional[str] = None
    city: Optional[str] = None
    country: Optional[str] = "RO"
    zip_code: Optional[str] = Field(default=None, validation_alias=AliasChoices("zip_code", "zipCode"))
    status: str = "ACTIVE"


class Customer(CustomerCreate):
    id: int
    model_config = ConfigDict(from_attributes=True, populate_by_name=True)


class DispatcherCreate(BaseModel):
    model_config = ConfigDict(populate_by_name=True)
    name: str = Field(..., min_length=1)
    office: Optional[str] = None
    manager: Optional[str] = None
    status: str = "ACTIVE"


class Dispatcher(DispatcherCreate):
    id: int
    model_config = ConfigDict(from_attributes=True, populate_by_name=True)


class LocationCreate(BaseModel):
    model_config = ConfigDict(populate_by_name=True)
    name: str = Field(..., min_length=1)
    address: str = Field(..., min_length=1)
    city: str = Field(..., min_length=1)
    state: Optional[str] = ""
    zip_code: str = Field(..., min_length=1, validation_alias=AliasChoices("zip_code", "zipCode"))
    country: str = "RO"
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    usage_count: int = Field(default=0, validation_alias=AliasChoices("usage_count", "usageCount"))
    status: str = "ACTIVE"


class Location(LocationCreate):
    id: int
    model_config = ConfigDict(from_attributes=True, populate_by_name=True)


class DriverCreate(BaseModel):
    model_config = ConfigDict(populate_by_name=True)
    name: str = Field(..., min_length=1)
    phone: Optional[str] = None
    license_number: Optional[str] = Field(
        default=None,
        validation_alias=AliasChoices("license_number", "licenseNumber"),
    )
    status: str = "ACTIVE"


class Driver(DriverCreate):
    id: int
    model_config = ConfigDict(from_attributes=True, populate_by_name=True)


class TruckCreate(BaseModel):
    model_config = ConfigDict(populate_by_name=True)
    unit_number: str = Field(..., min_length=1, validation_alias=AliasChoices("unit_number", "unitNumber"))
    make_model: Optional[str] = Field(default=None, validation_alias=AliasChoices("make_model", "makeModel"))
    vin: Optional[str] = None
    plate_number: Optional[str] = Field(default=None, validation_alias=AliasChoices("plate_number", "plateNumber"))
    status: str = "ACTIVE"


class Truck(TruckCreate):
    id: int
    model_config = ConfigDict(from_attributes=True, populate_by_name=True)


class TrailerCreate(BaseModel):
    model_config = ConfigDict(populate_by_name=True)
    unit_number: str = Field(..., min_length=1, validation_alias=AliasChoices("unit_number", "unitNumber"))
    type: Optional[str] = None
    plate_number: Optional[str] = Field(default=None, validation_alias=AliasChoices("plate_number", "plateNumber"))
    status: str = "ACTIVE"


class Trailer(TrailerCreate):
    id: int
    model_config = ConfigDict(from_attributes=True, populate_by_name=True)


class PowerUnitCreate(BaseModel):
    model_config = ConfigDict(populate_by_name=True)
    name: str = Field(..., min_length=1)
    truck_id: int = Field(validation_alias=AliasChoices("truck_id", "truckId"))
    driver_id: int = Field(validation_alias=AliasChoices("driver_id", "driverId"))
    driver2_id: Optional[int] = Field(default=None, validation_alias=AliasChoices("driver2_id", "driver2Id"))
    trailer_id: Optional[int] = Field(default=None, validation_alias=AliasChoices("trailer_id", "trailerId"))
    dispatcher_id: Optional[int] = Field(default=None, validation_alias=AliasChoices("dispatcher_id", "dispatcherId"))
    current_lat: Optional[float] = Field(default=None, validation_alias=AliasChoices("current_lat", "currentLat"))
    current_lng: Optional[float] = Field(default=None, validation_alias=AliasChoices("current_lng", "currentLng"))
    status: str = "ACTIVE"


class PowerUnit(PowerUnitCreate):
    id: int
    model_config = ConfigDict(from_attributes=True, populate_by_name=True)


class StopBase(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    sequence: int
    stopType: str = Field(validation_alias=AliasChoices("stop_type", "stopType"))
    address1: str = Field(..., min_length=1)
    country: str = Field(default="RO", min_length=2)
    zipCode: str = Field(
        ...,
        min_length=1,
        validation_alias=AliasChoices("zip_code", "zipCode", "postal_code", "postalCode"),
    )
    city: str = ""
    state: Optional[str] = ""
    dateFrom: str = Field(..., min_length=1, validation_alias=AliasChoices("date_from", "dateFrom"))

    locationName: Optional[str] = Field(default=None, validation_alias=AliasChoices("location_name", "locationName"))
    address2: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    distanceKm: Optional[float] = Field(
        default=0.0,
        validation_alias=AliasChoices("distance_km", "distanceKm", "distance_miles", "distanceMiles"),
    )
    timeFrom: Optional[str] = Field(default=None, validation_alias=AliasChoices("time_from", "timeFrom"))
    dateTill: Optional[str] = Field(default=None, validation_alias=AliasChoices("date_till", "dateTill"))
    timeTill: Optional[str] = Field(default=None, validation_alias=AliasChoices("time_till", "timeTill"))
    contactName: Optional[str] = Field(default=None, validation_alias=AliasChoices("contact_name", "contactName"))
    phone: Optional[str] = None
    email: Optional[str] = None
    isStrict: bool = Field(default=False, validation_alias=AliasChoices("is_strict", "isStrict"))
    notes: Optional[str] = None


class StopCreate(StopBase):
    id: Optional[int] = None
    saveToFrequent: Optional[bool] = False
    stopMeta: Optional[dict[str, Any]] = Field(default=None, validation_alias=AliasChoices("stop_meta", "stopMeta"))
    actualIn: Optional[str] = Field(default=None, validation_alias=AliasChoices("actual_in", "actualIn"))
    actualOut: Optional[str] = Field(default=None, validation_alias=AliasChoices("actual_out", "actualOut"))


class Stop(StopBase):
    model_config = ConfigDict(from_attributes=True, populate_by_name=True)

    id: int
    orderId: int = Field(validation_alias=AliasChoices("order_id", "orderId"))
    extraJson: Optional[str] = Field(default=None, validation_alias=AliasChoices("extra_json", "extraJson"))
    actualIn: Optional[str] = Field(default=None, validation_alias=AliasChoices("actual_in", "actualIn"))
    actualOut: Optional[str] = Field(default=None, validation_alias=AliasChoices("actual_out", "actualOut"))


class StopActualsUpdate(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    actualIn: Optional[str] = Field(default=None, validation_alias=AliasChoices("actual_in", "actualIn"))
    actualOut: Optional[str] = Field(default=None, validation_alias=AliasChoices("actual_out", "actualOut"))


class OrderLogOut(BaseModel):
    model_config = ConfigDict(from_attributes=True, populate_by_name=True)

    id: int
    orderId: int = Field(validation_alias=AliasChoices("order_id", "orderId"))
    user: str
    userRole: Optional[str] = Field(default="Dispatcher", validation_alias=AliasChoices("user_role", "userRole"))
    category: str = "SYSTEM"
    action: str
    details: str
    timestamp: datetime


class OrderBase(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    orderNumber: Optional[str] = Field(
        default="NEW",
        validation_alias=AliasChoices("order_number", "orderNumber"),
    )
    refNumber: str = Field(..., min_length=1, validation_alias=AliasChoices("ref_number", "refNumber"))
    customer: str = Field(..., min_length=1)
    dispatcher: str = Field(..., min_length=1)

    truck: Optional[str] = None
    trailer: Optional[str] = None
    driver1: Optional[str] = None
    driver2: Optional[str] = None

    freightType: Optional[str] = Field(default=None, validation_alias=AliasChoices("freight_type", "freightType"))
    weight: Optional[float] = 0.0
    pallets: Optional[int] = 0
    ldm: Optional[float] = 0.0
    cases: Optional[int] = 0
    isHazmat: bool = Field(default=False, validation_alias=AliasChoices("is_hazmat", "isHazmat"))
    isHighValue: bool = Field(default=False, validation_alias=AliasChoices("is_high_value", "isHighValue"))
    tempType: Optional[str] = Field(default="C", validation_alias=AliasChoices("temp_type", "tempType"))
    tempMin: Optional[float] = Field(default=None, validation_alias=AliasChoices("temp_min", "tempMin"))
    tempMax: Optional[float] = Field(default=None, validation_alias=AliasChoices("temp_max", "tempMax"))
    precool: Optional[float] = None
    equipmentRequired: Optional[str] = Field(
        default=None,
        validation_alias=AliasChoices("equipment_required", "equipmentRequired"),
    )

    currency: str = "EUR"
    rateMethod: str = Field(default="Flat Rate", validation_alias=AliasChoices("rate_method", "rateMethod"))
    rate: float = 0.0
    rateUnits: float = Field(default=1.0, validation_alias=AliasChoices("rate_units", "rateUnits"))
    rateQtyUnit: Optional[str] = Field(
        default="Pallets",
        validation_alias=AliasChoices("rate_qty_unit", "rateQtyUnit"),
    )
    billTo: Optional[str] = Field(default=None, validation_alias=AliasChoices("bill_to", "billTo"))
    revision: int = Field(default=1)

    status: str = "AVAILABLE"
    invoiceStatus: str = Field(default="UNBILLABLE", validation_alias=AliasChoices("invoice_status", "invoiceStatus"))
    isHold: bool = Field(default=False, validation_alias=AliasChoices("is_hold", "isHold"))
    holdBy: Optional[str] = Field(default=None, validation_alias=AliasChoices("hold_by", "holdBy"))
    holdReason: Optional[str] = Field(default=None, validation_alias=AliasChoices("hold_reason", "holdReason"))

    addedBy: Optional[str] = Field(default=None, validation_alias=AliasChoices("added_by", "addedBy"))
    addedAt: Optional[datetime] = Field(default=None, validation_alias=AliasChoices("added_at", "addedAt"))
    extraCharges: Optional[str] = Field(
        default=None,
        validation_alias=AliasChoices("extra_charges", "extraCharges"),
    )


class OrderCreate(OrderBase):
    # Limitele se aplică doar la scriere, ca datele vechi să poată fi citite.
    weight: Optional[float] = Field(default=0.0, ge=0)
    pallets: Optional[int] = Field(default=0, ge=0)
    ldm: Optional[float] = Field(default=0.0, ge=0, le=13.6)
    cases: Optional[int] = Field(default=0, ge=0)
    rate: float = Field(default=0.0, ge=0)
    rateUnits: float = Field(default=1.0, ge=0, validation_alias=AliasChoices("rate_units", "rateUnits"))

    stops: List[StopCreate]
    generalMeta: Optional[dict[str, Any]] = Field(
        default=None,
        validation_alias=AliasChoices("general_meta", "generalMeta"),
    )


class Order(OrderBase):
    model_config = ConfigDict(from_attributes=True, populate_by_name=True)

    id: int
    distanceKm: float = Field(default=0.0, validation_alias=AliasChoices("distance_km", "distanceKm"))
    rateTotal: float = Field(default=0.0, validation_alias=AliasChoices("rate_total", "rateTotal"))
    stops: List[Stop] = []
    generalMeta: Optional[str] = Field(
        default=None,
        validation_alias=AliasChoices("general_meta", "generalMeta"),
    )
