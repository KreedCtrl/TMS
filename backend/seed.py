"""
Rich TMS seed data for UI testing.
Run: python seed.py  (from backend/)
"""

from __future__ import annotations

import json
import random
from datetime import datetime, timedelta

from database import SessionLocal, engine
import models

models.Base.metadata.create_all(bind=engine)

random.seed(42)


DISPATCHERS = [
    {"name": "Ion Popescu", "office": "Bucharest HQ", "manager": "Maria Ionescu", "status": "ACTIVE"},
    {"name": "John Smith", "office": "Chicago Terminal", "manager": "Robert Miller", "status": "ACTIVE"},
    {"name": "Andrei Radu", "office": "Cluj Hub", "manager": "Ion Popescu", "status": "ACTIVE"},
    {"name": "Sarah Connor", "office": "Dallas OC", "manager": "John Smith", "status": "ACTIVE"},
    {"name": "Mihai Stan", "office": "Timisoara", "manager": "Andrei Radu", "status": "INACTIVE"},
    {"name": "Emily Carter", "office": "Atlanta", "manager": "Sarah Connor", "status": "INACTIVE"},
]

DRIVER_NAMES = [
    "John Doe", "Jane Smith", "Ion Vasilescu", "Michael Brown", "Elena Marinescu",
    "David Wilson", "Ana Popescu", "Chris Johnson", "Stefan Ilie", "Laura Davis",
    "Mark Thompson", "Raluca Georgescu", "James Miller", "Diana Ionescu", "Paul Harris",
    "Maria Dumitru", "Kevin Lee", "Andreea Moldovan", "Brian Clark", "Florin Neagu",
]

TRUCK_MAKES = [
    "Volvo VNL 860", "Freightliner Cascadia", "Kenworth T680", "Peterbilt 579",
    "International LT", "Mack Anthem", "Volvo VNR", "Freightliner Columbia",
]

TRAILER_TYPES = ["Van", "Reefer", "Flatbed", "Van", "Reefer", "Flatbed", "Van", "Reefer"]

EQUIPMENT_TYPES = [
    {"name": "V"},
    {"name": "R"},
    {"name": "F"},
    {"name": "SD"},
    {"name": "Van"},
    {"name": "Reefer"},
    {"name": "Flatbed"},
    {"name": "Step Deck"},
]

FREIGHT_TYPES = [
    {"name": "General"},
    {"name": "Produce"},
    {"name": "Hazmat"},
    {"name": "Machinery"},
    {"name": "Refrigerated Goods"},
    {"name": "Freight All Kinds"},
]

CUSTOMERS = [
    {"name": "TransportationOne", "mc_number": "1208382", "rating": "A"},
    {"name": "Redwood Logistics", "mc_number": "3858876", "rating": "A"},
    {"name": "Daybreak Fast Freight, INC", "mc_number": "195263", "rating": "B"},
    {"name": "Tallgrass Freight, Co.", "mc_number": "539135", "rating": "B"},
    {"name": "Infinity Logistics Group, LLC", "mc_number": "1023420", "rating": "A"},
    {"name": "EuroTrans SRL", "mc_number": "RO-88421", "rating": "B"},
    {"name": "Midwest Brokerage LLC", "mc_number": "4412099", "rating": "C"},
]

