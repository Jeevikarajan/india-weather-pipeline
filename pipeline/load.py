"""Flatten raw JSON into rows, then save good and rejected rows to PostgreSQL."""
import psycopg2
from psycopg2.extras import Json, execute_values

from .config import UTC_OFFSET, Source, warehouse_dsn
from .validate import MAX_REJECTED_SHARE


def to_rows(source: Source, cities: list[dict], payload: list[dict]) -> list[tuple]:
    """Turn {time: [...], pm10: [...]} per city into one tuple per city-hour."""
    rows = []
    for city, item in zip(cities, payload, strict=True):
        hourly = item["hourly"]
        columns = [hourly[v] for v in source.variables]
        for time, *values in zip(hourly["time"], *columns, strict=True):
            rows.append((city["city_id"], f"{time}:00{UTC_OFFSET}", *values))
    return rows


def save(
    source: Source, good: list[tuple], rejected: list[tuple[tuple, str]]
) -> dict[str, int]:
    """Upsert good rows and quarantine rejected ones, in one transaction.

    Safe to rerun: good rows are upserted, and this batch's old rejections are
    replaced, so a row that has since been corrected leaves quarantine.
    """
    total = len(good) + len(rejected)
    if not total:
        raise ValueError(f"No rows to load for {source.name}")
    too_many = len(rejected) / total > MAX_REJECTED_SHARE

    conn = psycopg2.connect(warehouse_dsn())
    try:
        with conn, conn.cursor() as cur:  # all of this is saved, or none of it
            # Two loads can start together on an empty database, so take turns.
            cur.execute("select pg_advisory_xact_lock(42)")
            _create_tables(cur, source)
            _replace_rejected(cur, source, good, rejected)
            if good and not too_many:
                _upsert(cur, source, good)
    finally:
        conn.close()

    # Raised after the commit, so the rejected rows are there to investigate.
    if too_many:
        raise ValueError(
            f"{len(rejected)} of {total} {source.name} rows were rejected, so none "
            f"were loaded. First reason: {rejected[0][1]}"
        )
    return {"loaded": len(good), "rejected": len(rejected)}


def _create_tables(cur, source: Source) -> None:
    definitions = ", ".join(f"{v} double precision" for v in source.variables)
    cur.execute("create schema if not exists raw")
    cur.execute(
        f"""create table if not exists {source.table} (
            city_id text not null,
            observed_at timestamptz not null,
            {definitions},
            loaded_at timestamptz not null default now(),
            primary key (city_id, observed_at)
        )"""
    )
    cur.execute(
        """create table if not exists raw.rejected_rows (
            source text not null,
            city_id text not null,
            observed_at timestamptz not null,
            reason text not null,
            data jsonb not null,
            rejected_at timestamptz not null default now(),
            primary key (source, city_id, observed_at)
        )"""
    )


def _replace_rejected(cur, source: Source, good, rejected) -> None:
    times = [row[1] for row in good] + [row[1] for row, _ in rejected]
    cur.execute(
        "delete from raw.rejected_rows "
        "where source = %s and observed_at between %s and %s",
        (source.name, min(times), max(times)),
    )
    if rejected:
        execute_values(
            cur,
            "insert into raw.rejected_rows "
            "(source, city_id, observed_at, reason, data) values %s",
            [
                (source.name, row[0], row[1], reason,
                 Json(dict(zip(source.variables, row[2:]))))
                for row, reason in rejected
            ],
        )


def _upsert(cur, source: Source, rows: list[tuple]) -> None:
    """Insert rows. If a city-hour already exists, update it."""
    names = ", ".join(source.variables)
    updates = ", ".join(f"{v} = excluded.{v}" for v in source.variables)
    execute_values(
        cur,
        f"""insert into {source.table} (city_id, observed_at, {names})
            values %s
            on conflict (city_id, observed_at)
            do update set {updates}, loaded_at = now()""",
        rows,
        page_size=1000,
    )
