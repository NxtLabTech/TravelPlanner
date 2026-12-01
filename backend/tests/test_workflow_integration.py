def test_complete_trip_workflow(client):
    # 1. Create a trip
    create_trip_resp = client.post(
        "/api/trips",
        json={
            "name": "Kerala Backwaters",
            "destination": "Alleppey",
            "start_date": "2026-10-10",
            "end_date": "2026-10-15",
            "budget": 30000,
            "description": "Houseboat and beaches",
        },
    )
    assert create_trip_resp.status_code == 201
    trip = create_trip_resp.get_json()
    trip_id = trip["id"]
    assert trip["name"] == "Kerala Backwaters"
    assert trip["destination"] == "Alleppey"

    # 2. Get the created trip
    get_trip_resp = client.get(f"/api/trips/{trip_id}")
    assert get_trip_resp.status_code == 200
    assert get_trip_resp.get_json()["id"] == trip_id
    assert get_trip_resp.get_json()["budget"] == 30000

    # 3. Add an activity
    create_activity_resp = client.post(
        f"/api/trips/{trip_id}/activities",
        json={
            "title": "Houseboat Cruise",
            "date": "2026-10-11",
            "time": "09:30",
            "location": "Punnamada Lake",
            "notes": "Board at Jetty 2",
        },
    )
    assert create_activity_resp.status_code == 201
    activity = create_activity_resp.get_json()
    activity_id = activity["id"]
    assert activity["trip_id"] == trip_id

    # 4. Get the trip activities
    list_activities_resp = client.get(f"/api/trips/{trip_id}/activities")
    assert list_activities_resp.status_code == 200
    activities = list_activities_resp.get_json()
    assert len(activities) == 1
    assert activities[0]["id"] == activity_id
    assert activities[0]["title"] == "Houseboat Cruise"

    # 5. Update the activity
    update_activity_resp = client.put(
        f"/api/activities/{activity_id}",
        json={
            "title": "Sunset Houseboat Cruise",
            "date": "2026-10-12",
            "time": "16:30",
            "location": "Vembanad Lake",
            "notes": "Includes dinner",
        },
    )
    assert update_activity_resp.status_code == 200
    updated_activity = update_activity_resp.get_json()
    assert updated_activity["title"] == "Sunset Houseboat Cruise"
    assert updated_activity["date"] == "2026-10-12"
    assert updated_activity["time"] == "16:30"

    refetched_activities = client.get(f"/api/trips/{trip_id}/activities").get_json()
    assert len(refetched_activities) == 1
    assert refetched_activities[0]["location"] == "Vembanad Lake"

    # 6. Update the trip
    update_trip_resp = client.put(
        f"/api/trips/{trip_id}",
        json={
            "name": "Kerala Backwaters Extended",
            "destination": "Alleppey & Kumarakom",
            "start_date": "2026-10-10",
            "end_date": "2026-10-16",
            "budget": 35000,
            "description": "Added an extra day",
        },
    )
    assert update_trip_resp.status_code == 200
    updated_trip = update_trip_resp.get_json()
    assert updated_trip["name"] == "Kerala Backwaters Extended"
    assert updated_trip["budget"] == 35000

    # 7. Delete the activity
    delete_activity_resp = client.delete(f"/api/activities/{activity_id}")
    assert delete_activity_resp.status_code == 200
    assert client.get(f"/api/trips/{trip_id}/activities").get_json() == []
    assert client.put(
        f"/api/activities/{activity_id}",
        json={"title": "Ghost", "date": "2026-10-12"},
    ).status_code == 404

    # 8. Delete the trip
    delete_trip_resp = client.delete(f"/api/trips/{trip_id}")
    assert delete_trip_resp.status_code == 200

    # 9. Verify the trip no longer exists
    assert client.get(f"/api/trips/{trip_id}").status_code == 404
    assert client.get("/api/trips").get_json() == []
    assert client.get(f"/api/trips/{trip_id}/activities").status_code == 404


def test_workflow_preserves_state_on_invalid_updates_and_cascades_delete(client):
    trip = client.post(
        "/api/trips",
        json={
            "name": "Jaipur Trip",
            "destination": "Jaipur",
            "start_date": "2026-11-01",
            "end_date": "2026-11-04",
            "budget": 12000,
        },
    ).get_json()
    activity = client.post(
        f"/api/trips/{trip['id']}/activities",
        json={"title": "Amber Fort", "date": "2026-11-03", "time": "10:00"},
    ).get_json()

    # Invalid activity update outside trip dates must not modify the activity
    bad_activity = client.put(
        f"/api/activities/{activity['id']}",
        json={"title": "Amber Fort", "date": "2026-11-06", "time": "10:00"},
    )
    assert bad_activity.status_code == 400
    assert client.get(f"/api/trips/{trip['id']}/activities").get_json()[0]["date"] == "2026-11-03"

    # Shrinking trip dates past existing activity must not modify the trip
    bad_trip = client.put(
        f"/api/trips/{trip['id']}",
        json={
            "name": "Jaipur Short",
            "destination": "Jaipur",
            "start_date": "2026-11-01",
            "end_date": "2026-11-02",
            "budget": 10000,
        },
    )
    assert bad_trip.status_code == 400
    assert client.get(f"/api/trips/{trip['id']}").get_json()["end_date"] == "2026-11-04"

    # Deleting the trip cascades to remaining activities
    assert client.delete(f"/api/trips/{trip['id']}").status_code == 200
    assert client.get(f"/api/trips/{trip['id']}").status_code == 404
    assert client.delete(f"/api/activities/{activity['id']}").status_code == 404
