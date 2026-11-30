from datetime import date, timedelta

import pytest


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


# ---------------------------------------------------------------------------
# Helper: unwrap the paginated envelope
# ---------------------------------------------------------------------------

def get_trips(client, **params):
    """GET /api/trips with optional query params; returns the full JSON body."""
    qs = "&".join(f"{k}={v}" for k, v in params.items())
    url = f"/api/trips?{qs}" if qs else "/api/trips"
    return client.get(url).get_json()


# ---------------------------------------------------------------------------
# Basic CRUD tests  (updated to read the envelope)
# ---------------------------------------------------------------------------

def test_get_trips_empty(client):
    response = client.get("/api/trips")
    assert response.status_code == 200
    body = response.get_json()
    assert body["trips"] == []
    assert body["total"] == 0
    assert body["page"] == 1
    assert body["total_pages"] == 1


def test_get_trips(client, trip):
    response = client.get("/api/trips")
    assert response.status_code == 200
    body = response.get_json()
    assert len(body["trips"]) == 1
    assert body["trips"][0]["name"] == "Goa Trip"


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

    assert [t["name"] for t in get_trips(client, search="%25")["trips"]] == ["100% Fun"]
    assert [t["name"] for t in get_trips(client, search="i_T")["trips"]] == ["Ski_Trip"]


def test_search_trips(client, trip):
    client.post("/api/trips", json=trip_data())

    by_name = get_trips(client, search="goa")
    assert [t["name"] for t in by_name["trips"]] == ["Goa Trip"]

    by_destination = get_trips(client, search="MANALI")
    assert [t["destination"] for t in by_destination["trips"]] == ["Manali"]

    assert get_trips(client, search="paris")["trips"] == []


def test_filter_trips_by_status(client):
    client.post("/api/trips", json=trip_data(name="Past", start_date=days_from_today(-10), end_date=days_from_today(-5)))
    client.post("/api/trips", json=trip_data(name="Now", start_date=days_from_today(-1), end_date=days_from_today(1)))
    client.post("/api/trips", json=trip_data(name="Next", start_date=days_from_today(5), end_date=days_from_today(9)))

    def names(status):
        return [t["name"] for t in get_trips(client, status=status)["trips"]]

    assert names("completed") == ["Past"]
    assert names("ongoing") == ["Now"]
    assert names("upcoming") == ["Next"]


def test_trip_status_includes_first_and_last_day(client):
    today = days_from_today(0)
    client.post("/api/trips", json=trip_data(name="Starts today", start_date=today, end_date=days_from_today(3)))
    client.post("/api/trips", json=trip_data(name="Ends today", start_date=days_from_today(-3), end_date=today))

    ongoing = get_trips(client, status="ongoing")["trips"]
    assert sorted(t["name"] for t in ongoing) == ["Ends today", "Starts today"]


def test_invalid_status_filter(client):
    response = client.get("/api/trips?status=someday")
    assert response.status_code == 400


def test_unknown_route_returns_json(client):
    response = client.get("/api/nothing")
    assert response.status_code == 404
    assert response.get_json() == {"error": "Not Found"}


# ---------------------------------------------------------------------------
# Pagination-specific tests
# ---------------------------------------------------------------------------

def _create_trips(client, count):
    """Create `count` trips with predictable names."""
    for i in range(1, count + 1):
        client.post("/api/trips", json=trip_data(name=f"Trip {i:02d}"))


def test_pagination_defaults(client):
    """No page/limit params → page=1, limit=10."""
    _create_trips(client, 3)
    body = get_trips(client)
    assert body["page"] == 1
    assert body["limit"] == 10
    assert body["total"] == 3
    assert body["total_pages"] == 1
    assert len(body["trips"]) == 3


def test_pagination_first_page(client):
    _create_trips(client, 12)
    body = get_trips(client, page=1, limit=5)
    assert body["page"] == 1
    assert body["limit"] == 5
    assert body["total"] == 12
    assert body["total_pages"] == 3
    assert len(body["trips"]) == 5


def test_pagination_second_page(client):
    _create_trips(client, 12)
    body = get_trips(client, page=2, limit=5)
    assert body["page"] == 2
    assert len(body["trips"]) == 5


def test_pagination_last_page_partial(client):
    """Last page may have fewer items than limit."""
    _create_trips(client, 12)
    body = get_trips(client, page=3, limit=5)
    assert body["page"] == 3
    assert len(body["trips"]) == 2  # 12 - (2 * 5) = 2


def test_pagination_page_beyond_total_returns_empty(client):
    _create_trips(client, 3)
    body = get_trips(client, page=99, limit=10)
    assert body["trips"] == []
    assert body["total"] == 3
    assert body["total_pages"] == 1


def test_pagination_empty_db(client):
    """Zero trips → total_pages=1 (not 0)."""
    body = get_trips(client)
    assert body["total"] == 0
    assert body["total_pages"] == 1


def test_pagination_with_search(client):
    _create_trips(client, 5)
    client.post("/api/trips", json=trip_data(name="Kerala Trip", destination="Kerala"))
    body = get_trips(client, search="kerala", page=1, limit=10)
    assert body["total"] == 1
    assert body["trips"][0]["name"] == "Kerala Trip"


def test_pagination_with_status_filter(client):
    client.post("/api/trips", json=trip_data(name="Past", start_date=days_from_today(-10), end_date=days_from_today(-5)))
    for i in range(5):
        client.post("/api/trips", json=trip_data(name=f"Future {i}", start_date=days_from_today(i + 1), end_date=days_from_today(i + 5)))

    body = get_trips(client, status="upcoming", page=1, limit=3)
    assert body["total"] == 5
    assert body["total_pages"] == 2
    assert len(body["trips"]) == 3


@pytest.mark.parametrize("params, message", [
    ("page=0", "Page must be a positive integer"),
    ("page=-1", "Page must be a positive integer"),
    ("page=abc", "Page must be a positive integer"),
    ("limit=0", "Limit must be a positive integer"),
    ("limit=-5", "Limit must be a positive integer"),
    ("limit=abc", "Limit must be a positive integer"),
    ("limit=101", "Limit cannot exceed 100"),
])
def test_invalid_pagination_params(client, params, message):
    response = client.get(f"/api/trips?{params}")
    assert response.status_code == 400
    assert response.get_json() == {"error": message}
