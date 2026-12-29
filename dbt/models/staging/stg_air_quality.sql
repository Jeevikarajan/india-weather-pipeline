select
    city_id,
    observed_at,
    pm2_5,
    pm10,
    nitrogen_dioxide as no2,
    ozone,
    us_aqi,
    loaded_at
from {{ source('raw', 'air_quality_hourly') }}
