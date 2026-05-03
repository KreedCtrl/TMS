from sqlalchemy.orm import Session
from database import SessionLocal, engine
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

assets_data = [
    {"truck": "9999", "trailer": "9003", "driver1": "Brian Wright", "driver2": ""},
    {"truck": "10", "trailer": "953288", "driver1": "Desley Licorish", "driver2": ""},
    {"truck": "20400", "trailer": "2003", "driver1": "Jean Ralph", "driver2": ""},
    {"truck": "3637", "trailer": "237010", "driver1": "Johnny Almira", "driver2": "Alphonso Fuller"},
]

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

def seed_data():
    db.query(models.DbDispatcher).delete()
    db.query(models.DbLocation).delete()
    db.query(models.DbCustomer).delete()
    db.query(models.DbAsset).delete()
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

    print("Seeding Assets...")
    for a in assets_data:
        db.add(models.DbAsset(**a))

    print("Seeding Freight Types...")
    for f in freight_types:
        db.add(models.DbFreightType(**f))

    print("Seeding Equipment Types...")
    for e in equipment_types:
        db.add(models.DbEquipmentType(**e))

    db.commit()
    print("Database seeded successfully!")
    db.close()


if __name__ == "__main__":
    seed_data()