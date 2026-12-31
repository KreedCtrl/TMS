"""
100% European Road Freight Seed Data for TMS.
Run: python seed.py  (from backend/)
"""

from __future__ import annotations

import json
import random
from datetime import datetime, timedelta, timezone

from sqlalchemy import text

from app import models
from app.core.database import SessionLocal, engine
from app.core.migrations import run_schema_upgrades
from app.services.postal_service import approx_road_km

models.Base.metadata.create_all(bind=engine)
run_schema_upgrades()

random.seed(42)


DISPATCHERS = [
    {"name": "Ion Popescu", "office": "București HQ", "manager": "Maria Ionescu", "status": "ACTIVE"},
    {"name": "Andrei Radu", "office": "Cluj-Napoca Hub", "manager": "Ion Popescu", "status": "ACTIVE"},
    {"name": "Elena Munteanu", "office": "Timișoara West", "manager": "Ion Popescu", "status": "ACTIVE"},
    {"name": "Lukas Weber", "office": "München Desk", "manager": "Andrei Radu", "status": "ACTIVE"},
    {"name": "Mihai Stan", "office": "Sibiu", "manager": "Andrei Radu", "status": "INACTIVE"},
    {"name": "Cristina Matei", "office": "Oradea", "manager": "Elena Munteanu", "status": "INACTIVE"},
]

DRIVER_NAMES = [
    "Ion Vasilescu", "Gheorghe Marin", "Alexandru Dumitru", "Stefan Ilie", "Florin Neagu",
    "Marius Toma", "Cristian Lazar", "Bogdan Tudor", "Victor Ene", "Adrian Stoica",
    "Radu Georgescu", "Vasile Moldovan", "Daniela Lazar", "Catalin Preda", "Sorin Dobre",
    "Cosmin Nistor", "Nicu Barbu", "Lucian Albu", "Gabriel Voicu", "Robert Pavel",
]

TRUCK_MAKES = [
    "Volvo FH 500", "Scania R450", "Mercedes-Benz Actros MP5", "DAF XF 480",
    "MAN TGX 18.510", "Iveco S-Way 490", "Renault Trucks T480", "Volvo FH 460",
]

TRAILER_TYPES = ["Tautliner", "Reefer", "Mega", "Flatbed", "Box", "Tautliner", "Reefer", "Tautliner"]

EQUIPMENT_TYPES = [
    {"name": "Tautliner", "status": "ACTIVE"},
    {"name": "Reefer", "status": "ACTIVE"},
    {"name": "Mega", "status": "ACTIVE"},
    {"name": "Flatbed", "status": "ACTIVE"},
    {"name": "Box", "status": "ACTIVE"},
]

FREIGHT_TYPES = [
    {"name": "General Cargo", "status": "ACTIVE"},
    {"name": "Automotive Parts", "status": "ACTIVE"},
    {"name": "Refrigerated / Fresh", "status": "ACTIVE"},
    {"name": "Frozen Food", "status": "ACTIVE"},
    {"name": "ADR / Hazardous", "status": "ACTIVE"},
    {"name": "Industrial Machinery", "status": "ACTIVE"},
    {"name": "FMCG / Retail", "status": "ACTIVE"},
]