LOCATIONS = [
    {"name": "Chicago Intermodal Yard", "address": "2601 S Damen Ave", "city": "Chicago", "state": "IL", "zip_code": "60608"},
    {"name": "Dallas Distribution Center", "address": "4500 Singleton Blvd", "city": "Dallas", "state": "TX", "zip_code": "75212"},
    {"name": "Atlanta Freight Terminal", "address": "4000 Continental Way", "city": "Atlanta", "state": "GA", "zip_code": "30349"},
    {"name": "Los Angeles Port Warehouse", "address": "2401 E Pacific Coast Hwy", "city": "Long Beach", "state": "CA", "zip_code": "90810"},
    {"name": "Memphis Cross-Dock", "address": "3035 Lamar Ave", "city": "Memphis", "state": "TN", "zip_code": "38118"},
    {"name": "Phoenix Dry Storage", "address": "1850 S 35th Ave", "city": "Phoenix", "state": "AZ", "zip_code": "85009"},
    {"name": "Denver Mountain Hub", "address": "7400 E 40th Ave", "city": "Denver", "state": "CO", "zip_code": "80238"},
    {"name": "Seattle Cold Chain", "address": "1901 S Spokane St", "city": "Seattle", "state": "WA", "zip_code": "98134"},
    {"name": "Miami Produce Market", "address": "1200 NW 22nd St", "city": "Miami", "state": "FL", "zip_code": "33142"},
    {"name": "Bucharest Logistics Park", "address": "Str. Fabricii 12", "city": "Bucharest", "state": "RO", "zip_code": "077190"},
    {"name": "Berlin Freight Campus", "address": "Am Wriezener Bahnhof 5", "city": "Berlin", "state": "DE", "zip_code": "10243"},
    {"name": "Cluj-Napoca DC", "address": "Str. Taietura Turcului 47", "city": "Cluj-Napoca", "state": "RO", "zip_code": "400657"},
    {"name": "Timisoara Industrial", "address": "Bd. Timisoarei 100", "city": "Timisoara", "state": "RO", "zip_code": "300233"},
    {"name": "Houston Chemical Park", "address": "8611 Wallisville Rd", "city": "Houston", "state": "TX", "zip_code": "77029"},
    {"name": "Detroit Auto Parts", "address": "6500 E Nevada St", "city": "Detroit", "state": "MI", "zip_code": "48234"},
    {"name": "Kansas City Grain Elevator", "address": "1500 Genessee St", "city": "Kansas City", "state": "MO", "zip_code": "64102"},
    {"name": "Indianapolis Crossdock", "address": "7102 E 21st St", "city": "Indianapolis", "state": "IN", "zip_code": "46219"},
    {"name": "Columbus Retail DC", "address": "2350 Dividend Dr", "city": "Columbus", "state": "OH", "zip_code": "43228"},
    {"name": "Philadelphia Port", "address": "2101 S Columbus Blvd", "city": "Philadelphia", "state": "PA", "zip_code": "19148"},
    {"name": "Boston Harbor WH", "address": "88 Black Falcon Ave", "city": "Boston", "state": "MA", "zip_code": "02210"},
    {"name": "Minneapolis Cold Store", "address": "1200 5th St SE", "city": "Minneapolis", "state": "MN", "zip_code": "55414"},
    {"name": "Portland NW Hub", "address": "5300 N Marine Dr", "city": "Portland", "state": "OR", "zip_code": "97203"},
    {"name": "Las Vegas Expo Center", "address": "3150 Paradise Rd", "city": "Las Vegas", "state": "NV", "zip_code": "89109"},
    {"name": "Nashville Music City DC", "address": "400 Allied Dr", "city": "Nashville", "state": "TN", "zip_code": "37211"},
    {"name": "Charlotte Southeast Hub", "address": "4201 Stuart Andrew Blvd", "city": "Charlotte", "state": "NC", "zip_code": "28217"},
    {"name": "San Antonio Border WH", "address": "6802 S Flores St", "city": "San Antonio", "state": "TX", "zip_code": "78221"},
    {"name": "Salt Lake Logistics", "address": "4200 W 500 S", "city": "Salt Lake City", "state": "UT", "zip_code": "84104"},
    {"name": "Iasi Eastern Terminal", "address": "Str. Moara de Vânt 8", "city": "Iasi", "state": "RO", "zip_code": "700259"},
    {"name": "Hamburg Port Storage", "address": "Wilstorfer Str. 71", "city": "Hamburg", "state": "DE", "zip_code": "21079"},
    {"name": "Cincinnati Riverfront", "address": "1100 Gest St", "city": "Cincinnati", "state": "OH", "zip_code": "45203"},
]

