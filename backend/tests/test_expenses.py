import pytest


def expense_data(**changes):
    data = {
        "title": "Hotel",
        "amount": 5000,
        "category": "Accommodation",
        "date": "2026-11-10",
        "notes": "2 nights stay",
    }
    return {**data, **changes}


def test_get_expenses_empty(client, trip):
    response = client.get(f"/api/trips/{trip['id']}/expenses")
    assert response.status_code == 200
    assert response.get_json() == []


def test_create_and_list_expenses(client, trip):
    response = client.post(f"/api/trips/{trip['id']}/expenses", json=expense_data())
    assert response.status_code == 201
    created = response.get_json()
    assert created["trip_id"] == trip["id"]
    assert created["title"] == "Hotel"
    assert created["amount"] == 5000
    assert created["category"] == "Accommodation"

    listed = client.get(f"/api/trips/{trip['id']}/expenses").get_json()
    assert len(listed) == 1
    assert listed[0]["id"] == created["id"]


def test_update_expense(client, trip):
    created = client.post(f"/api/trips/{trip['id']}/expenses", json=expense_data()).get_json()
    response = client.put(
        f"/api/expenses/{created['id']}",
        json=expense_data(title="Taxi", amount=800, category="Transport", notes="Airport pickup"),
    )
    assert response.status_code == 200
    updated = response.get_json()
    assert updated["title"] == "Taxi"
    assert updated["amount"] == 800
    assert updated["category"] == "Transport"


def test_delete_expense(client, trip):
    created = client.post(f"/api/trips/{trip['id']}/expenses", json=expense_data()).get_json()
    response = client.delete(f"/api/expenses/{created['id']}")
    assert response.status_code == 200
    assert client.get(f"/api/trips/{trip['id']}/expenses").get_json() == []


def test_delete_trip_cascades_to_expenses(client, trip):
    created = client.post(f"/api/trips/{trip['id']}/expenses", json=expense_data()).get_json()
    assert client.delete(f"/api/trips/{trip['id']}").status_code == 200
    assert client.put(f"/api/expenses/{created['id']}", json=expense_data()).status_code == 404


@pytest.mark.parametrize("changes, message", [
    ({"title": ""}, "Title is required"),
    ({"amount": 0}, "Amount must be greater than zero"),
    ({"amount": -100}, "Amount must be greater than zero"),
    ({"amount": "free"}, "Amount must be a positive number"),
    ({"amount": True}, "Amount must be a positive number"),
    ({"date": ""}, "Date is required"),
    ({"date": "invalid"}, "Date must be a valid date (YYYY-MM-DD)"),
])
def test_create_expense_invalid_data(client, trip, changes, message):
    response = client.post(f"/api/trips/{trip['id']}/expenses", json=expense_data(**changes))
    assert response.status_code == 400
    assert response.get_json() == {"error": message}


def test_expense_not_found_and_invalid_ids(client):
    assert client.get("/api/trips/999/expenses").status_code == 404
    assert client.get("/api/trips/abc/expenses").status_code == 400
    assert client.put("/api/expenses/999", json=expense_data()).status_code == 404
    assert client.delete("/api/expenses/abc").status_code == 400
