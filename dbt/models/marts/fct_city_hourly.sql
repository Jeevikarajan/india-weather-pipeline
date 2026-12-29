-- One row per city per hour. Incremental: each run picks up only the rows
-- loaded since the last run, which also covers backfills of old dates.
{{ config(
    materialized='incremental',
    unique_key=['city_id', 'observed_at'],
    incremental_strategy='delete+insert'
) }}

select
    w.city_id,
    w.observed_at,
    (w.observed_at at time zone 'Asia/Kolkata')::date as local_date,
    w.temperature_c,
    w.humidity_pct,
    w.rain_mm,
    w.wind_kmh,
    a.pm2_5,
    a.pm10,
    a.no2,
    a.ozone,
    a.us_aqi,
    greatest(w.loaded_at, a.loaded_at) as loaded_at
from {{ ref('stg_weather') }} w
left join {{ ref('stg_air_quality') }} a using (city_id, observed_at)
{% if is_incremental() %}
where greatest(w.loaded_at, a.loaded_at)
    > (select coalesce(max(loaded_at), '-infinity') from {{ this }})
{% endif %}
