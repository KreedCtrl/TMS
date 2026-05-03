This file is a merged representation of the entire codebase, combined into a single document by Repomix.
The content has been processed where line numbers have been added, content has been formatted for parsing in markdown style, security check has been disabled.

# File Summary

## Purpose
This file contains a packed representation of the entire repository's contents.
It is designed to be easily consumable by AI systems for analysis, code review,
or other automated processes.

## File Format
The content is organized as follows:
1. This summary section
2. Repository information
3. Directory structure
4. Repository files (if enabled)
5. Multiple file entries, each consisting of:
  a. A header with the file path (## File: path/to/file)
  b. The full contents of the file in a code block

## Usage Guidelines
- This file should be treated as read-only. Any changes should be made to the
  original repository files, not this packed version.
- When processing this file, use the file path to distinguish
  between different files in the repository.
- Be aware that this file may contain sensitive information. Handle it with
  the same level of security as you would the original repository.

## Notes
- Some files may have been excluded based on .gitignore rules and Repomix's configuration
- Binary files are not included in this packed representation. Please refer to the Repository Structure section for a complete list of file paths, including binary files
- Files matching patterns in .gitignore are excluded
- Files matching default ignore patterns are excluded
- Line numbers have been added to the beginning of each line
- Content has been formatted for parsing in markdown style
- Security check has been disabled - content may contain sensitive information
- Files are sorted by Git change count (files with more changes are at the bottom)

# Directory Structure
```
backend/
  database.py/
    database.py
  main.py/
    main.py
  models.py/
    models.py
  schemas.py/
    schemas.py
  seed.py/
    seed.py
frontend/
  src/
    App.tsx/
      App.tsx
    components/
      GeneralTab.tsx/
        GeneralTab.tsx
      modals/
        EquipmentSelectModal.tsx/
          EquipmentSelectModal.tsx
        FreightSelectModal.tsx/
          FreightSelectModal.tsx
```

# Files

## File: backend/database.py/database.py
```python
 1: from sqlalchemy import create_engine
 2: from sqlalchemy.ext.declarative import declarative_base
 3: from sqlalchemy.orm import sessionmaker
 4: 
 5: SQLALCHEMY_DATABASE_URL = "sqlite:///./tms.db"
 6: 
 7: engine = create_engine(
 8:     SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False}
 9: )
10: SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
11: 
12: Base = declarative_base()
```

## File: backend/main.py/main.py
```python
  1: from fastapi import FastAPI, Depends, HTTPException
  2: from sqlalchemy.orm import Session
  3: from fastapi.middleware.cors import CORSMiddleware
  4: from typing import List
  5: 
  6: import models, schemas
  7: from database import SessionLocal, engine
  8: 
  9: models.Base.metadata.create_all(bind=engine)
 10: 
 11: app = FastAPI()
 12: 
 13: app.add_middleware(
 14:     CORSMiddleware,
 15:     allow_origins=["http://localhost:5173"],
 16:     allow_credentials=True,
 17:     allow_methods=["*"],
 18:     allow_headers=["*"],
 19: )
 20: 
 21: def get_db():
 22:     db = SessionLocal()
 23:     try:
 24:         yield db
 25:     finally:
 26:         db.close()
 27: 
 28: @app.post("/orders/", response_model=schemas.Order)
 29: def create_order(order: schemas.OrderCreate, db: Session = Depends(get_db)):
 30:     
 31:     final_order_number = order.orderNumber
 32:     if final_order_number == "NEW":
 33:         count = db.query(models.Order).count()
 34:         final_order_number = f"{100 + count}"
 35: 
 36:     final_bill_to = order.billTo if order.billTo else order.customer
 37: 
 38:     db_order = models.Order(
 39:         order_number = final_order_number,
 40:         ref_number = order.refNumber,
 41:         customer = order.customer,
 42:         dispatcher = order.dispatcher,
 43:         status = order.status,
 44:         
 45:         freight_type = order.freightType,
 46:         weight = order.weight,
 47:         pallets = order.pallets,
 48:         cases = order.cases,
 49:         is_hazmat = order.isHazmat,
 50:         temp_type = order.tempType,
 51:         temp_min = order.tempMin,
 52:         equipment_required = order.equipmentRequired,
 53: 
 54:         rate_method = order.rateMethod,
 55:         rate = order.rate,
 56:         bill_to = final_bill_to,
 57:         is_hold = order.isHold,
 58:         hold_reason = order.holdReason
 59:     )
 60: 
 61:     db.add(db_order)
 62:     db.commit()
 63:     db.refresh(db_order)
 64: 
 65:     for stop in order.stops:
 66:         db_stop = models.Stop(
 67:             order_id = db_order.id,
 68:             sequence = stop.sequence,
 69:             stop_type = stop.stopType,         
 70:             location_name = stop.locationName, 
 71:             address = stop.address,
 72:             city = stop.city,
 73:             state = stop.state,
 74:             zip_code = stop.zipCode,           
 75:             date_from = stop.dateFrom,         
 76:             time_from = stop.timeFrom,
 77:             date_till = stop.dateTill,
 78:             time_till = stop.timeTill,
 79:             is_strict = stop.isStrict,         
 80:             miles = stop.miles,
 81:             status = "PENDING"
 82:         )
 83:         db.add(db_stop)
 84:     
 85:     db.commit()
 86:     return db_order
 87: 
 88: @app.get("/customers/")
 89: def get_customers(db: Session = Depends(get_db)):
 90:     return db.query(models.DbCustomer).all()
 91: 
 92: @app.get("/dispatchers/")
 93: def get_dispatchers(db: Session = Depends(get_db)):
 94:     return db.query(models.DbDispatcher).all()
 95: 
 96: @app.get("/locations/")
 97: def get_locations(search: str = "", db: Session = Depends(get_db)):
 98:     query = db.query(models.DbLocation)
 99:     if search:
100:         search_fmt = f"%{search}%"
101:         query = query.filter(
102:             (models.DbLocation.name.ilike(search_fmt)) | 
103:             (models.DbLocation.city.ilike(search_fmt))
104:         )
105:     return query.all()
106: 
107: @app.get("/assets/")
108: def get_assets(db: Session = Depends(get_db)):
109:     return db.query(models.DbAsset).all()
110: 
111: @app.get("/equipment/")
112: def get_equipment(db: Session = Depends(get_db)):
113:     return db.query(models.DbEquipmentType).all()
```

## File: backend/models.py/models.py
```python
  1: from sqlalchemy import Boolean, Column, ForeignKey, Integer, String, Float, DateTime
  2: from sqlalchemy.orm import relationship
  3: from database import Base
  4: from datetime import datetime
  5: 
  6: 
  7: class DbFreightType(Base):
  8:     __tablename__ = "freight_types"
  9:     id = Column(Integer, primary_key=True, index=True)
 10:     name = Column(String)
 11: 
 12: class DbCustomer(Base):
 13:     __tablename__ = "customers"
 14:     id = Column(Integer, primary_key=True, index=True)
 15:     name = Column(String)
 16:     mc_number = Column(String)
 17:     address = Column(String, nullable=True)
 18: 
 19: class DbDispatcher(Base):
 20:     __tablename__ = "dispatchers"
 21:     id = Column(Integer, primary_key=True, index=True)
 22:     name = Column(String)
 23: 
 24: class DbLocation(Base):
 25:     __tablename__ = "locations"
 26:     id = Column(Integer, primary_key=True, index=True)
 27:     name = Column(String)
 28:     address = Column(String)
 29:     city = Column(String)
 30:     state = Column(String)
 31:     zip_code = Column(String)
 32: 
 33: class DbAsset(Base):
 34:     __tablename__ = "assets"
 35:     id = Column(Integer, primary_key=True, index=True)
 36:     truck = Column(String)
 37:     trailer = Column(String)
 38:     driver1 = Column(String)
 39:     driver2 = Column(String, nullable=True)
 40: 
 41: class DbEquipmentType(Base):
 42:     __tablename__ = "equipment_types"
 43:     id = Column(Integer, primary_key=True, index=True)
 44:     name = Column(String)
 45: 
 46: class Order(Base):
 47:     __tablename__ = "orders"
 48:     id = Column(Integer, primary_key=True, index=True)
 49:     
 50:     order_number = Column(String, unique=True, index=True)
 51:     ref_number = Column(String)
 52:     customer = Column(String)
 53:     dispatcher = Column(String)
 54:     
 55:     status = Column(String, default="AVAILABLE")
 56:     is_hold = Column(Boolean, default=False)
 57:     hold_by = Column(String, nullable=True)     
 58:     hold_reason = Column(String, nullable=True) 
 59:     
 60:     freight_type = Column(String, nullable=True)
 61:     weight = Column(Float, default=0)
 62:     pallets = Column(Integer, default=0)
 63:     cases = Column(Integer, default=0)
 64:     is_hazmat = Column(Boolean, default=False)
 65:     is_high_value = Column(Boolean, default=False)
 66:     equipment_required = Column(String, nullable=True)
 67:     
 68:     temp_type = Column(String, nullable=True)
 69:     temp_min = Column(Float, nullable=True)
 70:     temp_max = Column(Float, nullable=True)
 71:     precool = Column(Float, nullable=True)
 72:     
 73:     rate_method = Column(String, default="Flat Rate")
 74:     rate = Column(Float, default=0.0)
 75:     bill_to = Column(String)
 76:     revision = Column(Integer, default=1)
 77:     
 78:     truck_id = Column(String, nullable=True)
 79:     trailer_id = Column(String, nullable=True)
 80:     driver_id = Column(String, nullable=True)
 81: 
 82:     stops = relationship("Stop", back_populates="order", cascade="all, delete-orphan")
 83:     logs = relationship("OrderLog", back_populates="order", cascade="all, delete-orphan")
 84:     charges = relationship("ExtraCharge", back_populates="order", cascade="all, delete-orphan")
 85: 
 86: class Stop(Base):
 87:     __tablename__ = "stops"
 88:     id = Column(Integer, primary_key=True, index=True)
 89:     order_id = Column(Integer, ForeignKey("orders.id"))
 90:     
 91:     sequence = Column(Integer)
 92:     stop_type = Column(String)
 93:     
 94:     location_name = Column(String, nullable=True)
 95:     address1 = Column(String)
 96:     address2 = Column(String, nullable=True)
 97:     city = Column(String)
 98:     state = Column(String)
 99:     zip_code = Column(String)
100:     
101:     contact_name = Column(String, nullable=True)
102:     phone = Column(String, nullable=True)
103:     email = Column(String, nullable=True)
104:     
105:     is_strict = Column(Boolean, default=False)
106:     date_from = Column(String)
107:     time_from = Column(String)
108:     date_till = Column(String, nullable=True)
109:     time_till = Column(String, nullable=True)
110:     
111:     notes = Column(String, nullable=True)
112: 
113:     order = relationship("Order", back_populates="stops")
114: 
115: 
116: class ExtraCharge(Base):
117:     __tablename__ = "extra_charges"
118:     id = Column(Integer, primary_key=True, index=True)
119:     order_id = Column(Integer, ForeignKey("orders.id"))
120:     category = Column(String)
121:     description = Column(String)
122:     amount = Column(Float)
123:     
124:     order = relationship("Order", back_populates="charges")
125: 
126: class OrderLog(Base):
127:     __tablename__ = "order_logs"
128:     id = Column(Integer, primary_key=True, index=True)
129:     order_id = Column(Integer, ForeignKey("orders.id"))
130:     user = Column(String)
131:     action = Column(String)
132:     details = Column(String)
133:     timestamp = Column(DateTime, default=datetime.utcnow)
134:     
135:     order = relationship("Order", back_populates="logs")
```

## File: backend/schemas.py/schemas.py
```python
 1: from pydantic import BaseModel, Field
 2: from typing import List, Optional
 3: 
 4: class StopBase(BaseModel):
 5:     sequence: int
 6:     stopType: str
 7:     
 8:     address1: str = Field(..., min_length=1)
 9:     city: str = Field(..., min_length=1)
10:     state: str = Field(..., min_length=1)
11:     zipCode: str = Field(..., min_length=1)
12:     dateFrom: str 
13:     
14:     locationName: Optional[str] = None
15:     address2: Optional[str] = None
16:     timeFrom: Optional[str] = None
17:     dateTill: Optional[str] = None
18:     timeTill: Optional[str] = None
19:     contactName: Optional[str] = None
20:     phone: Optional[str] = None
21:     email: Optional[str] = None
22:     isStrict: bool = False
23:     notes: Optional[str] = None
24: 
25: class StopCreate(StopBase):
26:     pass
27: 
28: class Stop(StopBase):
29:     id: int
30:     orderId: int
31:     class Config:
32:         from_attributes = True
33: 
34: class OrderBase(BaseModel):
35:     orderNumber: str
36:     refNumber: str 
37:     customer: str 
38:     dispatcher: str 
39:     
40:     freightType: Optional[str] = None
41:     weight: Optional[float] = 0
42:     pallets: Optional[int] = 0
43:     cases: Optional[int] = 0
44:     isHazmat: bool = False
45:     tempType: Optional[str] = None
46:     tempMin: Optional[float] = None
47:     equipmentRequired: Optional[str] = None
48: 
49:     rateMethod: str = "Flat Rate"
50:     rate: float = 0
51:     billTo: Optional[str] = None 
52: 
53:     status: str
54:     isHold: bool = False
55:     holdReason: Optional[str] = None
56: 
57: class OrderCreate(OrderBase):
58:     stops: List[StopCreate]
59: 
60: class Order(OrderBase):
61:     id: int
62:     stops: List[Stop] = []
63:     class Config:
64:         from_attributes = True
```

## File: backend/seed.py/seed.py
```python
 1: from sqlalchemy.orm import Session
 2: from database import SessionLocal, engine
 3: import models
 4: 
 5: models.Base.metadata.create_all(bind=engine)
 6: 
 7: db = SessionLocal()
 8: 
 9: 
10: dispatchers_data = [
11:     {"name": "Catalin R"},
12:     {"name": "Andrei U"},
13:     {"name": "Vadim P"}
14: ]
15: 
16: locations_data = [
17:     {"name": "KIK RYDER WAREHOUSE", "address": "3451 S CHICAGO ST", "city": "ELWOOD", "state": "IL", "zip_code": "60436"},
18:     {"name": "COSTCO WHOLESALE DC 1052", "address": "5236 INTERCOASTAL DR", "city": "MONROVIA", "state": "MD", "zip_code": "21770"},
19:     {"name": "NESTLE WATERS", "address": "8501 NW 80TH STREET", "city": "Medley", "state": "FL", "zip_code": "33166"},
20:     {"name": "CENVEO WILLIAMSBURG", "address": "871 JUNIATA RIVER RD", "city": "WILLIAMSBURG", "state": "PA", "zip_code": "16693"},
21:     {"name": "FREEDOM GRAPHICS", "address": "780 MC CLURE ROAD", "city": "AURORA", "state": "IL", "zip_code": "60504"},
22:     {"name": "Standard Bag Manufacturing Co.", "address": "1800 SW Merlo Dr", "city": "Beaverton", "state": "OR", "zip_code": "97003"},
23:     {"name": "Miller Milling Oakland", "address": "2201 E 7th Street", "city": "Oakland", "state": "CA", "zip_code": "94606"},
24:     {"name": "Shipper/Receiver", "address": "795 Jaggers Lane", "city": "Rayville", "state": "LA", "zip_code": "71269"},
25: ]
26: 
27: customers_data = [
28:     {"name": "TransportationOne", "mc_number": "1208382"},
29:     {"name": "Redwood", "mc_number": "3858876"},
30:     {"name": "Daybreak Fast Freight, INC", "mc_number": "195263"},
31:     {"name": "Tallgrass Freight, Co.", "mc_number": "539135"},
32:     {"name": "Infinity Logistics Group, LLC", "mc_number": "1023420"},
33: ]
34: 
35: assets_data = [
36:     {"truck": "9999", "trailer": "9003", "driver1": "Brian Wright", "driver2": ""},
37:     {"truck": "10", "trailer": "953288", "driver1": "Desley Licorish", "driver2": ""},
38:     {"truck": "20400", "trailer": "2003", "driver1": "Jean Ralph", "driver2": ""},
39:     {"truck": "3637", "trailer": "237010", "driver1": "Johnny Almira", "driver2": "Alphonso Fuller"},
40: ]
41: 
42: freight_types = [
43:     {"name": "Freight All Kinds"},
44:     {"name": "Refrigerated Goods"},
45:     {"name": "Produce"},
46:     {"name": "Mail"},
47:     {"name": "Hazmat"}
48: ]
49: 
50: equipment_types = [
51:     {"name": "Van"},
52:     {"name": "Reefer"},
53:     {"name": "Flatbed"},
54:     {"name": "Step Deck"},
55:     {"name": "Power Only"},
56:     {"name": "Box Truck"}
57: ]
58: 
59: def seed_data():
60:     db.query(models.DbDispatcher).delete()
61:     db.query(models.DbLocation).delete()
62:     db.query(models.DbCustomer).delete()
63:     db.query(models.DbAsset).delete()
64:     db.query(models.DbFreightType).delete()
65:     db.commit()
66: 
67:     print("Seeding Dispatchers...")
68:     for d in dispatchers_data:
69:         db.add(models.DbDispatcher(**d))
70:     
71:     print("Seeding Locations...")
72:     for l in locations_data:
73:         db.add(models.DbLocation(**l))
74: 
75:     print("Seeding Customers...")
76:     for c in customers_data:
77:         db.add(models.DbCustomer(**c))
78: 
79:     print("Seeding Assets...")
80:     for a in assets_data:
81:         db.add(models.DbAsset(**a))
82: 
83:     print("Seeding Freight Types...")
84:     for f in freight_types:
85:         db.add(models.DbFreightType(**f))
86: 
87:     print("Seeding Equipment Types...")
88:     for e in equipment_types:
89:         db.add(models.DbEquipmentType(**e))
90: 
91:     db.commit()
92:     print("Database seeded successfully!")
93:     db.close()
94: 
95: 
96: if __name__ == "__main__":
97:     seed_data()
```

## File: frontend/src/App.tsx/App.tsx
```typescript
  1: import { useState } from 'react';
  2: import { Sidebar } from './components/Sidebar';
  3: import { OrderToolbar } from './components/OrderToolbar';
  4: import { OrderHeader } from './components/OrderHeader';
  5: import { MapPin, Box, Truck, DollarSign, Clock } from 'lucide-react';
  6: import { StopsTab } from './components/StopsTab';
  7: import { GeneralTab } from './components/GeneralTab';
  8: import { OperationsTab } from './components/OperationsTab';
  9: import { RatingTab } from './components/RatingTab';
 10: import { HistoryTab } from './components/HistoryTab';
 11: import { CustomerSelectModal } from './components/modals/CutomerSelectModal';
 12: import { DispatcherSelectModal } from './components/modals/DispatcherSelectModal';
 13: import { EquipmentSelectModal } from './components/modals/EquipmentSelectModal';
 14: import { FreightSelectModal } from './components/modals/FreightSelectModal';
 15: 
 16: type AppMode = 'VIEW' | 'CREATE' | 'EDIT' | 'SEARCH';
 17: 
 18: const emptyOrder = {
 19:   orderNumber: '',
 20:   refNumber: '',
 21:   customer: '',
 22:   dispatcher: '',
 23:   status: '',
 24:   invoiceStatus: 'UNBILLABLE',
 25:   isHold: false,
 26:   holdReason: '',
 27:   freightType: '',
 28:   equipmentRequired: '',
 29:   weight: 0,
 30:   pallets: 0,
 31:   cases: 0
 32: };
 33: 
 34: function App() {
 35:   const [mode, setMode] = useState<AppMode>('VIEW');
 36:   const [activeTab, setActiveTab] = useState('stops');
 37:   const [loadData, setLoadData] = useState(emptyOrder);
 38: 
 39:   const [isCustomerModalOpen, setCustomerModalOpen] = useState(false);
 40:   const [isDispatcherModalOpen, setDispatcherModalOpen] = useState(false);
 41:   const [isEquipmentOpen, setEquipmentOpen] = useState(false);
 42:   const [isFreightOpen, setFreightOpen] = useState(false);
 43: 
 44: 
 45:   const handleDispatchSelect = (name: string) => {
 46:     setLoadData(prev => ({ ...prev, dispatcher: name }));
 47:   };
 48: 
 49:   const updateData = (field: string, value: any) => {
 50:     setLoadData(prev => ({ ...prev, [field]: value }));
 51:   };
 52: 
 53:   const handleCustomerSelect = (customerName: string, refNumber: string) => {
 54:     setLoadData(prev => ({
 55:       ...prev,
 56:       customer: customerName,
 57:       refNumber: refNumber
 58:     }));
 59:   };
 60: 
 61:   const handleAction = async (action: string) => {
 62:     console.log("Action triggered:", action);
 63: 
 64:     switch (action) {
 65:       case 'CREATE':
 66:         setMode('CREATE');
 67:         setLoadData({ ...emptyOrder, orderNumber: '', status: 'AVAILABLE' });
 68:         break;
 69: 
 70:       case 'UPDATE':
 71:         setMode('EDIT');
 72:         break;
 73: 
 74:       case 'SEARCH':
 75:         setMode('SEARCH');
 76:         setLoadData(prev => ({ ...prev, orderNumber: '', refNumber: '', customer: '' }));
 77:         break;
 78: 
 79:       case 'SAVE_EXECUTE':
 80:         if (mode === 'CREATE' || mode === 'EDIT') {
 81:           try {
 82:             const payload = { ...loadData, stops: [] };
 83:             console.log("Sending:", payload);
 84: 
 85:             const response = await fetch('http://127.0.0.1:8000/orders/', {
 86:               method: 'POST',
 87:               headers: { 'Content-Type': 'application/json' },
 88:               body: JSON.stringify(payload)
 89:             });
 90: 
 91:             if (response.ok) {
 92:               const savedOrder = await response.json();
 93:               console.log("Server:", savedOrder);
 94:               alert("Saved! ID: " + savedOrder.id);
 95:               setMode('VIEW');
 96:               updateData('orderNumber', savedOrder.orderNumber);
 97:             } else {
 98:               const err = await response.json();
 99:               alert("Error: " + JSON.stringify(err));
100:             }
101:           } catch (e) {
102:             console.error(e);
103:             alert("Error saving");
104:           }
105:         }
106:         break;
107: 
108:       case 'DISCARD':
109:         setMode('VIEW');
110:         alert("Discarded changes");
111:         break;
112: 
113:       case 'VOID':
114:         updateData('status', loadData.status === 'VOID' ? 'AVAILABLE' : 'VOID');
115:         break;
116:     }
117:   };
118: 
119:   return (
120:     <div className="flex h-screen bg-[#F4F5F7] font-sans text-[#172b4d] overflow-hidden select-none">
121:       <Sidebar />
122: 
123:       <div className="flex-1 flex flex-col relative p-2">
124:         <div className="flex-1 bg-white rounded-lg shadow-2xl border border-gray-300 flex flex-col overflow-hidden">
125: 
126:           <OrderToolbar mode={mode} status={loadData.status} onAction={handleAction} />
127: 
128:           <OrderHeader
129:             mode={mode}
130:             data={loadData}
131:             setData={updateData}
132:             onToggleHold={() => updateData('isHold', !loadData.isHold)}
133:             onOpenCustomer={() => {
134:               if (mode === 'CREATE' || mode === 'EDIT') {
135:                 setCustomerModalOpen(true);
136:               }
137:             }}
138:             onOpenDispatch={() => {
139:               if (mode === 'CREATE' || mode === 'EDIT') {
140:                 setDispatcherModalOpen(true);
141:               }
142:             }}
143:           />
144: 
145:           <div className="bg-white border-b border-gray-300 flex px-2 gap-1 pt-2 shrink-0">
146:             {[
147:               { id: 'stops', label: 'STOPS', icon: MapPin },
148:               { id: 'general', label: 'GENERAL', icon: Box },
149:               { id: 'ops', label: 'OPERATIONS', icon: Truck },
150:               { id: 'rating', label: 'RATING', icon: DollarSign },
151:               { id: 'history', label: 'HISTORY', icon: Clock },
152:             ].map((tab) => (
153:               <button
154:                 key={tab.id}
155:                 onClick={() => setActiveTab(tab.id)}
156:                 className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-t-md font-bold text-[13px] uppercase tracking-wide transition-all relative top-[1px] ${activeTab === tab.id
157:                   ? 'bg-[#f4f5f7] border-t border-l border-r border-gray-300 text-[#0052cc] z-10'
158:                   : 'text-[#5e6c84] hover:text-[#172b4d] hover:bg-gray-50 border border-transparent'
159:                   }`}
160:               >
161:                 <tab.icon size={16} strokeWidth={2.5} className={activeTab === tab.id ? 'text-[#0052cc]' : 'text-gray-400'} />
162:                 {tab.label}
163:                 {activeTab === tab.id && <div className="absolute top-0 left-0 w-full h-[3px] bg-[#0052cc] rounded-t-md"></div>}
164:               </button>
165:             ))}
166:           </div>
167: 
168:           <div className="flex-1 bg-white overflow-hidden flex flex-col">
169:             {activeTab === 'stops' ? <StopsTab mode={mode} /> :
170:             activeTab === 'general' ? (
171:                 <GeneralTab
172:                   mode={mode}
173:                   data={loadData}
174:                   updateData={updateData}
175:                   onOpenEquipment={() => setEquipmentOpen(true)}
176:                   onOpenFreight={() => setFreightOpen(true)}
177:                 />
178:               ) :
179:               activeTab === 'ops' ? <OperationsTab mode={mode} /> :
180:               activeTab === 'rating' ? <RatingTab mode={mode} /> :
181:               activeTab === 'history' ? <HistoryTab /> :
182:               null}
183:           </div>
184: 
185:         </div>
186:       </div>
187: 
188:       <CustomerSelectModal
189:         isOpen={isCustomerModalOpen}
190:         onClose={() => setCustomerModalOpen(false)}
191:         onSelect={handleCustomerSelect}
192:       />
193:       <DispatcherSelectModal
194:         isOpen={isDispatcherModalOpen}
195:         onClose={() => setDispatcherModalOpen(false)}
196:         onSelect={handleDispatchSelect}
197:       />
198:       <EquipmentSelectModal
199:         isOpen={isEquipmentOpen}
200:         onClose={() => setEquipmentOpen(false)}
201:         onSelect={(val) => updateData('equipmentRequired', val)}
202:       />
203:       {<FreightSelectModal
204:         isOpen={isFreightOpen}
205:         onClose={() => setFreightOpen(false)}
206:         onSelect={(val) => updateData('freightType', val)}
207:       />
208:       }
209:     </div>
210:   );
211: }
212: 
213: export default App;
```

## File: frontend/src/components/GeneralTab.tsx/GeneralTab.tsx
```typescript
  1: import { useState } from 'react';
  2: import {
  3:     Plus, X, Thermometer, Box, AlertTriangle,
  4:     ShieldAlert, Truck, Search
  5: } from 'lucide-react';
  6: 
  7: interface GeneralTabProps {
  8:     mode: string;
  9:     onOpenFreight?: () => void;
 10:     onOpenEquipment?: () => void;
 11:     data: any;
 12:     updateData: (field: string, value: any) => void;
 13: }
 14: 
 15: export function GeneralTab({ mode }: { mode: string }) {
 16:     const isEditing = mode !== 'VIEW';
 17: 
 18:     const labelClass = "block text-[11px] text-[#5e6c84] font-bold uppercase tracking-wider mb-1";
 19:     const inputClass = "h-8 px-2 border border-gray-400 rounded-[3px] text-sm font-bold text-[#172b4d] w-full";
 20:     const addTableBtn = "flex items-center gap-1 px-2 py-1 bg-white border border-gray-400 rounded text-[10px] font-bold text-[#0052cc] hover:bg-blue-50 transition-all disabled:opacity-50 disabled:bg-gray-100";
 21: 
 22:     const [freight, setFreight] = useState({
 23:         type: '',
 24:         weight: '',
 25:         pallets: '',
 26:         cases: '',
 27:         isHazmat: false,
 28:         isHighValue: false
 29:     });
 30: 
 31:     const [equip, setEquip] = useState({
 32:         type: '',
 33:         tempUnit: '',
 34:         minTemp: '',
 35:         maxTemp: '',
 36:         precool: ''
 37:     });
 38: 
 39:     const [refs, setRefs] = useState([{ id: 1, type: 'Sales Order', value: 'SO-9988-A', units: '' }]);
 40:     const [comments, setComments] = useState([{ id: 1, type: 'Internal', text: 'Customer requires macro tracking.' }]);
 41: 
 42:     const addRef = () => setRefs([...refs, { id: Math.random(), type: '', value: '', units: '' }]);
 43:     const deleteRef = (id: number) => setRefs(refs.filter(r => r.id !== id));
 44: 
 45:     const addComment = () => setComments([...comments, { id: Math.random(), type: 'Internal', text: '' }]);
 46:     const deleteComment = (id: number) => setComments(comments.filter(c => c.id !== id));
 47: 
 48:     return (
 49:         <div className="flex h-full flex-col bg-white">
 50: 
 51:             <div className="sticky top-0 z-20 grid grid-cols-2 border-b border-gray-400 bg-[#f4f5f7] shrink-0">
 52:                 <div className="px-6 py-3 border-r border-gray-400 flex items-center gap-2">
 53:                     <h2 className="text-base font-bold text-[#172b4d]">Freight Information</h2>
 54:                 </div>
 55:                 <div className="px-6 py-3 flex items-center gap-2">
 56:                     <h2 className="text-base font-bold text-[#172b4d]">Equipment & Temperature</h2>
 57:                 </div>
 58:             </div>
 59: 
 60:             <div className="flex-1 overflow-y-auto">
 61: 
 62:                 <div className="grid grid-cols-2">
 63: 
 64:                     <div className="p-6 border-r border-gray-400 flex flex-col gap-6">
 65: 
 66:                         <div>
 67:                             <label className={labelClass}>Freight Type</label>
 68:                             <div className="flex gap-2">
 69:                                 <input
 70:                                     type="text"
 71:                                     value={freight.type}
 72:                                     disabled={true}
 73:                                     className={`${inputClass} bg-gray-50 text-gray-700`}
 74:                                 />
 75:                                 <button disabled={!isEditing} className="h-9 px-4 flex items-center gap-2 bg-white border border-gray-400 rounded text-sm font-bold text-[#172b4d] hover:bg-blue-50 hover:border-[#0052cc] transition-all disabled:opacity-50 disabled:bg-gray-50">
 76:                                     <Box size={16} strokeWidth={2.5} />
 77:                                 </button>
 78:                             </div>
 79:                         </div>
 80: 
 81:                         <div className="grid grid-cols-3 gap-4">
 82:                             <div>
 83:                                 <label className={labelClass}>Total Weight</label>
 84:                                 <input
 85:                                     type="text"
 86:                                     value={freight.weight}
 87:                                     onChange={e => setFreight({ ...freight, weight: e.target.value })}
 88:                                     disabled={!isEditing}
 89:                                     className={inputClass}
 90:                                 />
 91:                             </div>
 92:                             <div>
 93:                                 <label className={labelClass}>Total Pallets</label>
 94:                                 <input
 95:                                     type="text"
 96:                                     value={freight.pallets}
 97:                                     onChange={e => setFreight({ ...freight, pallets: e.target.value })}
 98:                                     disabled={!isEditing}
 99:                                     className={inputClass}
100:                                 />
101:                             </div>
102:                             <div>
103:                                 <label className={labelClass}>Total Cases</label>
104:                                 <input
105:                                     type="text"
106:                                     value={freight.cases}
107:                                     onChange={e => setFreight({ ...freight, cases: e.target.value })}
108:                                     disabled={!isEditing}
109:                                     className={inputClass}
110:                                 />
111:                             </div>
112:                         </div>
113: 
114:                         <div className="flex gap-6 pt-2">
115:                             <label className="flex items-center gap-2 cursor-pointer">
116:                                 <input
117:                                     type="checkbox"
118:                                     checked={freight.isHazmat}
119:                                     onChange={() => isEditing && setFreight({ ...freight, isHazmat: !freight.isHazmat })}
120:                                     disabled={!isEditing}
121:                                     className="w-4 h-4 text-orange-600 rounded border-gray-400 focus:ring-orange-500"
122:                                 />
123:                                 <div className="flex items-center gap-1">
124:                                     <AlertTriangle size={14} className={freight.isHazmat ? "text-orange-600" : "text-gray-400"} />
125:                                     <span className={`text-[11px] font-bold uppercase ${freight.isHazmat ? "text-orange-600" : "text-gray-500"}`}>Hazmat</span>
126:                                 </div>
127:                             </label>
128: 
129:                             <label className="flex items-center gap-2 cursor-pointer">
130:                                 <input
131:                                     type="checkbox"
132:                                     checked={freight.isHighValue}
133:                                     onChange={() => isEditing && setFreight({ ...freight, isHighValue: !freight.isHighValue })}
134:                                     disabled={!isEditing}
135:                                     className="w-4 h-4 text-blue-600 rounded border-gray-400 focus:ring-blue-500"
136:                                 />
137:                                 <div className="flex items-center gap-1">
138:                                     <ShieldAlert size={14} className={freight.isHighValue ? "text-blue-600" : "text-gray-400"} />
139:                                     <span className={`text-[11px] font-bold uppercase ${freight.isHighValue ? "text-blue-600" : "text-gray-500"}`}>High Value</span>
140:                                 </div>
141:                             </label>
142:                         </div>
143:                     </div>
144: 
145:                     <div className="p-6 flex flex-col gap-6">
146: 
147:                         <div>
148:                             <label className={labelClass}>Equipment Required</label>
149:                             <div className="flex gap-2">
150:                                 <input
151:                                     type="text"
152:                                     value={equip.type}
153:                                     disabled={true}
154:                                     className={`${inputClass} bg-gray-50 text-gray-700`}
155:                                 />
156:                                 <button disabled={!isEditing} className="h-9 px-4 flex items-center gap-2 bg-white border border-gray-400 rounded text-sm font-bold text-[#172b4d] hover:bg-blue-50 hover:border-[#0052cc] transition-all disabled:opacity-50 disabled:bg-gray-50">
157:                                     <Truck size={16} strokeWidth={2.5} />
158:                                 </button>
159:                             </div>
160:                         </div>
161: 
162:                         <div>
163:                             <div className="flex justify-between items-end mb-1">
164:                                 <label className={labelClass}>Temperature Control</label>
165:                                 <div className="flex bg-gray-200 rounded p-0.5 border border-gray-300">
166:                                     <button
167:                                         onClick={() => isEditing && setEquip({ ...equip, tempUnit: 'F' })}
168:                                         className={`px-2 py-0.5 text-[10px] font-bold rounded-sm transition-all ${equip.tempUnit === 'F' ? 'bg-white text-[#0052cc] shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
169:                                     >°F</button>
170:                                     <button
171:                                         onClick={() => isEditing && setEquip({ ...equip, tempUnit: 'C' })}
172:                                         className={`px-2 py-0.5 text-[10px] font-bold rounded-sm transition-all ${equip.tempUnit === 'C' ? 'bg-white text-[#0052cc] shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
173:                                     >°C</button>
174:                                 </div>
175:                             </div>
176: 
177:                             <div className="grid grid-cols-3 gap-4">
178:                                 <div>
179:                                     <label className={labelClass}>Min Temp</label>
180:                                     <div className="relative">
181:                                         <input
182:                                             type="text"
183:                                             value={equip.minTemp}
184:                                             onChange={e => setEquip({ ...equip, minTemp: e.target.value })}
185:                                             disabled={!isEditing}
186:                                             className={inputClass}
187:                                         />
188:                                         <Thermometer size={14} className="absolute right-2 top-2.5 text-gray-400" />
189:                                     </div>
190:                                 </div>
191:                                 <div>
192:                                     <label className={labelClass}>Max Temp</label>
193:                                     <div className="relative">
194:                                         <input
195:                                             type="text"
196:                                             value={equip.maxTemp}
197:                                             onChange={e => setEquip({ ...equip, maxTemp: e.target.value })}
198:                                             disabled={!isEditing}
199:                                             className={inputClass}
200:                                         />
201:                                         <Thermometer size={14} className="absolute right-2 top-2.5 text-gray-400" />
202:                                     </div>
203:                                 </div>
204:                                 <div>
205:                                     <label className={labelClass}>Precool</label>
206:                                     <div className="relative">
207:                                         <input
208:                                             type="text"
209:                                             value={equip.precool}
210:                                             onChange={e => setEquip({ ...equip, precool: e.target.value })}
211:                                             disabled={!isEditing}
212:                                             className={inputClass}
213:                                         />
214:                                         <Thermometer size={14} className="absolute right-2 top-2.5 text-blue-400" />
215:                                     </div>
216:                                 </div>
217:                             </div>
218:                         </div>
219:                     </div>
220: 
221:                 </div>
222: 
223:                 <div className="border-t border-gray-400"></div>
224:                 <div className="grid grid-cols-2">
225: 
226:                     <div className="p-6">
227:                         <div className="flex justify-between items-center mb-2">
228:                             <h3 className="text-base font-bold text-[#172b4d]">General References</h3>
229:                             <button disabled={!isEditing} onClick={addRef} className={addTableBtn}><Plus size={12} strokeWidth={3} /> Add Ref</button>
230:                         </div>
231:                         <div className="border border-gray-400 rounded overflow-hidden">
232:                             <table className="w-full text-xs">
233:                                 <thead className="bg-gray-100 font-bold text-gray-600 uppercase border-b border-gray-300">
234:                                     <tr>
235:                                         <th className="px-2 py-1.5 text-left border-r border-gray-300">Type</th>
236:                                         <th className="px-2 py-1.5 text-left border-r border-gray-300">Value</th>
237:                                         <th className="px-2 py-1.5 text-left border-r border-gray-300">Units</th>
238:                                         <th className="w-8"></th>
239:                                     </tr>
240:                                 </thead>
241:                                 <tbody className="divide-y divide-gray-200 bg-white">
242:                                     {refs.map(r => (
243:                                         <tr key={r.id}>
244:                                             <td className="p-0 border-r border-gray-200"><input disabled={!isEditing} className="w-full px-2 py-1.5 border-none bg-transparent focus:ring-0 font-medium text-gray-800" defaultValue={r.type} /></td>
245:                                             <td className="p-0 border-r border-gray-200"><input disabled={!isEditing} className="w-full px-2 py-1.5 border-none bg-transparent focus:ring-0 font-bold text-gray-800" defaultValue={r.value} /></td>
246:                                             <td className="p-0 border-r border-gray-200"><input disabled={!isEditing} className="w-full px-2 py-1.5 border-none bg-transparent focus:ring-0 text-gray-800" defaultValue={r.units} /></td>
247:                                             <td className="p-0 text-center"><button disabled={!isEditing} onClick={() => deleteRef(r.id)} className="text-gray-400 hover:text-red-600 disabled:opacity-0 p-1"><X size={14} /></button></td>
248:                                         </tr>
249:                                     ))}
250:                                 </tbody>
251:                             </table>
252:                         </div>
253:                     </div>
254: 
255:                     <div className="p-6">
256:                         <div className="flex justify-between items-center mb-2">
257:                             <h3 className="text-base font-bold text-[#172b4d]">General Comments</h3>
258:                             <button disabled={!isEditing} onClick={addComment} className={addTableBtn}><Plus size={12} strokeWidth={3} /> Add Comment</button>
259:                         </div>
260:                         <div className="border border-gray-400 rounded overflow-hidden">
261:                             <table className="w-full text-xs">
262:                                 <thead className="bg-gray-100 font-bold text-gray-600 uppercase border-b border-gray-300">
263:                                     <tr><th className="px-2 py-1.5 text-left border-r border-gray-300 w-24">Type</th><th className="px-2 py-1.5 text-left">Note</th><th className="w-8"></th></tr>
264:                                 </thead>
265:                                 <tbody className="divide-y divide-gray-200 bg-white">
266:                                     {comments.map(c => (
267:                                         <tr key={c.id}>
268:                                             <td className="p-0 border-r border-gray-200">
269:                                                 <select disabled={!isEditing} className="w-full px-1 py-1.5 border-none bg-transparent focus:ring-0 font-medium text-gray-800 text-[11px]" defaultValue={c.type}><option>Driver</option><option>Internal</option><option>Accounting</option></select>
270:                                             </td>
271:                                             <td className="p-0 border-r border-gray-200"><input disabled={!isEditing} className="w-full px-2 py-1.5 border-none bg-transparent focus:ring-0 text-gray-800" defaultValue={c.text} /></td>
272:                                             <td className="p-0 text-center"><button disabled={!isEditing} onClick={() => deleteComment(c.id)} className="text-gray-400 hover:text-red-600 disabled:opacity-0 p-1"><X size={14} /></button></td>
273:                                         </tr>
274:                                     ))}
275:                                 </tbody>
276:                             </table>
277:                         </div>
278:                     </div>
279:                 </div>
280:             </div>
281:         </div>
282:     );
283: }
```

## File: frontend/src/components/modals/EquipmentSelectModal.tsx/EquipmentSelectModal.tsx
```typescript
 1: import { useState, useEffect } from 'react';
 2: import { Search, Check, Truck } from 'lucide-react';
 3: import { Modal } from '../ui/Modal';
 4: 
 5: interface EquipmentSelectModalProps {
 6:     isOpen: boolean;
 7:     onClose: () => void;
 8:     onSelect: (val: string) => void;
 9: }
10: 
11: export function EquipmentSelectModal({ isOpen, onClose, onSelect }: EquipmentSelectModalProps) {
12:     const [list, setList] = useState<any[]>([]);
13:     const [searchTerm, setSearchTerm] = useState('');
14:     const [selectedId, setSelectedId] = useState<number | null>(null);
15: 
16:     useEffect(() => {
17:         if (isOpen) {
18:             fetch('http://127.0.0.1:8000/equipment/')
19:                 .then(res => res.json())
20:                 .then(data => setList(data))
21:                 .catch(err => console.error("Eroare la incarcare echipament:", err));
22:         }
23:     }, [isOpen]);
24: 
25:     const filteredList = list.filter(item =>
26:         item.name.toLowerCase().includes(searchTerm.toLowerCase())
27:     );
28: 
29:     const handleConfirm = () => {
30:         const item = list.find(i => i.id === selectedId);
31:         if (item) {
32:             onSelect(item.name);
33:             onClose();
34:         }
35:     }
36: 
37:     return (
38:         <Modal isOpen={isOpen} onClose={onClose} title="Select Equipment" size="sm">
39:             <div className="flex flex-col h-[400px]">
40:                 <div className="p-3 border-b border-gray-200 bg-gray-50">
41:                     <div className="relative">
42:                         <input
43:                             type="text"
44:                             placeholder="Search equipment..."
45:                             className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded text-sm focus:ring-1 focus:ring-blue-500 outline-none"
46:                             value={searchTerm}
47:                             onChange={(e) => setSearchTerm(e.target.value)}
48:                         />
49:                         <Search size={16} className="absolute left-3 top-2.5 text-gray-400" />
50:                     </div>
51:                 </div>
52:                 <div className="flex-1 overflow-y-auto">
53:                     {filteredList.map((item) => (
54:                         <div
55:                             key={item.id}
56:                             onClick={() => setSelectedId(item.id)}
57:                             className={`flex items-center gap-3 p-3 cursor-pointer border-b border-gray-100 ${selectedId === item.id ? 'bg-blue-50' : 'hover:bg-gray-50'}`}
58:                         >
59:                             <Truck size={16} className="text-gray-500" />
60:                             <div className="text-sm font-bold text-[#172b4d]">{item.name}</div>
61:                             {selectedId === item.id && <Check size={16} className="ml-auto text-blue-600" />}
62:                         </div>
63:                     ))}
64:                 </div>
65:                 <div className="p-3 border-t border-gray-200 bg-gray-50 flex justify-end gap-2 shrink-0">
66:                     <button onClick={onClose} className="px-3 py-1.5 border border-gray-300 rounded text-xs font-bold">Cancel</button>
67:                     <button onClick={handleConfirm} disabled={!selectedId} className="px-3 py-1.5 bg-[#0052cc] text-white rounded text-xs font-bold disabled:opacity-50">Select</button>
68:                 </div>
69:             </div>
70:         </Modal>
71:     );
72: }
```

## File: frontend/src/components/modals/FreightSelectModal.tsx/FreightSelectModal.tsx
```typescript
 1: import { useState, useEffect } from 'react';
 2: import { Search, Check, Truck } from 'lucide-react';
 3: import { Modal } from '../ui/Modal';
 4: 
 5: interface FreightSelectModalProps {
 6:     isOpen: boolean;
 7:     onClose: () => void;
 8:     onSelect: (val: string) => void;
 9: }
10: 
11: export function FreightSelectModal({ isOpen, onClose, onSelect }: FreightSelectModalProps) {
12:     const [list, setList] = useState<any[]>([]);
13:     const [searchTerm, setSearchTerm] = useState('');
14:     const [selectedId, setSelectedId] = useState<number | null>(null);
15: 
16:     useEffect(() => {
17:         if (isOpen) {
18:             fetch('http://127.0.0.1:8000/Freight/')
19:                 .then(res => res.json())
20:                 .then(data => setList(data))
21:                 .catch(err => console.error("Error:", err));
22:         }
23:     }, [isOpen]);
24: 
25:     const filteredList = list.filter(item =>
26:         item.name.toLowerCase().includes(searchTerm.toLowerCase())
27:     );
28: 
29:     const handleConfirm = () => {
30:         const item = list.find(i => i.id === selectedId);
31:         if (item) {
32:             onSelect(item.name);
33:             onClose();
34:         }
35:     }
36: 
37:     return (
38:         <Modal isOpen={isOpen} onClose={onClose} title="Select Freight" size="sm">
39:             <div className="flex flex-col h-[400px]">
40:                 <div className="p-3 border-b border-gray-200 bg-gray-50">
41:                     <div className="relative">
42:                         <input
43:                             type="text"
44:                             placeholder="Search Freight..."
45:                             className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded text-sm focus:ring-1 focus:ring-blue-500 outline-none"
46:                             value={searchTerm}
47:                             onChange={(e) => setSearchTerm(e.target.value)}
48:                         />
49:                         <Search size={16} className="absolute left-3 top-2.5 text-gray-400" />
50:                     </div>
51:                 </div>
52:                 <div className="flex-1 overflow-y-auto">
53:                     {filteredList.map((item) => (
54:                         <div
55:                             key={item.id}
56:                             onClick={() => setSelectedId(item.id)}
57:                             className={`flex items-center gap-3 p-3 cursor-pointer border-b border-gray-100 ${selectedId === item.id ? 'bg-blue-50' : 'hover:bg-gray-50'}`}
58:                         >
59:                             <Truck size={16} className="text-gray-500" />
60:                             <div className="text-sm font-bold text-[#172b4d]">{item.name}</div>
61:                             {selectedId === item.id && <Check size={16} className="ml-auto text-blue-600" />}
62:                         </div>
63:                     ))}
64:                 </div>
65:                 <div className="p-3 border-t border-gray-200 bg-gray-50 flex justify-end gap-2 shrink-0">
66:                     <button onClick={onClose} className="px-3 py-1.5 border border-gray-300 rounded text-xs font-bold">Cancel</button>
67:                     <button onClick={handleConfirm} disabled={!selectedId} className="px-3 py-1.5 bg-[#0052cc] text-white rounded text-xs font-bold disabled:opacity-50">Select</button>
68:                 </div>
69:             </div>
70:         </Modal>
71:     );
72: }
```
