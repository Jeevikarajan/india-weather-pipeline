"""Read-only API over the dbt marts, used by the React dashboard."""
import os
from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from psycopg2.extras import RealDictCursor
from psycopg2.pool import ThreadedConnectionPool


@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.pool = ThreadedConnectionPool(1, 40, os.environ["WAREHOUSE_DSN"])
    yield
    app.state.pool.closeall()


app = FastAPI(title="India Weather and Air Quality API", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=os.getenv("ALLOWED_ORIGINS", "http://localhost:5173").split(","),
    allow_methods=["GET"],
)


def get_cursor():
    conn = app.state.pool.getconn()
    try:
        with conn, conn.cursor(cursor_factory=RealDictCursor) as cur:
            yield cur
    finally:
        app.state.pool.putconn(conn)


@app.get("/cities")
def cities(cur=Depends(get_cursor)):
    cur.execute("select city_id, city_name, state from staging.cities order by city_name")
    return cur.fetchall()


@app.get("/daily")
def daily(days: int = Query(30, ge=1, le=90), cur=Depends(get_cursor)):
    """Every city's daily summary for the last `days` days of data."""
    cur.execute(
        "select city_id, local_date, avg_temp_c, min_temp_c, max_temp_c, rain_mm, "
        "avg_pm2_5, pm2_5_7d_avg, max_us_aqi, pollution_rank "
        "from marts.fct_city_daily "
        "where local_date > (select max(local_date) from marts.fct_city_daily) - %s "
        "order by local_date, city_id",
        (days,),
    )
    return cur.fetchall()


@app.get("/hour-of-day/{city_id}")
def hour_of_day(
    city_id: str, days: int = Query(30, ge=1, le=90), cur=Depends(get_cursor)
):
    """Average PM2.5 at each hour of the day, in Indian time."""
    cur.execute(
        "select extract(hour from observed_at at time zone 'Asia/Kolkata')::int as hour, "
        "round(avg(pm2_5)::numeric, 1) as avg_pm2_5 "
        "from marts.fct_city_hourly "
        "where city_id = %s and local_date > "
        "(select max(local_date) from marts.fct_city_hourly) - %s "
        "group by 1 order by 1",
        (city_id, days),
    )
    rows = cur.fetchall()
    if not rows:
        raise HTTPException(404, f"No data for city '{city_id}'")
    return rows
