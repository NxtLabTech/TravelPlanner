import sqlite3
from datetime import date, timedelta

import pytest

from app import create_app
from database import init_db


def trip_data(**changes):
    data = {
        "name": "Manali Trip",
        "destination": "Manali",
        "start_date": "2026-12-01",
        "end_date": "2026-12-05",
        "budget": 15000,
        "description": "Snow",
    }
    return {**data, **changes}


def days_from_today(days):
    return (date.today() + timedelta(days=days)).isoformat()


def test_get_trips_empty(client):
    response = client.get("/api/trips")
    assert response.status_code == 200
    assert response.get_json() == []


def test_get_trips(client, trip):
    response = client.get("/api/trips")
    assert response.status_code == 200
    trips = response.get_json()
    assert len(trips) == 1
    assert trips[0]["name"] == "Goa Trip"


def test_create_trip(client):
    response = client.post("/api/trips", json=trip_data())
    assert response.status_code == 201
    trip = response.get_json()
    assert trip["id"] == 1
    assert trip["name"] == "Manali Trip"
    assert trip["budget"] == 15000
    assert trip["created_at"]


def test_create_trip_without_budget_defaults_to_zero(client):
    data = trip_data()
    del data["budget"]
    response = client.post("/api/trips", json=data)
    assert response.status_code == 201
    assert response.get_json()["budget"] == 0


def test_get_trip(client, trip):
    response = client.get(f"/api/trips/{trip['id']}")
    assert response.status_code == 200
    assert response.get_json()["destination"] == "Goa"


def test_update_trip(client, trip):
    data = trip_data(name="Goa Trip 2", destination="North Goa")
    response = client.put(f"/api/trips/{trip['id']}", json=data)
    assert response.status_code == 200
    assert response.get_json()["name"] == "Goa Trip 2"

    saved = client.get(f"/api/trips/{trip['id']}").get_json()
    assert saved["destination"] == "North Goa"


def test_delete_trip(client, trip):
    response = client.delete(f"/api/trips/{trip['id']}")
    assert response.status_code == 200
    assert client.get(f"/api/trips/{trip['id']}").status_code == 404


def test_delete_trip_deletes_its_activities(client, trip, activity):
    client.delete(f"/api/trips/{trip['id']}")
    assert client.put(f"/api/activities/{activity['id']}", json={}).status_code == 404


@pytest.mark.parametrize("changes, message", [
    ({"name": ""}, "Name is required"),
    ({"name": "   "}, "Name is required"),
    ({"destination": ""}, "Destination is required"),
    ({"start_date": ""}, "Start date is required"),
    ({"end_date": ""}, "End date is required"),
    ({"start_date": "10-11-2026"}, "Start date must be a valid date (YYYY-MM-DD)"),
    ({"end_date": "2026-11-31"}, "End date must be a valid date (YYYY-MM-DD)"),
    ({"start_date": "2026-12-10", "end_date": "2026-12-01"}, "End date cannot be before start date"),
    ({"budget": -1}, "Budget cannot be negative"),
    ({"budget": "lots"}, "Budget must be a number"),
])
def test_create_trip_invalid_data(client, changes, message):
    response = client.post("/api/trips", json=trip_data(**changes))
    assert response.status_code == 400
    assert response.get_json() == {"error": message}


def test_create_trip_without_json_body(client):
    response = client.post("/api/trips", data="not json")
    assert response.status_code == 400


def test_update_trip_invalid_data(client, trip):
    response = client.put(f"/api/trips/{trip['id']}", json=trip_data(budget=-5))
    assert response.status_code == 400
    assert client.get(f"/api/trips/{trip['id']}").get_json()["budget"] == 20000


def test_trip_not_found(client):
    assert client.get("/api/trips/999").status_code == 404
    assert client.put("/api/trips/999", json=trip_data()).status_code == 404
    response = client.delete("/api/trips/999")
    assert response.status_code == 404
    assert response.get_json() == {"error": "Trip not found"}


def test_invalid_trip_id(client):
    for bad_id in ("abc", "0", "-3"):
        response = client.get(f"/api/trips/{bad_id}")
        assert response.status_code == 400
        assert response.get_json() == {"error": "Invalid trip id"}


def test_update_trip_dates_cannot_leave_activities_outside(client, trip, activity):
    # the activity is on 2026-11-10, the first day of the trip
    data = trip_data(start_date="2026-11-11", end_date="2026-11-14")
    response = client.put(f"/api/trips/{trip['id']}", json=data)
    assert response.status_code == 400
    assert "activities fall outside" in response.get_json()["error"]
    assert client.get(f"/api/trips/{trip['id']}").get_json()["start_date"] == "2026-11-10"