REF_TYPES = ["Pickup #", "Delivery #", "BOL #", "Appt #", "Customer #"]
COMMENT_TYPES = ["Internal", "Driver Note", "Billing", "Customer"]


def fmt_date(d: datetime) -> str:
    return d.strftime("%d/%m/%y")


def fmt_time(h: int, m: int) -> str:
    return f"{h:02d}{m:02d}"


def fmt_actual(d: datetime) -> str:
    return f"{fmt_date(d)} {d.strftime('%H:%M')}"


def random_digits_unit(existing: set[str], length: int | None = None) -> str:
    while True:
        n = length or random.randint(3, 6)
        val = "".join(str(random.randint(0, 9)) for _ in range(n))
        if val not in existing:
            existing.add(val)
            return val


def random_vin() -> str:
    chars = "ABCDEFGHJKLMNPRSTUVWXYZ0123456789"
    return "".join(random.choice(chars) for _ in range(17))


def random_plate(state: str) -> str:
    if state in ("RO", "DE"):
        return f"{state}-{random.randint(10, 99)}-{random.choice('ABCDEFGHIJKLMN')}{random.choice('ABCDEFGHIJKLMN')}-{random.randint(100, 999)}"
    return f"{state}-{random.randint(100, 999)}{random.choice('ABC')}"


def build_extra_charges_payload() -> str:
    additions = [
        {"id": random.randint(1000, 9999), "description": desc, "amount": amt}
        for desc, amt in random.sample(
            [
                ("Lumper", random.choice([75, 150, 200])),
                ("Detention", random.choice([100, 150, 250])),
                ("Layover", random.choice([150, 300])),
                ("TONU", random.choice([200, 350])),
                ("Extra Stop", random.choice([50, 100])),
            ],
            k=random.randint(1, 3),
        )
    ]
    deductions = []
    if random.random() < 0.5:
        deductions.append(
            {
                "id": random.randint(1000, 9999),
                "description": random.choice(["Fuel Advance", "Comcheck Fee", "Scale Ticket"]),
                "amount": random.choice([25, 40, 75]),
            }
        )
    return json.dumps({"additions": additions, "deductions": deductions or [{"id": 9999, "description": "", "amount": 0}]})


def stop_extra_json() -> str | None:
    if random.random() > 0.45:
        return None
    refs = [
        {
            "id": random.randint(1, 99999),
            "type": random.choice(REF_TYPES),
            "value": f"REF-{random.randint(10000, 99999)}",
            "units": str(random.randint(1, 40)),
        }
        for _ in range(random.randint(1, 2))
    ]
    comments = [
        {
            "id": random.randint(1, 99999),
            "type": random.choice(COMMENT_TYPES),
            "text": random.choice(
                [
                    "Call 30 min before arrival",
                    "Dock 12 only",
                    "Driver must check in at guard shack",
                    "Appointment required",
                    "PPE required on site",
                ]
            ),
        }
    ]
    return json.dumps({"refs": refs, "comments": comments, "splitPairId": None})


def apply_stop_actuals(stops: list[dict], status: str) -> None:
    """Mutate stop dicts in place with actual_in / actual_out per order status."""
    base = datetime.now() - timedelta(days=random.randint(1, 14))

    if status in ("AVAILABLE", "PREASSIGNED"):
        for s in stops:
            s["actual_in"] = None
            s["actual_out"] = None
        return

    if status == "DELIVERED":
        cursor = base
        for s in stops:
            dwell = timedelta(hours=random.randint(2, 8))
            arr = cursor + timedelta(hours=random.randint(1, 6))
            dep = arr + dwell
            s["actual_in"] = fmt_actual(arr)
            s["actual_out"] = fmt_actual(dep)
            cursor = dep + timedelta(hours=random.randint(4, 12))
        return

    if status == "IN PROGRESS":
        current_idx = random.randint(0, len(stops) - 1)
        cursor = base
        for i, s in enumerate(stops):
            if i < current_idx:
                dwell = timedelta(hours=random.randint(1, 6))
                arr = cursor + timedelta(hours=random.randint(2, 8))
                dep = arr + dwell
                s["actual_in"] = fmt_actual(arr)
                s["actual_out"] = fmt_actual(dep)
                cursor = dep + timedelta(hours=random.randint(3, 10))
            elif i == current_idx:
                arr = cursor + timedelta(hours=random.randint(1, 4))
                s["actual_in"] = fmt_actual(arr)
                s["actual_out"] = None
            else:
                s["actual_in"] = None
                s["actual_out"] = None
        return


