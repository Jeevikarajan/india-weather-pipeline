"""Daily pipeline: API -> raw JSON (S3) -> PostgreSQL -> dbt models and tests."""
import os
from datetime import timedelta

import pendulum
from airflow.providers.standard.operators.bash import BashOperator
from airflow.sdk import CronDataIntervalTimetable, dag, get_current_context, task

from pipeline.config import SOURCES, TIMEZONE, load_cities
from pipeline.extract import fetch_day
from pipeline.load import save, to_rows
from pipeline.storage import read_raw, write_raw
from pipeline.validate import split_rows

DBT = os.getenv("DBT_BIN", "dbt")
DBT_DIR = os.getenv("DBT_DIR", "/opt/airflow/dbt")


def run_day() -> str:
    """The day this run is for, in Indian time. Never use today's date here:
    a backfill or a retry must fetch the day it was scheduled for."""
    start = get_current_context()["data_interval_start"]
    return pendulum.instance(start).in_timezone(TIMEZONE).to_date_string()


@dag(
    dag_id="weather_pipeline",
    # Runs at 02:00 IST and processes the day before.
    schedule=CronDataIntervalTimetable("0 2 * * *", timezone=TIMEZONE),
    start_date=pendulum.datetime(2026, 10, 1, tz=TIMEZONE),
    catchup=False,
    max_active_runs=1,
    default_args={
        "retries": 3,
        "retry_delay": timedelta(minutes=1),
        "retry_exponential_backoff": True,
    },
    tags=["weather"],
)
def weather_pipeline():
    @task
    def extract(source_name: str) -> dict:
        payload = fetch_day(SOURCES[source_name], load_cities(), run_day())
        # Pass only the key between tasks. The data itself lives in S3.
        return {"source": source_name, "key": write_raw(source_name, run_day(), payload)}

    @task
    def load(raw: dict) -> dict:
        source = SOURCES[raw["source"]]
        rows = to_rows(source, load_cities(), read_raw(raw["key"]))
        good, rejected = split_rows(source, rows)
        for row, reason in rejected:
            print(f"Rejected {row[0]} at {row[1]}: {reason}")
        return save(source, good, rejected)

    dbt_build = BashOperator(
        task_id="dbt_build",
        bash_command=f"{DBT} build --project-dir {DBT_DIR} --profiles-dir {DBT_DIR}",
        # Backfills ignore the DAG's max_active_runs, so limit this task directly:
        # two dbt runs rebuilding the same tables would collide.
        max_active_tis_per_dag=1,
    )

    load.expand(raw=extract.expand(source_name=list(SOURCES))) >> dbt_build


weather_pipeline()