CUSTOMERS = [
    {"name": "Dachser Romania SRL", "vat_number": "RO25381014", "reg_number": "J23/1120/2009", "payment_terms": 30, "rating": "A", "country": "RO", "city": "Chiajna", "zip_code": "077190", "address": "Str. Industriilor 22"},
    {"name": "DB Schenker Logistics", "vat_number": "RO1822901", "reg_number": "J40/4551/1998", "payment_terms": 45, "rating": "A", "country": "RO", "city": "București", "zip_code": "010011", "address": "Șos. București-Ploiești 172"},
    {"name": "Kuehne + Nagel Eurohub", "vat_number": "DE811163829", "reg_number": "HRB-44210", "payment_terms": 30, "rating": "A", "country": "DE", "city": "München", "zip_code": "80331", "address": "Logistikstraße 14"},
    {"name": "Kaufland Supply Chain", "vat_number": "RO15991149", "reg_number": "J40/17052/2003", "payment_terms": 30, "rating": "A", "country": "RO", "city": "Turda", "zip_code": "401100", "address": "Calea Clujului 88"},
    {"name": "DSV Road GmbH", "vat_number": "DE119425881", "reg_number": "HRB-19044", "payment_terms": 45, "rating": "B", "country": "DE", "city": "Stuttgart", "zip_code": "70629", "address": "Frachthof 5"},
    {"name": "Continental Automotive", "vat_number": "RO1801926", "reg_number": "J35/221/2000", "payment_terms": 60, "rating": "A", "country": "RO", "city": "Timișoara", "zip_code": "300233", "address": "Calea Martirilor 1"},
    {"name": "Alpega Freight Forwarders", "vat_number": "AT-U64920112", "reg_number": "FN-310992", "payment_terms": 30, "rating": "B", "country": "AT", "city": "Wien", "zip_code": "1110", "address": "Hafenstraße 40"},
    {"name": "Balkan Express Spedition", "vat_number": "RO33109821", "reg_number": "J12/889/2014", "payment_terms": 15, "rating": "C", "country": "RO", "city": "Cluj-Napoca", "zip_code": "400657", "address": "Bd. Muncii 18", "status": "INACTIVE"},
]

