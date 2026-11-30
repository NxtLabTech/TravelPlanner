import os
import json
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import urlopen

class WeatherServiceError(Exception):
    """Raised when weather information cannot be retrieved."""

def _fetch_json(url, params):
    query = urlencode(params)
    request_url = f"{url}?{query}"
    try:
        with urlopen(request_url, timeout=5) as response:
            data = json.loads(response.read().decode('utf-8'))
        if not isinstance(data, dict):
            raise ValueError('Unexpected API response format')
        return data
    except (HTTPError, URLError, TimeoutError, OSError, ValueError) as exc:
        raise WeatherServiceError('Weather information is temporarily unavailable.') from exc

def get_weather(destination):
    """Return current weather for a destination using Open‑Meteo.
    The function first resolves the destination to latitude/longitude via the
    Open‑Meteo geocoding API, then fetches current weather data.
    """
    geocode_url = os.getenv('WEATHER_API_URL', 'https://geocoding-api.open-meteo.com/v1/search')
    forecast_url = os.getenv('WEATHER_FORECAST_URL', 'https://api.open-meteo.com/v1/forecast')

    loc_data = _fetch_json(geocode_url, {
        'name': destination,
        'count': 1,
        'language': 'en',
        'format': 'json'
    })
    results = loc_data.get('results')
    if not isinstance(results, list) or not results:
        raise WeatherServiceError('Unable to locate destination for weather.')
    lat = results[0].get('latitude')
    lon = results[0].get('longitude')
    if lat is None or lon is None:
        raise WeatherServiceError('Incomplete geocoding data.')

    weather_data = _fetch_json(forecast_url, {
        'latitude': lat,
        'longitude': lon,
        'current_weather': 'true',
        'hourly': 'relativehumidity_2m,windspeed_10m',
        'timezone': 'auto'
    })
    current = weather_data.get('current_weather')
    if not current:
        raise WeatherServiceError('Current weather data missing.')
    humidity = None
    if 'relativehumidity_2m' in weather_data.get('hourly', {}):
        humidity = weather_data['hourly']['relativehumidity_2m'][0]
    return {
        'destination': destination,
        'temperature': current.get('temperature'),
        'condition': current.get('weathercode'),
        'humidity': humidity,
        'wind_speed': current.get('windspeed'),
        'units': {
            'temperature': '°C',
            'wind_speed': 'km/h'
        }
    }
