from concurrent.futures import ThreadPoolExecutor
from threading import Event

import pytest

from database import get_db
from routes import activities, trips


@pytest.mark.parametrize("edit_existing", [False, True])
def test_activity_write_checks_latest_trip_dates(client, trip, activity, edit_existing, monkeypatch):
    trip_url = f"/api/trips/{trip['id']}"
    itinerary_url = f"{trip_url}/activities"
    new_end_date = "2026-11-12"
    trip_validated = Event()
    activity_started_write = Event()
    timed_out = Event()

    def pause_trip_update(sql):
        if sql.startswith("UPDATE trips"):
            trip_validated.set()
            if not activity_started_write.wait(timeout=5):
                timed_out.set()

    def signal_activity_transaction(sql):
        if sql == "BEGIN IMMEDIATE":
            activity_started_write.set()

    def trip_connection():
        db = get_db()
        db.set_trace_callback(pause_trip_update)
        return db

    def activity_connection():
        db = get_db()
        db.set_trace_callback(signal_activity_transaction)
        return db

    monkeypatch.setattr(trips, "get_db", trip_connection)
    monkeypatch.setattr(activities, "get_db", activity_connection)

    def save_activity():
        assert trip_validated.wait(timeout=5)
        with client.application.test_client() as activity_client:
            try:
                return activity_client.open(
                    f"/api/activities/{activity['id']}" if edit_existing else itinerary_url,
                    method="PUT" if edit_existing else "POST",
                    json={**activity, "date": trip["end_date"]},
                )
            finally:
                # On the original code there is no explicit write lock, so the
                # activity request completes before the trip update is released.
                activity_started_write.set()

    with ThreadPoolExecutor(max_workers=1) as executor:
        pending_activity = executor.submit(save_activity)
        updated_trip = client.put(trip_url, json={**trip, "end_date": new_end_date})
        activity_response = pending_activity.result(timeout=5)

    assert not timed_out.is_set()
    assert updated_trip.status_code == 200
    assert activity_response.status_code == 400
    assert activity_response.get_json() == {"error": "Activity date must be within the trip dates"}
    assert client.get(trip_url).get_json()["end_date"] == new_end_date
    assert client.get(itinerary_url).get_json() == [activity]
