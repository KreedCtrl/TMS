from pydantic import BaseModel, Field
from typing import List, Optional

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
    sequence: int
    stopType: str
    
    address1: str = Field(..., min_length=1)
    city: str = Field(..., min_length=1)
    state: str = Field(..., min_length=1)
    zipCode: str = Field(..., min_length=1)
    dateFrom: str 
    
    locationName: Optional[str] = None
    address2: Optional[str] = None
    timeFrom: Optional[str] = None
    dateTill: Optional[str] = None
    timeTill: Optional[str] = None
    contactName: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    isStrict: bool = False
    notes: Optional[str] = None

class StopCreate(StopBase):
    pass

class Stop(StopBase):
    id: int
    orderId: int
    class Config:
        from_attributes = True

class OrderBase(BaseModel):
    orderNumber: str
    refNumber: str 
    customer: str 
    dispatcher: str 
    
    freightType: Optional[str] = None
    weight: Optional[float] = 0
    pallets: Optional[int] = 0
    cases: Optional[int] = 0
    isHazmat: bool = False
    tempType: Optional[str] = None
    tempMin: Optional[float] = None
    equipmentRequired: Optional[str] = None # Camp nou
    
    rateMethod: str = "Flat Rate"
    rate: float = 0
    billTo: Optional[str] = None 

    status: str
    isHold: bool = False
    holdReason: Optional[str] = None

class OrderCreate(OrderBase):
    stops: List[StopCreate]

class Order(OrderBase):
    id: int
    stops: List[Stop] = []
    class Config:
        from_attributes = True