LOCATIONS = [
    {"name": "CTPark Bucharest West", "address": "Autostrada A1 km 23", "city": "Chiajna / București", "zip_code": "077190", "country": "RO", "latitude": 44.4396, "longitude": 25.9862, "usage_count": 64},
    {"name": "WDP Industrial Park Cluj", "address": "Str. Libertății 240", "city": "Apahida (Cluj)", "zip_code": "407035", "country": "RO", "latitude": 46.8041, "longitude": 23.7430, "usage_count": 48},
    {"name": "Timișoara Logistics Hub", "address": "Calea Șagului 201", "city": "Timișoara", "zip_code": "300233", "country": "RO", "latitude": 45.7489, "longitude": 21.2087, "usage_count": 51},
    {"name": "München GVZ Terminal", "address": "Am Güterbahnhof 8", "city": "München", "zip_code": "80331", "country": "DE", "latitude": 48.1351, "longitude": 11.5820, "usage_count": 42},
    {"name": "Budapest BILK Intermodal", "address": "Európa u. 6", "city": "Budapest BILK", "zip_code": "1239", "country": "HU", "latitude": 47.3879, "longitude": 19.1185, "usage_count": 39},
    {"name": "Wien Freudenau Hafen", "address": "Seitenhafenstraße 15", "city": "Wien", "zip_code": "1110", "country": "AT", "latitude": 48.1731, "longitude": 16.4496, "usage_count": 35},
    {"name": "Frankfurt CargoCity Süd", "address": "Gebäude 537", "city": "Frankfurt am Main", "zip_code": "60549", "country": "DE", "latitude": 50.0507, "longitude": 8.5707, "usage_count": 31},
    {"name": "Stuttgart Automotive DC", "address": "Mercedesstraße 120", "city": "Stuttgart", "zip_code": "70629", "country": "DE", "latitude": 48.6908, "longitude": 9.1930, "usage_count": 29},
    {"name": "Duisburg Logport I", "address": "Mercatorinsel 12", "city": "Duisburg", "zip_code": "47119", "country": "DE", "latitude": 51.4566, "longitude": 6.7336, "usage_count": 24},
    {"name": "Hamburg Altenwerder Port", "address": "Wilstorfer Str. 71", "city": "Hamburg", "zip_code": "21079", "country": "DE", "latitude": 53.4612, "longitude": 9.9854, "usage_count": 22},
    {"name": "Verona Quadrante Europa", "address": "Via Sommacampagna 61", "city": "Verona Interporto", "zip_code": "37137", "country": "IT", "latitude": 45.4241, "longitude": 10.9465, "usage_count": 27},
    {"name": "Milano Sud Cold Chain", "address": "Via Mecenate 90", "city": "Milano", "zip_code": "20138", "country": "IT", "latitude": 45.4426, "longitude": 9.2403, "usage_count": 19},
    {"name": "Sibiu Zona Industrială Vest", "address": "Str. Turda 14", "city": "Sibiu", "zip_code": "550172", "country": "RO", "latitude": 45.7983, "longitude": 24.1256, "usage_count": 33},
    {"name": "Oradea Eurobusiness Park", "address": "Șos. Borșului 45", "city": "Oradea", "zip_code": "410605", "country": "RO", "latitude": 47.0722, "longitude": 21.9217, "usage_count": 26},
    {"name": "Brașov ICCO Logistics", "address": "Str. Cristianului 11", "city": "Brașov", "zip_code": "500460", "country": "RO", "latitude": 45.6579, "longitude": 25.6012, "usage_count": 21},
    {"name": "Rotterdam Maasvlakte Hub", "address": "Distriparkweg 19", "city": "Rotterdam Port", "zip_code": "3089", "country": "NL", "latitude": 51.8850, "longitude": 4.4210, "usage_count": 16},
    {"name": "Antwerpen Noordkaai DC", "address": "Noorderlaan 139", "city": "Antwerpen Port", "zip_code": "2030", "country": "BE", "latitude": 51.2663, "longitude": 4.3982, "usage_count": 14},
    {"name": "Wrocław Bielany Hub", "address": "ul. Magazynowa 4", "city": "Bielany Wrocławskie", "zip_code": "55-040", "country": "PL", "latitude": 51.0440, "longitude": 16.9660, "usage_count": 18},
    {"name": "Praha Airport Logistics", "address": "Průmyslová 10", "city": "Horoměřice / Praha", "zip_code": "25262", "country": "CZ", "latitude": 50.1328, "longitude": 14.3375, "usage_count": 15},
    {"name": "Lyon Saint-Priest Platform", "address": "Rue Champ Dolin 8", "city": "Saint-Priest / Lyon", "zip_code": "69800", "country": "FR", "latitude": 45.6969, "longitude": 4.9439, "usage_count": 11},
    {"name": "Constanța South Agigea", "address": "Incinta Port Dana 120", "city": "Constanța Port", "zip_code": "900702", "country": "RO", "latitude": 44.1598, "longitude": 28.6348, "usage_count": 17},
    {"name": "Arad West Cross-Dock", "address": "Calea Aurel Vlaicu 280", "city": "Arad", "zip_code": "310059", "country": "RO", "latitude": 46.1866, "longitude": 21.3123, "usage_count": 3, "status": "INACTIVE"},
]

REF_TYPES = ["CMR #", "Pickup #", "Delivery #", "Customs MRN", "Customer PO"]
COMMENT_TYPES = ["Internal", "Driver Note", "Billing", "Customer"]
COUNTIES_RO = ["B", "CJ", "TM", "SB", "BV", "BH", "IF", "AG"]


def fmt_date(d: datetime) -> str:
    return d.strftime("%d/%m/%y")


def fmt_time(h: int, m: int) -> str:
    return f"{h:02d}:{m:02d}"


def fmt_actual(d: datetime) -> str:
    return f"{fmt_date(d)} {d.strftime('%H:%M')}"


def random_digits_unit(existing: set[str], length: int = 3) -> str:
    while True:
        val = "".join(str(random.randint(1, 9)) if idx == 0 else str(random.randint(0, 9)) for idx in range(length))
        if val not in existing:
            existing.add(val)
            return val


def random_vin() -> str:
    chars = "ABCDEFGHJKLMNPRSTUVWXYZ0123456789"
    return "".join(random.choice(chars) for _ in range(17))