def test_update_trip_dates_allowed_when_activities_still_fit(client, trip, activity):
    wider = trip_data(start_date="2026-11-01", end_date="2026-11-30")
    assert client.put(f"/api/trips/{trip['id']}", json=wider).status_code == 200

    narrower = trip_data(start_date="2026-11-10", end_date="2026-11-10")
    assert client.put(f"/api/trips/{trip['id']}", json=narrower).status_code == 200


def test_huge_numbers_are_rejected_not_server_errors(client):
    assert client.post("/api/trips", json=trip_data(budget=10**30)).status_code == 400
    assert client.post("/api/trips", json=trip_data(budget=1e300)).status_code == 400
    assert client.get("/api/trips/99999999999999999999").status_code == 400


def test_id_must_be_plain_digits(client):
    assert client.get("/api/trips/1_0").status_code == 400
    assert client.get("/api/trips/+1").status_code == 400


def test_search_treats_wildcards_as_plain_text(client, trip):
    client.post("/api/trips", json=trip_data(name="100% Fun"))
    client.post("/api/trips", json=trip_data(name="Ski_Trip"))

    assert [t["name"] for t in client.get("/api/trips?search=%25").get_json()] == ["100% Fun"]
    assert [t["name"] for t in client.get("/api/trips?search=i_T").get_json()] == ["Ski_Trip"]


def test_search_trips(client, trip):
    client.post("/api/trips", json=trip_data())

    by_name = client.get("/api/trips?search=goa").get_json()
    assert [t["name"] for t in by_name] == ["Goa Trip"]

    by_destination = client.get("/api/trips?search=MANALI").get_json()
    assert [t["destination"] for t in by_destination] == ["Manali"]

    assert client.get("/api/trips?search=paris").get_json() == []


def test_filter_trips_by_status(client):
    client.post("/api/trips", json=trip_data(name="Past", start_date=days_from_today(-10), end_date=days_from_today(-5)))
    client.post("/api/trips", json=trip_data(name="Now", start_date=days_from_today(-1), end_date=days_from_today(1)))
    client.post("/api/trips", json=trip_data(name="Next", start_date=days_from_today(5), end_date=days_from_today(9)))

    def names(status):
        return [t["name"] for t in client.get(f"/api/trips?status={status}").get_json()]

    assert names("completed") == ["Past"]
    assert names("ongoing") == ["Now"]
    assert names("upcoming") == ["Next"]


def test_trip_status_includes_first_and_last_day(client):
    today = days_from_today(0)
    client.post("/api/trips", json=trip_data(name="Starts today", start_date=today, end_date=days_from_today(3)))
    client.post("/api/trips", json=trip_data(name="Ends today", start_date=days_from_today(-3), end_date=today))

    ongoing = client.get("/api/trips?status=ongoing").get_json()
    assert sorted(t["name"] for t in ongoing) == ["Ends today", "Starts today"]


def test_invalid_status_filter(client):
    response = client.get("/api/trips?status=someday")
    assert response.status_code == 400


def test_unknown_route_returns_json(client):
    response = client.get("/api/nothing")
    assert response.status_code == 404
    assert response.get_json() == {"error": "Not Found"}


def test_create_trip_with_multiple_destinations_preserves_order_and_repeats(client):
    route = ["Hyderabad", "Goa", "Mumbai", "Hyderabad"]
    response = client.post("/api/trips", json=trip_data(destinations=route))
    assert response.status_code == 201
    created = response.get_json()
    assert created["destinations"] == route
    assert created["destination"] == "Hyderabad"

    fetched = client.get(f"/api/trips/{created['id']}").get_json()
    assert fetched["destinations"] == route

    listed = client.get("/api/trips").get_json()
    assert listed[0]["destinations"] == route


def test_update_trip_replaces_reorders_and_removes_destinations(client):
    created = client.post(
        "/api/trips",
        json=trip_data(destinations=["Hyderabad", "Goa", "Mumbai"]),
    ).get_json()

    reordered = ["Mumbai", "Hyderabad"]
    response = client.put(f"/api/trips/{created['id']}", json=trip_data(destinations=reordered))
    assert response.status_code == 200
    updated = response.get_json()
    assert updated["destinations"] == reordered
    assert updated["destination"] == "Mumbai"

    saved = client.get(f"/api/trips/{created['id']}").get_json()
    assert saved["destinations"] == reordered


