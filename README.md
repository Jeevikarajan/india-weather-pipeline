# India Weather and Air Quality Pipeline

A daily batch pipeline that collects hourly weather and air quality for 20 Indian
cities, checks it, and serves it through an API and a React dashboard.

![Dashboard showing air quality for Indian cities](dashboard.png)

**Built with:** Python, Airflow, PostgreSQL, dbt, FastAPI, React and Docker

## Architecture

```mermaid
flowchart LR
  A[Open-Meteo weather API] --> E[Extract]
  B[Open-Meteo air quality API] --> E
  E --> R[(Raw JSON files)]
  R --> V{Valid row?}
  V -->|yes| L[Upsert into PostgreSQL]
  V -->|no| Q[(rejected_rows)]
  L --> D[dbt models and tests]
  D --> F[FastAPI] --> U[React dashboard]
```

Airflow runs the steps at 02:00 IST each day for the day before.
One day is 20 cities x 24 hours x 2 sources = 960 raw rows.

Raw files are kept in local storage by default, with optional support for S3.

## Run it

You need Docker (give it at least 4 GB of memory) and Node.js.

**1. Create the settings file**

```bash
cp .env.example .env
```

On Windows Command Prompt, use `copy` instead of `cp`. Then open `.env` and set
`POSTGRES_PASSWORD`, using only letters and digits.

**2. Start PostgreSQL, Airflow and the API**

```bash
docker compose up --build
```

**3. Load some data**

Open Airflow at http://localhost:18080 and switch on `weather_pipeline`. To load past
days as well, run this in a second terminal:

```bash
docker compose exec airflow airflow backfill create --dag-id weather_pipeline --from-date 2026-12-21T00:00+05:30 --to-date 2026-12-27T23:59+05:30
```

Keep the `+05:30`. Without it, Airflow reads the dates as UTC and skips the first day.

**4. Start the dashboard**

```bash
cd dashboard
cp .env.example .env
npm install
npm run dev
```

Open the dashboard at http://localhost:5173. The API docs are at
http://localhost:8000/docs.

## What the dashboard shows

- The latest PM2.5 level against India's daily limit of 60 µg/m³
- Daily PM2.5 with a 7-day average, over 7, 30 or 90 days
- The hour of day when the air is usually cleanest
- A grid of all 20 cities, most polluted first (click one to open it)

## Tests

```bash
pip install -r requirements-dev.txt
python -m pytest
```

dbt also runs data tests on every pipeline run: no duplicates, valid ranges, known
cities, and all 24 hours accounted for per city per day.

To see which rows were rejected, and why:

```bash
docker compose exec postgres psql -U weather -c "select * from raw.rejected_rows"
```

## Design choices

- **Reruns are safe.** Raw files have a fixed path per day, and rows are upserted on (city, hour).
- **Backfills work.** Each run uses its scheduled day, never today's date.
- **Raw data is kept,** so tables can be rebuilt without calling the API again.
- **The hourly table is incremental,** based on load time, so late or backfilled data is picked up.
- **Only one dbt run at a time.** Parallel backfills otherwise collide on the same tables.
- **Bad rows are quarantined.** Rows with impossible or missing values go to `raw.rejected_rows` with the reason, and the rest load normally. If more than 10% of a batch is bad, nothing from it is loaded and the run fails.
- **dbt tests are the second check.** If an hourly test still fails, dbt skips the daily summary, which keeps its last good version.

## Limits

- Air quality is modelled (CAMS), not read from ground sensors.
- `airflow standalone` with no login is for local use only.
- By default, raw files live inside the Airflow container and are lost if it is removed. Set `RAW_STORE` and the AWS values in `.env` to keep them in S3.

## Data sources

[Open-Meteo](https://open-meteo.com) and the Copernicus Atmosphere Monitoring Service
(CAMS). Free for non-commercial use.