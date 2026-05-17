from sqlalchemy.orm import Session
from database import SessionLocal, engine
from datetime import datetime
import models

models.Base.metadata.create_all(bind=engine)

db = SessionLocal()


dispatchers_data = [
    {"name": "Catalin R"},
    {"name": "Andrei U"},
    {"name": "Vadim P"}
]

locations_data = [
    {"name": "KIK RYDER WAREHOUSE", "address": "3451 S CHICAGO ST", "city": "ELWOOD", "state": "IL", "zip_code": "60436"},
    {"name": "COSTCO WHOLESALE DC 1052", "address": "5236 INTERCOASTAL DR", "city": "MONROVIA", "state": "MD", "zip_code": "21770"},
    {"name": "NESTLE WATERS", "address": "8501 NW 80TH STREET", "city": "Medley", "state": "FL", "zip_code": "33166"},
    {"name": "CENVEO WILLIAMSBURG", "address": "871 JUNIATA RIVER RD", "city": "WILLIAMSBURG", "state": "PA", "zip_code": "16693"},
    {"name": "FREEDOM GRAPHICS", "address": "780 MC CLURE ROAD", "city": "AURORA", "state": "IL", "zip_code": "60504"},
    {"name": "Standard Bag Manufacturing Co.", "address": "1800 SW Merlo Dr", "city": "Beaverton", "state": "OR", "zip_code": "97003"},
    {"name": "Miller Milling Oakland", "address": "2201 E 7th Street", "city": "Oakland", "state": "CA", "zip_code": "94606"},
    {"name": "795 Jaggers Lane", "address": "795 Jaggers Lane", "city": "Rayville", "state": "LA", "zip_code": "71269"},
]

customers_data = [
    {"name": "TransportationOne", "mc_number": "1208382"},
    {"name": "Redwood", "mc_number": "3858876"},
    {"name": "Daybreak Fast Freight, INC", "mc_number": "195263"},
    {"name": "Tallgrass Freight, Co.", "mc_number": "539135"},
    {"name": "Infinity Logistics Group, LLC", "mc_number": "1023420"},
]

trucks_data = [{"unit_number": "TRK-101", "make_model": "Volvo VNL", "status": "ACTIVE"}]
drivers_data = [{"name": "John Doe", "phone": "555-1234", "status": "ACTIVE"}]
trailers_data = [{"unit_number": "TRL-500", "type": "Van", "status": "ACTIVE"}]

freight_types = [
    {"name": "Freight All Kinds"},
    {"name": "Refrigerated Goods"},
    {"name": "Produce"},
    {"name": "Mail"},
    {"name": "Hazmat"}
]

equipment_types = [
    {"name": "Van"},
    {"name": "Reefer"},
    {"name": "Flatbed"},
    {"name": "Step Deck"},
    {"name": "Power Only"},
    {"name": "Box Truck"}
]

