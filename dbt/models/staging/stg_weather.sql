select
    city_id,
    observed_at,
    temperature_2m as temperature_c,
    relative_humidity_2m as humidity_pct,
    precipitation as rain_mm,
    wind_speed_10m as wind_kmh,
    loaded_at
from {{ source('raw', 'weather_hourly') }}