def random_ro_plate() -> str:
    county = random.choice(COUNTIES_RO)
    num = random.randint(10, 99) if county != "B" else random.randint(100, 999)
    letters = "".join(random.choice("ABCDEFGHJKLMNPRSTUVWXYZ") for _ in range(3))
    return f"{county}-{num}-{letters}"


def build_extra_charges_payload() -> str:
    additions = [
        {"id": random.randint(1000, 9999), "type": ctype, "description": desc, "amount": amt}
        for ctype, desc, amt in random.sample(
            [
                ("Waiting Time / Demurrage", "3h extra waiting at loading ramp", random.choice([90, 120, 150])),
                ("Extra Stop", "Additional unloading drop", random.choice([75, 100])),
                ("Road Toll / Maut", "DE/AT highway toll surcharge", random.choice([85, 140, 190])),
                ("Pallet Exchange", "EUR pallet exchange handling", random.choice([45, 60])),
            ],
            k=random.randint(1, 2),
        )
    ]
    deductions = []
    if random.random() < 0.45:
        deductions.append(
            {
                "id": random.randint(1000, 9999),
                "type": "Fuel / Toll Advance",
                "description": random.choice(["DKV Toll Card", "Parking Secure Area", "Ferry / Tunnel Ticket"]),
                "amount": random.choice([35, 60, 110]),
            }
        )
    return json.dumps(
        {
            "additions": additions,
            "deductions": deductions or [{"id": 9999, "type": "Other", "description": "", "amount": 0}],
        }
    )


def stop_extra_json() -> str | None:
    if random.random() > 0.5:
        return None
    refs = [
        {
            "id": random.randint(1, 99999),
            "type": random.choice(REF_TYPES),
            "value": f"EU-{random.randint(10000, 99999)}",
            "units": f"{random.randint(4, 33)} PAL",
        }
    ]
    comments = [
        {
            "id": random.randint(1, 99999),
            "type": random.choice(COMMENT_TYPES),
            "text": random.choice(
                [
                    "Safety vest & steel-toe boots mandatory",
                    "Report at Gate 2 with CMR & ID",
                    "Side-curtain unloading (left side)",
                    "EUR pallet exchange required at ramp",
                ]
            ),
        }
    ]
    return json.dumps({"refs": refs, "comments": comments, "splitPairId": None})


def apply_stop_actuals(stops: list[dict], status: str) -> None:
    base = datetime.now() - timedelta(days=random.randint(1, 9))

    if status in ("AVAILABLE", "PREASSIGNED"):
        for s in stops:
            s["actual_in"] = None
            s["actual_out"] = None
        return

    if status == "DELIVERED":
        cursor = base
        for s in stops:
            dwell = timedelta(hours=random.randint(1, 3))
            arr = cursor + timedelta(hours=random.randint(3, 8))
            dep = arr + dwell
            s["actual_in"] = fmt_actual(arr)
            s["actual_out"] = fmt_actual(dep)
            cursor = dep + timedelta(hours=random.randint(5, 14))
        return

    if status == "IN PROGRESS":
        current_idx = random.randint(0, len(stops) - 1)
        cursor = base
        for i, s in enumerate(stops):
            if i < current_idx:
                dwell = timedelta(hours=random.randint(1, 3))
                arr = cursor + timedelta(hours=random.randint(3, 7))
                dep = arr + dwell
                s["actual_in"] = fmt_actual(arr)
                s["actual_out"] = fmt_actual(dep)
                cursor = dep + timedelta(hours=random.randint(4, 12))
            elif i == current_idx:
                arr = cursor + timedelta(hours=random.randint(1, 4))
                s["actual_in"] = fmt_actual(arr)
                s["actual_out"] = None
            else:
                s["actual_in"] = None
                s["actual_out"] = None