dummy_orders = [
    {
        "order_number": "000001",
        "ref_number": "TEST-REF-001",
        "customer": "TransportationOne",
        "dispatcher": "Catalin R",
        "added_by": "ADMIN",
        "added_at": "2026-05-12T13:50:00",
        "status": "AVAILABLE",
        "freight_type": "Freight All Kinds",
        "weight": 42000,
        "pallets": 24,
        "cases": 0,
        "is_hazmat": False,
        "equipment_required": "Van",
        "rate_method": "Flat Rate",
        "rate": 2100.0,
        "bill_to": "TransportationOne",
        "is_hold": False,
        "hold_reason": "",
        "stops": [
            {
                "sequence": 1, "stop_type": "PU", "location_name": "KIK RYDER WAREHOUSE",
                "address1": "3451 S CHICAGO ST", "address2": "", "city": "ELWOOD", "state": "IL", "zip_code": "60436",
                "date_from": "2026-05-03", "time_from": "08:00", "date_till": "2026-05-03", "time_till": "12:00",
                "contact_name": "Warehouse Desk", "phone": "111-222-3333", "email": "dock1@example.com", "is_strict": False, "notes": "Test load 1 pickup"
            },
            {
                "sequence": 2, "stop_type": "DEL", "location_name": "COSTCO WHOLESALE DC 1052",
                "address1": "5236 INTERCOASTAL DR", "address2": "", "city": "MONROVIA", "state": "MD", "zip_code": "21770",
                "date_from": "2026-05-05", "time_from": "09:00", "date_till": "2026-05-05", "time_till": "15:00",
                "contact_name": "Receiving", "phone": "222-333-4444", "email": "recv@example.com", "is_strict": True, "notes": "Test load 1 delivery"
            },
        ],
    },
    {
        "order_number": "000002",
        "ref_number": "TEST-REF-002",
        "customer": "Redwood",
        "dispatcher": "Andrei U",
        "added_by": "ADMIN",
        "added_at": "2026-05-01T10:00:00",
        "status": "IN PROGRESS",
        "freight_type": "Refrigerated Goods",
        "weight": 38000,
        "pallets": 20,
        "cases": 1500,
        "is_hazmat": False,
        "equipment_required": "Reefer",
        "rate_method": "Flat Rate",
        "rate": 2750.0,
        "bill_to": "Redwood",
        "is_hold": False,
        "hold_reason": "",
        "stops": [
            {
                "sequence": 1, "stop_type": "PU", "location_name": "NESTLE WATERS",
                "address1": "8501 NW 80TH STREET", "address2": "", "city": "Medley", "state": "FL", "zip_code": "33166",
                "date_from": "2026-05-04", "time_from": "07:30", "date_till": "2026-05-04", "time_till": "10:30",
                "contact_name": "Dispatch Dock", "phone": "333-444-5555", "email": "dock2@example.com", "is_strict": True, "notes": "Keep reefer at 34F"
            },
            {
                "sequence": 2, "stop_type": "DEL", "location_name": "CENVEO WILLIAMSBURG",
                "address1": "871 JUNIATA RIVER RD", "address2": "", "city": "WILLIAMSBURG", "state": "PA", "zip_code": "16693",
                "date_from": "2026-05-06", "time_from": "06:00", "date_till": "2026-05-06", "time_till": "14:00",
                "contact_name": "Front Office", "phone": "444-555-6666", "email": "recv2@example.com", "is_strict": False, "notes": "Unload by appointment"
            },
        ],
    },
    {
        "order_number": "000003",
        "ref_number": "TEST-REF-003",
        "customer": "Infinity Logistics Group, LLC",
        "dispatcher": "Vadim P",
        "added_by": "ADMIN",
        "added_at": "2026-05-02T11:05:01",
        "status": "VOID",
        "freight_type": "Hazmat",
        "weight": 12000,
        "pallets": 8,
        "cases": 120,
        "is_hazmat": True,
        "equipment_required": "Box Truck",
        "rate_method": "Flat Rate",
        "rate": 1600.0,
        "bill_to": "Infinity Logistics Group, LLC",
        "is_hold": True,
        "hold_reason": "Documentation pending",
        "stops": [
            {
                "sequence": 1, "stop_type": "PU", "location_name": "FREEDOM GRAPHICS",
                "address1": "780 MC CLURE ROAD", "address2": "", "city": "AURORA", "state": "IL", "zip_code": "60504",
                "date_from": "2026-05-02", "time_from": "08:30", "date_till": "2026-05-02", "time_till": "11:00",
                "contact_name": "Shipping Clerk", "phone": "555-666-7777", "email": "ship@example.com", "is_strict": False, "notes": "Hazmat docs required"
            },
            {
                "sequence": 2, "stop_type": "DEL", "location_name": "Standard Bag Manufacturing Co.",
                "address1": "1800 SW Merlo Dr", "address2": "", "city": "Beaverton", "state": "OR", "zip_code": "97003",
                "date_from": "2026-05-07", "time_from": "10:00", "date_till": "2026-05-07", "time_till": "13:00",
                "contact_name": "Receiving Team", "phone": "666-777-8888", "email": "recv3@example.com", "is_strict": False, "notes": "VOID test order"
            },
        ],
    },
]

def seed_data():
    db.query(models.Stop).delete()
    db.query(models.OrderLog).delete()
    db.query(models.ExtraCharge).delete()
    db.query(models.Order).delete()
    db.query(models.DbDispatcher).delete()
    db.query(models.DbLocation).delete()
    db.query(models.DbCustomer).delete()
    db.query(models.DbTruck).delete()
    db.query(models.DbDriver).delete()
    db.query(models.DbTrailer).delete()
    db.query(models.DbFreightType).delete()
    db.query(models.DbEquipmentType).delete()
    db.commit()

    print("Seeding Dispatchers...")
    for d in dispatchers_data:
        db.add(models.DbDispatcher(**d))
    
    print("Seeding Locations...")
    for l in locations_data:
        db.add(models.DbLocation(**l))

    print("Seeding Customers...")
    for c in customers_data:
        db.add(models.DbCustomer(**c))

    print("Seeding Trucks, Drivers, Trailers...")
    for t in trucks_data:
        db.add(models.DbTruck(**t))
    for d in drivers_data:
        db.add(models.DbDriver(**d))
    for tr in trailers_data:
        db.add(models.DbTrailer(**tr))

    print("Seeding Freight Types...")
    for f in freight_types:
        db.add(models.DbFreightType(**f))

    print("Seeding Equipment Types...")
    for e in equipment_types:
        db.add(models.DbEquipmentType(**e))

    db.flush()

    print("Seeding Dummy Orders...")
    for payload in dummy_orders:
        db_order = models.Order(
            order_number=payload["order_number"],
            ref_number=payload["ref_number"],
            customer=payload["customer"],
            dispatcher=payload["dispatcher"],
            added_by=payload.get("added_by", "ADMIN"),
            added_at=datetime.fromisoformat(payload["added_at"]) if "added_at" in payload else datetime.utcnow(),
            status=payload["status"],
            freight_type=payload["freight_type"],
            weight=payload["weight"],
            pallets=payload["pallets"],
            cases=payload["cases"],
            is_hazmat=payload["is_hazmat"],
            equipment_required=payload["equipment_required"],
            rate_method=payload["rate_method"],
            rate=payload["rate"],
            bill_to=payload["bill_to"],
            is_hold=payload["is_hold"],
            hold_reason=payload["hold_reason"],
        )
        db.add(db_order)
        db.flush()

        for stop in payload["stops"]:
            db.add(models.Stop(order_id=db_order.id, **stop))

    db.commit()
    print("Database seeded successfully!")
    db.close()


if __name__ == "__main__":
    seed_data()