def test_legacy_single_destination_trip_remains_compatible(client, trip):
    assert trip["destination"] == "Goa"
    assert trip["destinations"] == ["Goa"]

    response = client.put(f"/api/trips/{trip['id']}", json=trip_data(destination="South Goa"))
    assert response.status_code == 200
    updated = response.get_json()
    assert updated["destination"] == "South Goa"
    assert updated["destinations"] == ["South Goa"]


def test_search_matches_any_destination_in_trip(client):
    client.post(
        "/api/trips",
        json=trip_data(name="West Loop", destinations=["Hyderabad", "Goa", "Mumbai"]),
    )
    client.post(
        "/api/trips",
        json=trip_data(name="Wildcard Trip", destinations=["Jaipur", "100% Pure"]),
    )

    assert [t["name"] for t in client.get("/api/trips?search=goa").get_json()] == ["West Loop"]
    assert [t["name"] for t in client.get("/api/trips?search=MUMBAI").get_json()] == ["West Loop"]
    assert [t["name"] for t in client.get("/api/trips?search=%25").get_json()] == ["Wildcard Trip"]
    assert client.get("/api/trips?search=chennai").get_json() == []


@pytest.mark.parametrize("destinations, message", [
    ([], "At least one destination is required"),
    ("Goa", "Destinations must be a list"),
    (["Goa", 123], "Each destination must be a string"),
    (["Goa", "   "], "Destination cannot be empty"),
])
def test_create_trip_invalid_destinations(client, destinations, message):
    response = client.post("/api/trips", json=trip_data(destinations=destinations))
    assert response.status_code == 400
    assert response.get_json() == {"error": message}


def test_destinations_are_trimmed_and_legacy_field_ignored_when_list_given(client):
    response = client.post(
        "/api/trips",
        json=trip_data(destination="Old", destinations=["  Kochi ", " Munnar  "]),
    )
    assert response.status_code == 201
    created = response.get_json()
    assert created["destination"] == "Kochi"
    assert created["destinations"] == ["Kochi", "Munnar"]


def test_failed_trip_update_keeps_existing_destinations(client, trip, activity):
    client.put(
        f"/api/trips/{trip['id']}",
        json=trip_data(
            start_date="2026-11-10",
            end_date="2026-11-14",
            destinations=["Goa", "Gokarna"],
        ),
    )

    bad_update = client.put(
        f"/api/trips/{trip['id']}",
        json=trip_data(
            start_date="2026-11-11",
            end_date="2026-11-14",
            destinations=["Mumbai"],
        ),
    )
    assert bad_update.status_code == 400
    saved = client.get(f"/api/trips/{trip['id']}").get_json()
    assert saved["destinations"] == ["Goa", "Gokarna"]


def test_delete_trip_cascades_trip_destinations(tmp_path):
    db_path = str(tmp_path / "cascade.db")
    app = create_app(db_path)
    client = app.test_client()

    created = client.post(
        "/api/trips",
        json=trip_data(destinations=["Delhi", "Agra", "Jaipur"]),
    ).get_json()
    assert client.delete(f"/api/trips/{created['id']}").status_code == 200

    conn = sqlite3.connect(db_path)
    count = conn.execute("SELECT COUNT(*) FROM trip_destinations WHERE trip_id = ?", (created["id"],)).fetchone()[0]
    conn.close()
    assert count == 0


def test_init_db_migrates_legacy_single_destination_trips(tmp_path):
    db_path = str(tmp_path / "legacy.db")
    conn = sqlite3.connect(db_path)
    conn.execute(
        """CREATE TABLE trips (
               id INTEGER PRIMARY KEY AUTOINCREMENT,
               name TEXT NOT NULL,
               destination TEXT NOT NULL,
               start_date TEXT NOT NULL,
               end_date TEXT NOT NULL,
               budget NUMERIC NOT NULL DEFAULT 0,
               description TEXT NOT NULL DEFAULT '',
               created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
           )"""
    )
    conn.execute(
        """INSERT INTO trips (name, destination, start_date, end_date, budget, description)
           VALUES ('Old Trip', 'Varanasi', '2026-11-01', '2026-11-05', 5000, '')"""
    )
    conn.commit()
    conn.close()

    init_db(db_path)
    init_db(db_path)  # idempotent on repeat initialization

    app = create_app(db_path)
    trips = app.test_client().get("/api/trips").get_json()
    assert len(trips) == 1
    assert trips[0]["destination"] == "Varanasi"
    assert trips[0]["destinations"] == ["Varanasi"]
