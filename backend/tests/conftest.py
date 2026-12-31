"""Testele rulează pe o bază SQLite temporară, niciodată pe tms.db."""
import os
import tempfile
from pathlib import Path

import pytest

_TEST_DB = Path(tempfile.mkdtemp(prefix="tms-tests-")) / "test.db"
os.environ["DATABASE_URL"] = f"sqlite:///{_TEST_DB.as_posix()}"

from app.core import config  # noqa: E402

if _TEST_DB.as_posix() not in config.DATABASE_URL:
    pytest.exit("backend/.env suprascrie DATABASE_URL; testele s-au oprit ca să nu atingă datele reale.", 1)

from fastapi.testclient import TestClient  # noqa: E402

from app import models  # noqa: E402
from app.core.database import SessionLocal, engine  # noqa: E402
from app.main import app  # noqa: E402


@pytest.fixture()
def client():
    models.Base.metadata.drop_all(engine)
    models.Base.metadata.create_all(engine)
    return TestClient(app)


@pytest.fixture()
def units(client):
    """Două unități active: camioanele 101 și 102."""
    with SessionLocal() as db:
        ids = []
        for number in ("101", "102"):
            truck = models.DbTruck(unit_number=number)
            driver = models.DbDriver(name=f"Sofer {number}")
            db.add_all([truck, driver])
            db.flush()
            unit = models.DbPowerUnit(name=f"PU-{number}", truck_id=truck.id, driver_id=driver.id)
            db.add(unit)
            db.flush()
            ids.append(unit.id)
        db.commit()
        return ids


def stop(kind, **overrides):
    data = {
        "sequence": 1,
        "stopType": kind,
        "address1": "Str. Test 1",
        "country": "RO",
        "zipCode": "010011" if kind == "PU" else "400657",
        "dateFrom": "10/01/27" if kind == "PU" else "11/01/27",
        "timeFrom": "08:00",
    }
    return {**data, **overrides}


def payload(**overrides):
    data = {
        "refNumber": "REF-1",
        "customer": "Client Test",
        "dispatcher": "Dispecer Test",
        "rate": 100,
        "stops": [stop("PU"), stop("DEL")],
    }
    return {**data, **overrides}


@pytest.fixture()
def new_order(client):
    def _create(**overrides):
        response = client.post("/orders/", json=payload(**overrides))
        assert response.status_code == 200, response.text
        return response.json()

    return _create


@pytest.fixture()
def save(client):
    """Salvează comanda așa cum o face interfața, cu câmpurile schimbate."""

    def _save(order, query="", **changes):
        current = client.get(f"/orders/{order['id']}").json()
        current["generalMeta"] = {}
        return client.put(f"/orders/{order['id']}{query}", json={**current, **changes})

    return _save
