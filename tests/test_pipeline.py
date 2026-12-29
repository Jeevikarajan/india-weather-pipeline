"""Unit tests. No network or database needed."""
import boto3
import pytest
from moto import mock_aws

from pipeline import extract, storage
from pipeline.config import SOURCES, load_cities
from pipeline.load import save, to_rows
from pipeline.validate import split_rows

DAY = "2026-12-01"
AIR = SOURCES["air_quality"]
CITIES = load_cities()[:2]


def payload(cities=2):
    hourly = {"time": [f"{DAY}T{h:02d}:00" for h in range(24)]}
    hourly |= {v: [float(h) for h in range(24)] for v in AIR.variables}
    return [{"hourly": hourly} for _ in range(cities)]


def test_one_row_per_city_hour_in_indian_time():
    rows = to_rows(AIR, CITIES, payload())
    assert len(rows) == 48
    assert rows[0][:2] == ("ahmedabad", "2026-12-01T00:00:00+05:30")


def test_missing_city_or_value_is_an_error_not_a_silent_gap():
    with pytest.raises(ValueError):
        to_rows(AIR, CITIES, payload(cities=1))
    short = payload()
    short[0]["hourly"]["pm10"].pop()
    with pytest.raises(ValueError):
        to_rows(AIR, CITIES, short)


def test_empty_load_fails():
    with pytest.raises(ValueError):
        save(AIR, [], [])


def test_fetch_rejects_wrong_number_of_cities(monkeypatch):
    class Response:
        def raise_for_status(self): ...
        def json(self): return payload(cities=1)

    monkeypatch.setattr(extract.requests, "get", lambda *a, **k: Response())
    with pytest.raises(ValueError):
        extract.fetch_day(AIR, CITIES, DAY)


def test_local_store_rerun_overwrites(monkeypatch, tmp_path):
    monkeypatch.setenv("RAW_STORE", str(tmp_path))
    storage.write_raw("weather", DAY, [{"a": 1}])
    key = storage.write_raw("weather", DAY, [{"a": 2}])
    assert storage.read_raw(key) == [{"a": 2}]
    assert len(list(tmp_path.rglob("*.json"))) == 1


@mock_aws
def test_s3_store(monkeypatch):
    monkeypatch.setenv("AWS_DEFAULT_REGION", "us-east-1")
    monkeypatch.setenv("AWS_ACCESS_KEY_ID", "test")
    monkeypatch.setenv("AWS_SECRET_ACCESS_KEY", "test")
    monkeypatch.setenv("RAW_STORE", "s3://my-bucket/raw")
    s3 = boto3.client("s3")
    s3.create_bucket(Bucket="my-bucket")
    key = storage.write_raw("weather", DAY, [{"a": 1}])
    assert storage.read_raw(key) == [{"a": 1}]
    assert s3.list_objects_v2(Bucket="my-bucket")["Contents"][0]["Key"] == (
        f"raw/weather/date={DAY}/data.json"
    )


def weather_row(temperature=25.0, humidity=60.0):
    return ("chennai", f"{DAY}T10:00:00+05:30", temperature, humidity, 0.0, 8.0)


@pytest.mark.parametrize(
    "row, reason",
    [
        (weather_row(temperature=99.0), "temperature_2m=99.0 is outside -30 to 55"),
        (weather_row(temperature=None), "temperature_2m is missing"),
        (
            weather_row(temperature=99.0, humidity=-1.0),
            "temperature_2m=99.0 is outside -30 to 55; "
            "relative_humidity_2m=-1.0 is outside 0 to 100",
        ),
    ],
)
def test_bad_row_is_rejected_with_its_reasons(row, reason):
    good, rejected = split_rows(SOURCES["weather"], [weather_row(), row])
    assert good == [weather_row()]
    assert rejected == [(row, reason)]


def test_limits_are_inclusive_and_optional_gaps_are_allowed():
    rows = [weather_row(temperature=55), weather_row(humidity=None)]
    assert split_rows(SOURCES["weather"], rows) == (rows, [])
