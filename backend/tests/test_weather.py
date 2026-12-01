import io
import json
from urllib.error import URLError


class FakeResponse:
    def __init__(self, payload):
        self._body = json.dumps(payload).encode("utf-8")

    def read(self):
        return self._body

    def __enter__(self):
        return self

    def __exit__(self, *args):
        return False


def test_get_trip_weather_success(client, trip, monkeypatch):
    def fake_urlopen(url, timeout=5):
        if "geocoding-api.open-meteo.com" in url:
            return FakeResponse({"results": [{"name": "Goa", "latitude": 15.49, "longitude": 73.82}]})
        return FakeResponse({
            "current": {
                "temperature_2m": 29.5,
                "relative_humidity_2m": 74,
                "wind_speed_10m": 14.2,
                "weather_code": 2,
            }
        })

    monkeypatch.setattr("services.weather.urlopen", fake_urlopen)

    response = client.get(f"/api/trips/{trip['id']}/weather")
    assert response.status_code == 200
    assert response.get_json() == {
        "destination": "Goa",
        "temperature_c": 29.5,
        "condition": "Partly cloudy",
        "humidity": 74,
        "wind_speed_kmh": 14.2,
    }


def test_get_trip_weather_unknown_destination(client, trip, monkeypatch):
    monkeypatch.setattr("services.weather.urlopen", lambda url, timeout=5: FakeResponse({"results": []}))

    response = client.get(f"/api/trips/{trip['id']}/weather")
    assert response.status_code == 404
    assert response.get_json() == {"error": "Weather information is unavailable for this destination"}


def test_get_trip_weather_upstream_failure(client, trip, monkeypatch):
    def failing_urlopen(url, timeout=5):
        raise URLError("connection refused")

    monkeypatch.setattr("services.weather.urlopen", failing_urlopen)

    response = client.get(f"/api/trips/{trip['id']}/weather")
    assert response.status_code == 502
    assert response.get_json() == {"error": "Weather information is currently unavailable"}


def test_get_trip_weather_invalid_or_missing_trip(client):
    assert client.get("/api/trips/abc/weather").status_code == 400
    assert client.get("/api/trips/999/weather").status_code == 404
