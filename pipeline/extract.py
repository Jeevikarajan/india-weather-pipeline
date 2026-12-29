"""Fetch one day of hourly data for every city, in one request per source."""
import requests

from .config import TIMEZONE, Source


def fetch_day(source: Source, cities: list[dict], day: str) -> list[dict]:
    """Return the API's response: one object per city, in the order requested.

    Errors are raised, not swallowed, so that Airflow sees the failure and retries.
    """
    response = requests.get(
        source.url,
        params={
            "latitude": ",".join(c["latitude"] for c in cities),
            "longitude": ",".join(c["longitude"] for c in cities),
            "hourly": ",".join(source.variables),
            "start_date": day,
            "end_date": day,
            "timezone": ",".join([TIMEZONE] * len(cities)),
        },
        timeout=30,
    )
    response.raise_for_status()
    payload = response.json()

    if isinstance(payload, dict):  # a single city comes back without the list
        payload = [payload]
    if len(payload) != len(cities):
        raise ValueError(f"Asked for {len(cities)} cities, got {len(payload)}")
    return payload
