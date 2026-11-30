import pytest

def test_create_conflict(client, trip):
    # create first activity
    data = {
        "title": "Museum",
        "date": "2026-11-11",
        "time": "10:00",
        "location": "City Museum",
        "notes": ""
    }
    resp1 = client.post(f"/api/trips/{trip['id']}/activities", json=data)
    assert resp1.status_code == 201

    # attempt to create conflicting activity
    resp2 = client.post(f"/api/trips/{trip['id']}/activities", json=data)
    assert resp2.status_code == 400
    assert resp2.get_json() == {"error": "Activity time conflict"}

def test_create_no_conflict_different_time(client, trip):
    base = {
        "title": "Park",
        "date": "2026-11-12",
        "time": "09:00",
        "location": "Central Park",
        "notes": ""
    }
    # first activity
    resp1 = client.post(f"/api/trips/{trip['id']}/activities", json=base)
    assert resp1.status_code == 201
    # second activity same date, different time
    new = dict(base, time="10:00", title="Cafe")
    resp2 = client.post(f"/api/trips/{trip['id']}/activities", json=new)
    assert resp2.status_code == 201

def test_update_conflict(client, trip, activity):
    # create a second activity with different time
    other = client.post(
        f"/api/trips/{trip['id']}/activities",
        json={"title": "Hotel", "date": "2026-11-10", "time": "12:00", "location": "Resort", "notes": ""},
    )
    assert other.status_code == 201
    other_id = other.get_json()["id"]
    # attempt to update second activity to conflict with first (activity fixture)
    conflict_data = {
        "title": "Hotel Updated",
        "date": activity["date"],
        "time": activity["time"],
        "location": "Resort",
        "notes": ""
    }
    resp = client.put(f"/api/activities/{other_id}", json=conflict_data)
    assert resp.status_code == 400
    assert resp.get_json() == {"error": "Activity time conflict"}

def test_update_no_self_conflict(client, activity):
    # updating the same activity without changing date/time should succeed
    upd = {
        "title": "Visit Baga Beach - Updated",
        "date": activity["date"],
        "time": activity["time"],
        "location": activity["location"],
        "notes": "Updated notes"
    }
    resp = client.put(f"/api/activities/{activity['id']}", json=upd)
    assert resp.status_code == 200
    out = resp.get_json()
    assert out["title"] == upd["title"]
    assert out["notes"] == upd["notes"]
