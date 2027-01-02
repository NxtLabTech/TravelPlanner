from app import create_app
from seed import main


def test_seed(tmp_path, monkeypatch):
    path = str(tmp_path / "seed.db")
    monkeypatch.setenv("DATABASE_PATH", path)
    client = create_app(path).test_client()

    main([])
    trips = client.get("/api/trips").get_json()
    assert len(trips) == 6
    assert {trip["status"] for trip in trips} == {"upcoming", "ongoing", "completed"}
    activities = client.get(f"/api/trips/{trips[0]['id']}/activities").get_json()
    assert len(activities) == 1

    main([])  # without --force nothing is added
    assert len(client.get("/api/trips").get_json()) == 6

    main(["--force"])  # adds more and keeps the old ones
    ids = [trip["id"] for trip in client.get("/api/trips").get_json()]
    assert len(ids) == 12
    assert {trip["id"] for trip in trips} <= set(ids)