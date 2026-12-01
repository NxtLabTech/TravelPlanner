import json
from urllib.error import URLError
from urllib.parse import urlencode
from urllib.request import urlopen

GEOCODE_URL = "https://geocoding-api.open-meteo.com/v1/search"
FORECAST_URL = "https://api.open-meteo.com/v1/forecast"

WMO_WEATHER_CODES = {
    0: "Clear sky",
    1: "Mainly clear",
    2: "Partly cloudy",
    3: "Overcast",
    45: "Fog",
    48: "Depositing rime fog",
    51: "Light drizzle",
    53: "Moderate drizzle",
    55: "Dense drizzle",
    61: "Slight rain",
    63: "Moderate rain",
    65: "Heavy rain",
    71: "Slight snow",
    73: "Moderate snow",
    75: "Heavy snow",
    80: "Rain showers",
    81: "Moderate rain showers",
    82: "Violent rain showers",
    95: "Thunderstorm",
}


class WeatherUnavailableError(Exception):
    def __init__(self, message, status_code=502):
        super().__init__(message)
        self.status_code = status_code


def _fetch_json(base_url, params):
    url = f"{base_url}?{urlencode(params)}"
    try:
        with urlopen(url, timeout=5) as response:
            return json.loads(response.read().decode("utf-8"))
    except (URLError, TimeoutError, ValueError) as exc:
        raise WeatherUnavailableError("Weather information is currently unavailable") from exc


def fetch_destination_weather(destination):
    geo_data = _fetch_json(GEOCODE_URL, {"name": destination, "count": 1, "format": "json"})
    results = geo_data.get("results") or []
    if not results:
        raise WeatherUnavailableError("Weather information is unavailable for this destination", status_code=404)

    place = results[0]
    forecast_data = _fetch_json(
        FORECAST_URL,
        {
            "latitude": place["latitude"],
            "longitude": place["longitude"],
            "current": "temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code",
        },
    )
    current = forecast_data.get("current")
    if not isinstance(current, dict) or "temperature_2m" not in current:
        raise WeatherUnavailableError("Weather information is currently unavailable")

    weather_code = current.get("weather_code")
    return {
        "destination": place.get("name") or destination,
        "temperature_c": current["temperature_2m"],
        "condition": WMO_WEATHER_CODES.get(weather_code, "Unknown"),
        "humidity": current.get("relative_humidity_2m"),
        "wind_speed_kmh": current.get("wind_speed_10m"),
    }
