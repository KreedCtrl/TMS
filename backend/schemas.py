from datetime import datetime
from pydantic import AliasChoices, BaseModel, ConfigDict, Field
from typing import Any, List, Optional

class FreightType(BaseModel):
    id: int
    name: str
    class Config:
        from_attributes = True

class EquipmentType(BaseModel):
    id: int
    name: str
    class Config:
        from_attributes = True

class Customer(BaseModel):
    id: int
    name: str
    mc_number: Optional[str] = None
    address: Optional[str] = None
    class Config:
        from_attributes = True

class Dispatcher(BaseModel):
    id: int
    name: str
    class Config:
        from_attributes = True

class Location(BaseModel):
    id: int
    name: str
    address: str
    city: str
    state: str
    zip_code: str
    class Config:
        from_attributes = True

class Asset(BaseModel):
    id: int
    truck: str
    trailer: str
    driver1: str
    driver2: Optional[str] = None
    class Config:
        from_attributes = True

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

class OrderBase(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    orderNumber: str = Field(validation_alias=AliasChoices("order_number", "orderNumber"))
    refNumber: str = Field(validation_alias=AliasChoices("ref_number", "refNumber"))
    customer: str
    dispatcher: str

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