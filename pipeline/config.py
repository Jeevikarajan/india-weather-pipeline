"""Settings and the definition of each data source."""
import csv
import os
from dataclasses import dataclass
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CITIES_FILE = ROOT / "dbt" / "seeds" / "cities.csv"  # dbt loads the same file

TIMEZONE = "Asia/Kolkata"
UTC_OFFSET = "+05:30"  # India has no daylight saving, so this never changes


@dataclass(frozen=True)
class Source:
    name: str
    url: str
    limits: dict[str, tuple[float, float]]  # variable -> lowest, highest believable
    required: tuple[str, ...] = ()  # a row without these is rejected

    @property
    def variables(self) -> tuple[str, ...]:
        return tuple(self.limits)

    @property
    def table(self) -> str:
        return f"raw.{self.name}_hourly"


SOURCES = {
    "weather": Source(
        name="weather",
        url=os.getenv("WEATHER_URL", "https://api.open-meteo.com/v1/forecast"),
        limits={
            "temperature_2m": (-30, 55),  # °C
            "relative_humidity_2m": (0, 100),  # %
            "precipitation": (0, 300),  # mm in one hour
            "wind_speed_10m": (0, 350),  # km/h
        },
        required=("temperature_2m",),
    ),
    "air_quality": Source(
        name="air_quality",
        url=os.getenv(
            "AIR_QUALITY_URL",
            "https://air-quality-api.open-meteo.com/v1/air-quality",
        ),
        # µg/m³, apart from the index. The highs are generous because dust storms
        # are real: these catch broken data, not bad air.
        limits={
            "pm2_5": (0, 2000),
            "pm10": (0, 10000),
            "nitrogen_dioxide": (0, 2000),
            "ozone": (0, 2000),
            "us_aqi": (0, 10000),
        },
    ),
}


def load_cities() -> list[dict]:
    with open(CITIES_FILE, newline="") as f:
        return list(csv.DictReader(f))


def warehouse_dsn() -> str:
    return os.environ["WAREHOUSE_DSN"]
