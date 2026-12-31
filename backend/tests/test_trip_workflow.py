def test_complete_trip_workflow(client):
    trip_data = {
        "name": "Manali Trip",
        "destination": "Manali",
        "start_date": "2026-12-01",
        "end_date": "2026-12-05",
        "budget": 15000,
        "description": "Snow",
    }
    response = client.post("/api/trips", json=trip_data)
    assert response.status_code == 201
    trip_url = f"/api/trips/{response.get_json()['id']}"

    activity_data = {
        "title": "Solang Valley",
        "date": "2026-12-02",
        "time": "10:00",
        "location": "Solang",
        "notes": "",
    }
    response = client.post(f"{trip_url}/activities", json=activity_data)
    assert response.status_code == 201
    activity_url = f"/api/activities/{response.get_json()['id']}"

    response = client.put(trip_url, json={**trip_data, "name": "Manali Holiday"})
    assert response.status_code == 200
    assert client.get(trip_url).get_json()["name"] == "Manali Holiday"

    response = client.put(activity_url, json={**activity_data, "time": "11:00"})
    assert response.status_code == 200
    activities = client.get(f"{trip_url}/activities").get_json()
    assert [a["time"] for a in activities] == ["11:00"]

    assert client.delete(trip_url).status_code == 200
    assert client.get(trip_url).status_code == 404
    assert client.put(activity_url, json=activity_data).status_code == 404