def build_stops(locations: list[models.DbLocation], num_stops: int, pu_day_offset: int) -> list[dict]:
    locs = random.sample(locations, num_stops)
    if num_stops == 2:
        types = ["PU", "DEL"]
    else:
        types = ["PU"] + [random.choice(["PU", "DEL"]) for _ in range(num_stops - 2)] + ["DEL"]

    stops = []
    day = datetime.now() + timedelta(days=pu_day_offset)
    for seq, (loc, stype) in enumerate(zip(locs, types), start=1):
        from_h = random.randint(6, 10)
        till_h = from_h + random.randint(2, 6)
        stop = {
            "sequence": seq,
            "stop_type": stype,
            "location_name": loc.name,
            "address1": loc.address,
            "address2": random.choice(["", "", "Dock " + str(random.randint(1, 20)), "Building B"]),
            "city": loc.city,
            "state": loc.state,
            "zip_code": loc.zip_code,
            "date_from": fmt_date(day),
            "time_from": fmt_time(from_h, random.choice([0, 15, 30, 45])),
            "date_till": fmt_date(day + timedelta(days=random.randint(0, 1))),
            "time_till": fmt_time(min(till_h, 23), random.choice([0, 30])),
            "contact_name": random.choice(["Receiving", "Shipping", "Dock Supervisor", "Warehouse Desk", ""]),
            "phone": f"{random.randint(200, 999)}-{random.randint(200, 999)}-{random.randint(1000, 9999)}",
            "email": f"contact{random.randint(1, 99)}@example.com",
            "is_strict": random.choice([True, False, False]),
            "notes": random.choice(["", "", "Check BOL at gate", "Strict appointment"]),
            "extra_json": stop_extra_json(),
            "actual_in": None,
            "actual_out": None,
        }
        stops.append(stop)
        day += timedelta(days=random.randint(1, 3))
    return stops


