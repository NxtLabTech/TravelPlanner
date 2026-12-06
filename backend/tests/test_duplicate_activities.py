from concurrent.futures import ThreadPoolExecutor
from threading import Barrier

import pytest

from database import get_db
from routes import activities

DUPLICATE_ERROR = {"error": "An identical activity already exists for this trip"}


@pytest.mark.parametrize("editing", [False, True])
def test_concurrent_activity_writes_reject_duplicate(client, trip, activity, monkeypatch, editing):
    url = f"/api/trips/{trip['id']}/activities"
    if editing:
        second = client.post(url, json={**activity, "title": "Lunch"}).get_json()
        requests = [("PUT", f"/api/activities/{row['id']}") for row in (activity, second)]
    else:
        requests = [("POST", url)] * 2

    payload = {**activity, "title": "Boat tour"}
    ready = Barrier(2)

    def synchronized_connection():
        db = get_db()
        ready.wait(timeout=5)
        return db

    def write(operation):
        method, endpoint = operation
        return client.application.test_client().open(endpoint, method=method, json=payload)

    with monkeypatch.context() as context:
        context.setattr(activities, "get_db", synchronized_connection)
        with ThreadPoolExecutor(max_workers=2) as executor:
            responses = list(executor.map(write, requests))

    assert sorted(response.status_code for response in responses) == [200 if editing else 201, 409]
    rejected = next(response for response in responses if response.status_code == 409)
    assert rejected.get_json() == DUPLICATE_ERROR
    rows = client.get(url).get_json()
    assert sum(row["title"] == payload["title"] for row in rows) == 1
    assert len(rows) == 2


def test_duplicate_identity_ignores_notes_and_allows_editing_original(client, trip, activity):
    url = f"/api/trips/{trip['id']}/activities"
    payload = {**activity, "notes": "Bring a hat"}
    duplicate = client.post(url, json=payload)
    assert duplicate.status_code == 409
    assert duplicate.get_json() == DUPLICATE_ERROR

    response = client.put(f"/api/activities/{activity['id']}", json=payload)
    assert response.status_code == 200
    assert response.get_json()["notes"] == "Bring a hat"

    distinct = client.post(url, json={**payload, "location": "Calangute"})
    assert distinct.status_code == 201


def test_matching_activities_can_exist_on_different_trips(client, trip, activity):
    second_trip = client.post("/api/trips", json={**trip, "name": "Another trip"}).get_json()
    response = client.post(f"/api/trips/{second_trip['id']}/activities", json=activity)
    assert response.status_code == 201
