import pytest

from conftest import payload, stop


def assign(client, order, unit, query=""):
    return client.put(f"/orders/{order['id']}/assign/{unit}{query}")


def actuals(client, order, index, time_in, time_out):
    stop_id = order["stops"][index]["id"]
    return client.put(f"/stops/{stop_id}/actuals", json={"actualIn": time_in, "actualOut": time_out})


def deliver(client, order, unit):
    assert assign(client, order, unit).status_code == 200
    assert actuals(client, order, 0, "10/01/27 08:00", "10/01/27 09:00").status_code == 200
    assert actuals(client, order, 1, "11/01/27 08:00", "11/01/27 09:00").status_code == 200


# B1: temperatura necompletată rămâne goală
def test_missing_temperature_stays_empty(new_order):
    order = new_order()
    assert (order["tempMin"], order["tempMax"], order["precool"]) == (None, None, None)


# B2: statusul comenzii
@pytest.mark.parametrize("status", ["DELIVERED", "IN PROGRESS", "BANANA", "PREASSIGNED"])
def test_save_rejects_status_without_operations(new_order, save, client, status):
    order = new_order()
    assert save(order, status=status).status_code == 422
    assert client.get(f"/orders/{order['id']}").json()["status"] == "AVAILABLE"


@pytest.mark.parametrize("status", ["DELIVERED", "IN PROGRESS", "BANANA"])
def test_create_rejects_advanced_status(client, status):
    assert client.post("/orders/", json=payload(status=status)).status_code == 422


def test_save_allows_assign_unassign_void_and_restore(new_order, save):
    order = new_order()
    assert save(order, status="PREASSIGNED", truck="101", driver1="X").status_code == 200
    assert save(order, status="AVAILABLE", truck="", driver1="").status_code == 200
    assert save(order, status="VOID").status_code == 200
    assert save(order, status="AVAILABLE").status_code == 200


def test_delivered_order_cannot_go_back_by_saving(client, new_order, save, units):
    order = new_order()
    deliver(client, order, units[0])
    assert save(order, status="AVAILABLE").status_code == 422
    assert save(order, rate=250).status_code == 200


def test_actuals_need_a_truck(client, new_order):
    assert actuals(client, new_order(), 0, "10/01/27 08:00", None).status_code == 422


# B3: facturarea
def test_only_delivered_orders_can_be_billed(client, new_order, save, units):
    order = new_order()
    assert save(order, invoiceStatus="PAID").status_code == 422
    deliver(client, order, units[0])
    assert save(order, invoiceStatus="BANANA").status_code == 422
    assert save(order, invoiceStatus="PAID").status_code == 200


def test_invoiced_delivery_cannot_be_undone(client, new_order, save, units):
    order = new_order()
    deliver(client, order, units[0])
    assert save(order, invoiceStatus="INVOICED").status_code == 200
    assert actuals(client, order, 1, "11/01/27 08:00", None).status_code == 422


# B4: un camion, o singură cursă activă
def test_truck_has_one_active_trip(client, new_order, units):
    first = new_order()
    later = [stop("PU", dateFrom="20/01/27"), stop("DEL", dateFrom="21/01/27")]
    second = new_order(stops=later)
    assert assign(client, first, units[0]).status_code == 200
    assert assign(client, second, units[0]).status_code == 200
    assert client.put(f"/orders/{first['id']}/dispatch").status_code == 200
    assert client.put(f"/orders/{second['id']}/dispatch").status_code == 409
    assert actuals(client, second, 0, "20/01/27 08:00", None).status_code == 409


def test_active_trip_cannot_move_to_busy_truck(client, new_order, save, units):
    first, second = new_order(), new_order()
    for order, unit in ((first, units[0]), (second, units[1])):
        assert assign(client, order, unit).status_code == 200
        assert client.put(f"/orders/{order['id']}/dispatch").status_code == 200
    assert save(second, "?force=true", truck="101").status_code == 409


def test_overlap_needs_confirmation(client, new_order, save, units):
    first, second, third = new_order(), new_order(), new_order()
    assert assign(client, first, units[0]).status_code == 200
    refused = assign(client, second, units[0])
    assert refused.status_code == 409
    assert refused.json()["detail"]["code"] == "SCHEDULE_OVERLAP"
    assert assign(client, second, units[0], "?force=true").status_code == 200
    change = {"status": "PREASSIGNED", "truck": "101", "driver1": "X"}
    assert save(third, **change).status_code == 409
    assert save(third, "?force=true", **change).status_code == 200


# B5: distanța urmează adresa
def test_distance_follows_new_address(new_order, save):
    order = new_order()
    stops = order["stops"]
    stops[1].update(country="DE", zipCode="80331", city="München")
    updated = save(order, stops=stops).json()
    assert updated["distanceKm"] > 1000
    assert updated["stops"][1]["longitude"] == pytest.approx(11.582)


def test_unknown_address_has_no_old_distance(new_order, save):
    order = new_order()
    stops = order["stops"]
    stops[1].update(country="MD", zipCode="2001", city="Chișinău")
    updated = save(order, stops=stops).json()
    assert updated["distanceKm"] == 0
    assert updated["stops"][1]["latitude"] is None


# B6: limite numerice
@pytest.mark.parametrize(
    "field,value",
    [("weight", -1), ("pallets", -1), ("cases", -1), ("rate", -1), ("rateUnits", -1), ("ldm", -1), ("ldm", 13.7)],
)
def test_numbers_outside_limits_are_rejected(client, field, value):
    assert client.post("/orders/", json=payload(**{field: value})).status_code == 422


def test_full_trailer_is_accepted(new_order):
    assert new_order(ldm=13.6)["ldm"] == 13.6


# B7: ordinea opririlor
def test_delivery_cannot_end_before_pickup_starts(client):
    stops = [stop("PU"), stop("DEL", dateFrom="09/01/27")]
    assert client.post("/orders/", json=payload(stops=stops)).status_code == 422


def test_overlapping_windows_are_accepted(new_order):
    new_order(stops=[
        stop("PU", timeFrom="10:00", dateTill="10/01/27", timeTill="16:00"),
        stop("DEL", dateFrom="10/01/27", timeFrom="08:00", dateTill="10/01/27", timeTill="18:00"),
    ])
