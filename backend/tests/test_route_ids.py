import pytest

from validation import MAX_ID, parse_id


@pytest.mark.parametrize(("value", "expected"), [
    ("9" * 5000, None),
    ("0" * 5000, None),
    (str(MAX_ID), MAX_ID),
    (str(MAX_ID + 1), None),
    ("0", None),
    ("-1", None),
    ("١", None),
    ("0001", 1),
    ("0" * 5000 + str(MAX_ID), MAX_ID),
])
def test_parse_id(value, expected):
    assert parse_id(value) == expected


@pytest.mark.parametrize("invalid_id", ["9" * 5000, str(MAX_ID + 1), "0", "-1", "١"])
def test_invalid_route_ids_do_not_change_database(client, trip, activity, invalid_id):
    trip_url = f"/api/trips/{trip['id']}"
    itinerary_url = f"{trip_url}/activities"
    invalid_trip = f"/api/trips/{invalid_id}"
    invalid_itinerary = f"{invalid_trip}/activities"
    invalid_activity = f"/api/activities/{invalid_id}"

    for method, url, body, error in [
        ("GET", invalid_trip, None, "Invalid trip id"),
        ("PUT", invalid_trip, {**trip, "name": "Changed trip"}, "Invalid trip id"),
        ("DELETE", invalid_trip, None, "Invalid trip id"),
        ("GET", invalid_itinerary, None, "Invalid trip id"),
        ("POST", invalid_itinerary, activity, "Invalid trip id"),
        ("PUT", invalid_activity, {**activity, "title": "Changed activity"}, "Invalid activity id"),
        ("DELETE", invalid_activity, None, "Invalid activity id"),
    ]:
        response = client.open(url, method=method, json=body)
        assert response.status_code == 400, (method, response.get_json())
        assert response.get_json() == {"error": error}

    assert client.get("/api/trips").get_json() == [trip]
    assert client.get(itinerary_url).get_json() == [activity]


def test_padded_and_maximum_route_ids_reach_lookup(client, trip, activity):
    padded_trip_id = "0" * 5000 + str(trip["id"])
    assert client.get(f"/api/trips/{padded_trip_id}").get_json() == trip
    assert client.get(f"/api/trips/{padded_trip_id}/activities").get_json() == [activity]
    assert client.get(f"/api/trips/{MAX_ID}").status_code == 404
    assert client.delete(f"/api/activities/{MAX_ID}").status_code == 404