def build_stops(active_locs: list[models.DbLocation], num_stops: int, pu_day_offset: int) -> list[dict]:
    locs = random.sample(active_locs, num_stops)
    types = ["PU"] + ([random.choice(["PU", "DEL"]) for _ in range(num_stops - 2)] if num_stops > 2 else []) + ["DEL"]

    stops = []
    day = datetime.now() + timedelta(days=pu_day_offset)
    prev_loc: models.DbLocation | None = None

    for seq, (loc, stype) in enumerate(zip(locs, types), start=1):
        from_h = random.randint(7, 13)
        till_h = min(from_h + random.randint(2, 5), 22)
        km = (
            approx_road_km(prev_loc.latitude, prev_loc.longitude, loc.latitude, loc.longitude)
            if prev_loc
            else 0.0
        )
        stop = {
            "sequence": seq,
            "stop_type": stype,
            "location_name": loc.name,
            "address1": loc.address,
            "address2": random.choice(["", "", f"Ramp {random.randint(1, 18)}", "Hall C"]),
            "country": loc.country,
            "zip_code": loc.zip_code,
            "city": loc.city,
            "state": "",
            "latitude": loc.latitude,
            "longitude": loc.longitude,
            "distance_km": km,
            "distance_miles": km,
            "date_from": fmt_date(day),
            "time_from": fmt_time(from_h, random.choice([0, 30])),
            "date_till": fmt_date(day),
            "time_till": fmt_time(till_h, random.choice([0, 30])),
            "contact_name": random.choice(["Dispo Rampă", "Warehouse Office", "Gate Control", ""]),
            "phone": f"+40-7{random.randint(20, 79)}-{random.randint(100, 999)}-{random.randint(100, 999)}",
            "email": f"logistics{random.randint(1, 50)}@eu-hub.example",
            "is_strict": random.choice([True, False, False]),
            "notes": random.choice(["", "", "CMR stamp mandatory", "Fixed time-slot"]),
            "extra_json": stop_extra_json(),
            "actual_in": None,
            "actual_out": None,
        }
        stops.append(stop)
        prev_loc = loc
        day += timedelta(days=random.randint(1, 2))
    return stops


def clear_all(db) -> None:
    for legacy_table in ("extra_charges", "assets"):
        db.execute(text(f"DROP TABLE IF EXISTS {legacy_table}"))
    db.query(models.Stop).delete()
    db.query(models.OrderLog).delete()
    db.query(models.Order).delete()
    db.query(models.DbPowerUnit).delete()
    db.query(models.DbTruck).delete()
    db.query(models.DbDriver).delete()
    db.query(models.DbTrailer).delete()
    db.query(models.DbDispatcher).delete()
    db.query(models.DbLocation).delete()
    db.query(models.DbCustomer).delete()
    db.query(models.DbFreightType).delete()
    db.query(models.DbEquipmentType).delete()
    db.commit()


