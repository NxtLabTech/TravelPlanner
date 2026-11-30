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


def test_get_trips_empty(client):
    response = client.get("/api/trips")
    assert response.status_code == 200
    assert response.get_json() == {
        "trips": [],
        "page": 1,
        "limit": 10,
        "total": 0,
        "total_pages": 0,
    }


def test_get_trips(client, trip):
    response = client.get("/api/trips")
    assert response.status_code == 200
    data = response.get_json()
    assert data["page"] == 1
    assert data["limit"] == 10
    assert data["total"] == 1
    assert data["total_pages"] == 1
    assert len(data["trips"]) == 1
    assert data["trips"][0]["name"] == "Goa Trip"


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

    assert [t["name"] for t in client.get("/api/trips?search=%25").get_json()["trips"]] == ["100% Fun"]
    assert [t["name"] for t in client.get("/api/trips?search=i_T").get_json()["trips"]] == ["Ski_Trip"]


def test_search_trips(client, trip):
    client.post("/api/trips", json=trip_data())

    by_name = client.get("/api/trips?search=goa").get_json()["trips"]
    assert [t["name"] for t in by_name] == ["Goa Trip"]

    by_destination = client.get("/api/trips?search=MANALI").get_json()["trips"]
    assert [t["destination"] for t in by_destination] == ["Manali"]

    assert client.get("/api/trips?search=paris").get_json()["trips"] == []


def test_filter_trips_by_status(client):
    client.post("/api/trips", json=trip_data(name="Past", start_date=days_from_today(-10), end_date=days_from_today(-5)))
    client.post("/api/trips", json=trip_data(name="Now", start_date=days_from_today(-1), end_date=days_from_today(1)))
    client.post("/api/trips", json=trip_data(name="Next", start_date=days_from_today(5), end_date=days_from_today(9)))

    def names(status):
        return [t["name"] for t in client.get(f"/api/trips?status={status}").get_json()["trips"]]

    assert names("completed") == ["Past"]
    assert names("ongoing") == ["Now"]
    assert names("upcoming") == ["Next"]


def test_trip_status_includes_first_and_last_day(client):
    today = days_from_today(0)
    client.post("/api/trips", json=trip_data(name="Starts today", start_date=today, end_date=days_from_today(3)))
    client.post("/api/trips", json=trip_data(name="Ends today", start_date=days_from_today(-3), end_date=today))

    ongoing = client.get("/api/trips?status=ongoing").get_json()["trips"]
    assert sorted(t["name"] for t in ongoing) == ["Ends today", "Starts today"]


def test_invalid_status_filter(client):
    response = client.get("/api/trips?status=someday")
    assert response.status_code == 400


def test_trips_pagination(client):
    for i in range(1, 6):
        client.post(
            "/api/trips",
            json=trip_data(
                name=f"Trip {i}",
                start_date=f"2026-12-0{i}",
                end_date=f"2026-12-0{i + 1}",
            ),
        )

    page1 = client.get("/api/trips?page=1&limit=2").get_json()
    assert page1["page"] == 1
    assert page1["limit"] == 2
    assert page1["total"] == 5
    assert page1["total_pages"] == 3
    assert [t["name"] for t in page1["trips"]] == ["Trip 1", "Trip 2"]

    page2 = client.get("/api/trips?page=2&limit=2").get_json()
    assert page2["page"] == 2
    assert [t["name"] for t in page2["trips"]] == ["Trip 3", "Trip 4"]

    page3 = client.get("/api/trips?page=3&limit=2").get_json()
    assert page3["page"] == 3
    assert [t["name"] for t in page3["trips"]] == ["Trip 5"]

    beyond = client.get("/api/trips?page=4&limit=2").get_json()
    assert beyond["page"] == 4
    assert beyond["total"] == 5
    assert beyond["total_pages"] == 3
    assert beyond["trips"] == []


def test_trips_pagination_with_search_and_status(client):
    for i in range(1, 4):
        client.post(
            "/api/trips",
            json=trip_data(
                name=f"Beach {i}",
                destination="Goa",
                start_date=days_from_today(i),
                end_date=days_from_today(i + 1),
            ),
        )
    client.post(
        "/api/trips",
        json=trip_data(
            name="Beach Past",
            destination="Goa",
            start_date=days_from_today(-5),
            end_date=days_from_today(-2),
        ),
    )

    data = client.get("/api/trips?search=beach&status=upcoming&page=2&limit=2").get_json()
    assert data["page"] == 2
    assert data["limit"] == 2
    assert data["total"] == 3
    assert data["total_pages"] == 2
    assert [t["name"] for t in data["trips"]] == ["Beach 3"]


@pytest.mark.parametrize("query", [
    "page=0",
    "page=-1",
    "page=abc",
    "page=1_0",
    "page=+1",
    "page=99999999999999999999",
    "limit=0",
    "limit=-5",
    "limit=abc",
    "limit=101",
    "limit=99999999999999999999",
])
def test_invalid_pagination_values(client, query):
    response = client.get(f"/api/trips?{query}")
    assert response.status_code == 400
    assert "error" in response.get_json()


def test_unknown_route_returns_json(client):
    response = client.get("/api/nothing")
    assert response.status_code == 404
    assert response.get_json() == {"error": "Not Found"}