def clear_all(db) -> None:
    db.query(models.Stop).delete()
    db.query(models.OrderLog).delete()
    db.query(models.ExtraCharge).delete()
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

        print("Seeding dispatchers...")
        dispatchers: list[models.DbDispatcher] = []
        for d in DISPATCHERS:
            row = models.DbDispatcher(**d)
            db.add(row)
            dispatchers.append(row)
        db.flush()

        print("Seeding drivers...")
        drivers: list[models.DbDriver] = []
        inactive_driver_idxs = set(random.sample(range(20), k=3))
        for i, name in enumerate(DRIVER_NAMES):
            row = models.DbDriver(
                name=name,
                phone=f"+1-{random.randint(200, 999)}-{random.randint(200, 999)}-{random.randint(1000, 9999)}",
                license_number=f"CDL-{random.randint(100000, 999999)}",
                status="INACTIVE" if i in inactive_driver_idxs else "ACTIVE",
            )
            db.add(row)
            drivers.append(row)
        db.flush()
        active_drivers = [d for d in drivers if d.status == "ACTIVE"]

        print("Seeding trucks & trailers...")
        truck_units: set[str] = set()
        trailer_units: set[str] = set()
        trucks: list[models.DbTruck] = []
        trailers: list[models.DbTrailer] = []

        for _ in range(13):
            unit = random_digits_unit(truck_units)
            state = random.choice(["IL", "TX", "CA", "FL", "GA", "RO", "DE"])
            trucks.append(
                models.DbTruck(
                    unit_number=unit,
                    make_model=random.choice(TRUCK_MAKES),
                    vin=random_vin(),
                    plate_number=random_plate(state),
                    status=random.choice(["ACTIVE", "ACTIVE", "ACTIVE", "INACTIVE"]),
                )
            )
            db.add(trucks[-1])

        for i in range(13):
            unit = random_digits_unit(trailer_units)
            state = random.choice(["IL", "TX", "CA", "FL", "RO", "DE"])
            trailers.append(
                models.DbTrailer(
                    unit_number=unit,
                    type=TRAILER_TYPES[i % len(TRAILER_TYPES)],
                    plate_number=random_plate(state),
                    status=random.choice(["ACTIVE", "ACTIVE", "INACTIVE"]),
                )
            )
            db.add(trailers[-1])
        db.flush()

        active_trucks = [t for t in trucks if t.status == "ACTIVE"]
        active_trailers = [t for t in trailers if t.status == "ACTIVE"]
        active_dispatchers = [d for d in dispatchers if d.status == "ACTIVE"]

        print("Seeding locations & customers...")
        locations: list[models.DbLocation] = []
        for loc in LOCATIONS:
            row = models.DbLocation(**loc)
            db.add(row)
            locations.append(row)

        for c in CUSTOMERS:
            db.add(
                models.DbCustomer(
                    **c,
                    dot_number=str(random.randint(1000000, 9999999)),
                    city=random.choice(["Chicago", "Dallas", "Bucharest", "Berlin"]),
                    state=random.choice(["IL", "TX", "RO", "DE"]),
                    zip_code=str(random.randint(10000, 99999)),
                    status="ACTIVE",
                )
            )
        db.flush()
        customers = [c.name for c in db.query(models.DbCustomer).all()]

        print("Seeding equipment & freight types...")
        for e in EQUIPMENT_TYPES:
            db.add(models.DbEquipmentType(**e))
        for f in FREIGHT_TYPES:
            db.add(models.DbFreightType(**f))
        db.flush()

        print("Seeding power units...")
        power_units: list[models.DbPowerUnit] = []
        pu_trucks = random.sample(active_trucks, k=min(12, len(active_trucks)))
        used_trailer_ids: set[int] = set()

        for truck in pu_trucks:
            trailer = None
            if active_trailers and random.random() < 0.85:
                available_trailers = [t for t in active_trailers if t.id not in used_trailer_ids]
                if not available_trailers:
                    available_trailers = active_trailers
                trailer = random.choice(available_trailers)
                used_trailer_ids.add(trailer.id)

            d1 = random.choice(active_drivers)
            d2 = random.choice([d for d in active_drivers if d.id != d1.id]) if len(active_drivers) > 1 and random.random() < 0.35 else None
            disp = random.choice(active_dispatchers) if active_dispatchers else None

            pu = models.DbPowerUnit(
                name=f"PU-{truck.unit_number}",
                truck_id=truck.id,
                driver_id=d1.id,
                driver2_id=d2.id if d2 else None,
                trailer_id=trailer.id if trailer else None,
                dispatcher_id=disp.id if disp else None,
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
                "trailer": trailer.unit_number if trailer else "",
                "driver1": d1.name,
                "driver2": d2.name if d2 else "",
                "dispatcher": disp.name if disp else random.choice([d.name for d in active_dispatchers]),
            }

        print("Seeding 40 orders...")
        status_pool = (
            ["AVAILABLE"] * 15
            + ["PREASSIGNED"] * 10
            + ["IN PROGRESS"] * 10
            + ["DELIVERED"] * 5
        )
        random.shuffle(status_pool)

        extra_charges_order_idxs = set(random.sample(range(40), k=10))
        pu_cycle = list(power_units)
        random.shuffle(pu_cycle)
        pu_assign_idx = 0

        equipment_names = [e.name for e in db.query(models.DbEquipmentType).all()]
        freight_names = [f.name for f in db.query(models.DbFreightType).all()]

        for i in range(40):
            status = status_pool[i]
            order_num = f"{i + 1:06d}"
            freight = random.choice(freight_names)
            equipment = random.choice(equipment_names)
            is_reefer = equipment in ("R", "Reefer") or freight in ("Produce", "Refrigerated Goods")
            is_hazmat = freight == "Hazmat"

            fleet = {
                "truck": None,
                "trailer": None,
                "driver1": None,
                "driver2": None,
                "dispatcher": random.choice([d.name for d in active_dispatchers]) if active_dispatchers else "John Smith",
            }
            if status != "AVAILABLE" and power_units:
                pu = pu_cycle[pu_assign_idx % len(pu_cycle)]
                pu_assign_idx += 1
                fleet = pu_fleet_snapshot(pu)

            num_stops = random.choice([2, 2, 2, 3, 3, 4])
            stops_data = build_stops(locations, num_stops, pu_day_offset=random.randint(-5, 10))
            apply_stop_actuals(stops_data, status)

            added_at = datetime.utcnow() - timedelta(days=random.randint(0, 30), hours=random.randint(0, 12))
            rate = float(random.randint(1000, 5000))
            rate_units = 1.0 if random.random() < 0.7 else float(random.randint(2, 50))

            order = models.Order(
                order_number=order_num,
                ref_number=f"REF-{random.randint(100000, 999999)}",
                customer=random.choice(customers),
                dispatcher=fleet["dispatcher"],
                added_by=random.choice(["ADMIN", "DISPATCH", "SYSTEM"]),
                added_at=added_at,
                status=status,
                invoice_status=random.choice(["UNBILLABLE", "UNBILLABLE", "READY", "INVOICED"] if status == "DELIVERED" else ["UNBILLABLE", "READY"]),
                freight_type=freight,
                weight=float(random.randint(8000, 45000)),
                pallets=random.randint(0, 30),
                cases=random.randint(0, 5000),
                is_hazmat=is_hazmat,
                is_high_value=random.random() < 0.08,
                equipment_required=equipment,
                temp_type="F" if is_reefer else None,
                temp_min=random.randint(32, 36) if is_reefer else None,
                temp_max=random.randint(38, 42) if is_reefer else None,
                precool=random.choice([0, 32, 34]) if is_reefer else None,
                rate_method=random.choice(["Flat Rate", "Flat Rate", "Per Quantity", "Per Distance"]),
                rate=rate,
                rate_units=rate_units,
                bill_to=random.choice(customers),
                revision=random.randint(1, 3),
                is_hold=random.random() < 0.05,
                hold_reason=random.choice(["", "", "Docs pending", "Credit hold"]) if random.random() < 0.05 else "",
                truck=fleet["truck"],
                trailer=fleet["trailer"] or None,
                driver1=fleet["driver1"],
                driver2=fleet["driver2"] or None,
                extra_charges=build_extra_charges_payload() if i in extra_charges_order_idxs else None,
                general_meta=json.dumps(
                    {
                        "generalRefs": [
                            {"id": 1, "type": "Customer #", "value": f"CUST-{random.randint(1000, 9999)}", "units": ""}
                        ],
                        "generalNotes": [
                            {"id": 1, "type": "Internal", "text": random.choice(["", "Hot load", "Customer priority", ""])},
                        ],
                    }
                ),
            )
            db.add(order)
            db.flush()

            for s in stops_data:
                db.add(models.Stop(order_id=order.id, **s))

            if random.random() < 0.3:
                db.add(
                    models.OrderLog(
                        order_id=order.id,
                        user="ADMIN",
                        action=random.choice(["CREATED", "UPDATED", "ASSIGNED", "DISPATCHED"]),
                        details=f"Order {order_num} seeded as {status}",
                        timestamp=added_at,
                    )
                )

        db.commit()
        print("Database seeded successfully!")
        print(f"  Dispatchers: {len(dispatchers)} | Drivers: {len(drivers)} | Trucks: {len(trucks)} | Trailers: {len(trailers)}")
        print(f"  Locations: {len(locations)} | Power Units: {len(power_units)} | Orders: 40")
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()


if __name__ == "__main__":
    seed_data()