def seed_data() -> None:
    db = SessionLocal()
    try:
        clear_all(db)

        print("Seeding European dispatchers...")
        dispatchers = [models.DbDispatcher(**d) for d in DISPATCHERS]
        db.add_all(dispatchers)
        db.flush()

        print("Seeding European drivers...")
        drivers: list[models.DbDriver] = []
        inactive_driver_idxs = {17, 18, 19}
        for i, name in enumerate(DRIVER_NAMES):
            row = models.DbDriver(
                name=name,
                phone=f"+40-7{random.randint(21, 69)}-{random.randint(100, 999)}-{random.randint(100, 999)}",
                license_number=f"CE-RO-{random.randint(100000, 999999)}",
                status="INACTIVE" if i in inactive_driver_idxs else "ACTIVE",
            )
            db.add(row)
            drivers.append(row)
        db.flush()
        active_drivers = [d for d in drivers if d.status == "ACTIVE"]

        print("Seeding European trucks & trailers...")
        truck_units: set[str] = set()
        trailer_units: set[str] = set()
        trucks: list[models.DbTruck] = []
        trailers: list[models.DbTrailer] = []

        for i in range(14):
            unit = random_digits_unit(truck_units, 3)
            trucks.append(
                models.DbTruck(
                    unit_number=unit,
                    make_model=TRUCK_MAKES[i % len(TRUCK_MAKES)],
                    vin=random_vin(),
                    plate_number=random_ro_plate(),
                    status="INACTIVE" if i in (12, 13) else "ACTIVE",
                )
            )
            db.add(trucks[-1])

        for i in range(14):
            unit = random_digits_unit(trailer_units, 4)
            trailers.append(
                models.DbTrailer(
                    unit_number=unit,
                    type=TRAILER_TYPES[i % len(TRAILER_TYPES)],
                    plate_number=random_ro_plate(),
                    status="INACTIVE" if i in (12, 13) else "ACTIVE",
                )
            )
            db.add(trailers[-1])
        db.flush()

        active_trucks = [t for t in trucks if t.status == "ACTIVE"]
        active_trailers = [t for t in trailers if t.status == "ACTIVE"]
        active_dispatchers = [d for d in dispatchers if d.status == "ACTIVE"]

        print("Seeding European hubs & customers...")
        locations: list[models.DbLocation] = []
        for loc in LOCATIONS:
            loc_data = {"status": "ACTIVE", **loc}
            row = models.DbLocation(**loc_data)
            db.add(row)
            locations.append(row)

        for c in CUSTOMERS:
            c_data = {"status": "ACTIVE", **c}
            db.add(models.DbCustomer(**c_data))
        db.flush()

        active_customers = [c.name for c in db.query(models.DbCustomer).filter(models.DbCustomer.status == "ACTIVE").all()]
        active_locations = [l for l in locations if l.status == "ACTIVE"]

        print("Seeding equipment & freight types...")
        db.add_all([models.DbEquipmentType(**e) for e in EQUIPMENT_TYPES])
        db.add_all([models.DbFreightType(**f) for f in FREIGHT_TYPES])
        db.flush()

        print("Seeding power units...")
        power_units: list[models.DbPowerUnit] = []
        drv_pool = list(active_drivers)
        trl_pool = list(active_trailers)

        for truck in active_trucks[:10]:
            d1 = drv_pool.pop(0)
            d2 = drv_pool.pop(0) if len(drv_pool) > 4 and random.random() < 0.25 else None
            trailer = trl_pool.pop(0) if trl_pool else None
            disp = random.choice(active_dispatchers)
            ref_loc = random.choice(active_locations)

            pu = models.DbPowerUnit(
                name=f"PU-{truck.unit_number}",
                truck_id=truck.id,
                driver_id=d1.id,
                driver2_id=d2.id if d2 else None,
                trailer_id=trailer.id if trailer else None,
                dispatcher_id=disp.id,
                current_lat=ref_loc.latitude,
                current_lng=ref_loc.longitude,
                status="ACTIVE",
            )
            db.add(pu)
            power_units.append(pu)
        db.flush()

        def pu_fleet_snapshot(pu: models.DbPowerUnit) -> dict:
            truck = next(t for t in trucks if t.id == pu.truck_id)
            trailer = next((t for t in trailers if t.id == pu.trailer_id), None) if pu.trailer_id else None
            d1 = next(d for d in drivers if d.id == pu.driver_id)
            d2 = next((d for d in drivers if d.id == pu.driver2_id), None) if pu.driver2_id else None
            disp = next((d for d in dispatchers if d.id == pu.dispatcher_id), None) if pu.dispatcher_id else None
            return {
                "truck": truck.unit_number,
                "trailer": trailer.unit_number if trailer else None,
                "driver1": d1.name,
                "driver2": d2.name if d2 else None,
                "dispatcher": disp.name if disp else active_dispatchers[0].name,
            }

        print("Seeding 36 European road freight orders...")
        status_pool = (
            ["AVAILABLE"] * 14
            + ["PREASSIGNED"] * 8
            + ["IN PROGRESS"] * 8
            + ["DELIVERED"] * 6
        )
        random.shuffle(status_pool)

        extra_charges_order_idxs = set(random.sample(range(len(status_pool)), k=14))
        in_progress_pus = list(power_units)
        random.shuffle(in_progress_pus)
        pu_ip_idx = 0
        pu_pre_idx = 0

        equipment_choices = [e["name"] for e in EQUIPMENT_TYPES]
        freight_names = [f["name"] for f in FREIGHT_TYPES]

        for i, status in enumerate(status_pool):
            order_num = f"{i + 1:06d}"
            freight = random.choice(freight_names)
            is_cold = freight in ("Refrigerated / Fresh", "Frozen Food")
            equipment = "Reefer" if is_cold else random.choice([e for e in equipment_choices if e != "Reefer"])
            is_hazmat = freight == "ADR / Hazardous"

            fleet = {
                "truck": None,
                "trailer": None,
                "driver1": None,
                "driver2": None,
                "dispatcher": random.choice(active_dispatchers).name,
            }
            if status == "IN PROGRESS" and in_progress_pus:
                pu = in_progress_pus[pu_ip_idx % len(in_progress_pus)]
                pu_ip_idx += 1
                fleet = pu_fleet_snapshot(pu)
            elif status in ("PREASSIGNED", "DELIVERED") and power_units:
                pu = power_units[pu_pre_idx % len(power_units)]
                pu_pre_idx += 1
                fleet = pu_fleet_snapshot(pu)

            num_stops = random.choice([2, 2, 2, 3, 3, 4])
            offset = random.randint(-8, -3) if status == "DELIVERED" else (random.randint(-2, 1) if status == "IN PROGRESS" else random.randint(0, 8))
            stops_data = build_stops(active_locations, num_stops, pu_day_offset=offset)
            apply_stop_actuals(stops_data, status)

            total_km = round(sum(s["distance_km"] for s in stops_data), 1)
            pallets = random.choice([8, 12, 16, 22, 26, 33])
            ldm = round(pallets * 0.4, 1)
            weight_kg = float(random.randint(4500, 23500))

            rate_method = random.choice(["Flat Rate", "Flat Rate", "Per km", "Per Pallet"])
            if rate_method == "Per km":
                rate = round(random.uniform(1.25, 1.85), 2)
                rate_units = max(total_km, 150.0)
                rate_qty_unit = "km"
            elif rate_method == "Per Pallet":
                rate = float(random.randint(45, 95))
                rate_units = float(pallets)
                rate_qty_unit = "EUR Pallets"
            else:
                rate = float(round(max(450.0, total_km * random.uniform(1.30, 1.65)), 0))
                rate_units = 1.0
                rate_qty_unit = "Pallets"

            is_hold = status == "AVAILABLE" and random.random() < 0.15
            hold_reason = random.choice(["Waiting for signed Transport Order", "Customer VAT / Credit check"]) if is_hold else None
            hold_by = fleet["dispatcher"] if is_hold else None

            inv_status = (
                random.choice(["PENDING", "INVOICED", "PAID"])
                if status == "DELIVERED"
                else "UNBILLABLE"
            )

            temp_min = -20.0 if freight == "Frozen Food" else (2.0 if is_cold else None)
            temp_max = -18.0 if freight == "Frozen Food" else (6.0 if is_cold else None)
            precool = -18.0 if freight == "Frozen Food" else (4.0 if is_cold else None)

            added_at = datetime.now(timezone.utc).replace(tzinfo=None) - timedelta(days=random.randint(1, 20), hours=random.randint(0, 12))
            cust_name = random.choice(active_customers)

            sample_problems = []
            if i in (2, 7):
                sample_problems.append({
                    "id": 101 + i,
                    "category": "Delay / Waiting Time",
                    "description": "2.5h waiting at loading ramp — shipper notified for demurrage",
                    "status": "OPEN",
                    "createdAt": fmt_actual(added_at + timedelta(hours=4)),
                })

            order = models.Order(
                order_number=order_num,
                ref_number=f"ORD-EU-{random.randint(10000, 99999)}",
                customer=cust_name,
                dispatcher=fleet["dispatcher"],
                added_by=fleet["dispatcher"],
                added_at=added_at,
                status=status,
                invoice_status=inv_status,
                freight_type=freight,
                weight=weight_kg,
                pallets=pallets,
                ldm=ldm,
                cases=pallets * random.randint(8, 24),
                is_hazmat=is_hazmat,
                is_high_value=random.random() < 0.12,
                equipment_required=equipment,
                temp_type="C",
                temp_min=temp_min,
                temp_max=temp_max,
                precool=precool,
                currency="EUR",
                rate_method=rate_method,
                rate=rate,
                rate_units=rate_units,
                rate_qty_unit=rate_qty_unit,
                bill_to=cust_name,
                revision=1,
                is_hold=is_hold,
                hold_by=hold_by,
                hold_reason=hold_reason,
                truck=fleet["truck"],
                trailer=fleet["trailer"],
                driver1=fleet["driver1"],
                driver2=fleet["driver2"],
                extra_charges=build_extra_charges_payload() if i in extra_charges_order_idxs else None,
                general_meta=json.dumps(
                    {
                        "generalRefs": [
                            {"id": 1, "type": "CMR #", "value": f"CMR-{random.randint(100000, 999999)}", "units": f"{pallets} PAL"}
                        ],
                        "generalNotes": [
                            {"id": 1, "type": "Internal", "text": random.choice(["Priority EU lane", "Send signed CMR/POD within 24h", ""])},
                        ],
                        "problems": sample_problems,
                    }
                ),
            )
            db.add(order)
            db.flush()

            for s in stops_data:
                db.add(models.Stop(order_id=order.id, **s))

            db.add(
                models.OrderLog(
                    order_id=order.id,
                    user=fleet["dispatcher"],
                    user_role="Dispatcher",
                    category="CREATE",
                    action="Order Created",
                    details=f"Order #{order_num} ({stops_data[0]['country']}-{stops_data[0]['city']} -> {stops_data[-1]['country']}-{stops_data[-1]['city']}, {total_km} km).",
                    timestamp=added_at,
                )
            )
            if fleet["truck"]:
                db.add(
                    models.OrderLog(
                        order_id=order.id,
                        user=fleet["dispatcher"],
                        user_role="Dispatcher",
                        category="OPS",
                        action="Power Unit Assigned",
                        details=f"Assigned Trk {fleet['truck']} / Trl {fleet['trailer'] or 'None'} ({fleet['driver1']}).",
                        timestamp=added_at + timedelta(hours=1),
                    )
                )
            if status in ("IN PROGRESS", "DELIVERED"):
                db.add(
                    models.OrderLog(
                        order_id=order.id,
                        user=fleet["dispatcher"],
                        user_role="Dispatcher",
                        category="OPS",
                        action="Order Dispatched",
                        details=f"Trip started at {stops_data[0]['city']} ({stops_data[0]['country']}).",
                        timestamp=added_at + timedelta(hours=3),
                    )
                )
            if status == "DELIVERED":
                db.add(
                    models.OrderLog(
                        order_id=order.id,
                        user="System",
                        user_role="Automation",
                        category="FINANCE",
                        action=f"Delivered & Billing {inv_status}",
                        details=f"POD/CMR milestone reached at {stops_data[-1]['city']}. Invoice: {inv_status}.",
                        timestamp=added_at + timedelta(hours=18),
                    )
                )

        db.commit()
        print("European TMS database seeded successfully!")
        print(f"  Dispatchers: {len(dispatchers)} | Drivers: {len(drivers)} | Trucks: {len(trucks)} | Trailers: {len(trailers)}")
        print(f"  Frequent Hubs: {len(locations)} | Power Units: {len(power_units)} | Orders: {len(status_pool)}")
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()


if __name__ == "__main__":
    seed_data()
