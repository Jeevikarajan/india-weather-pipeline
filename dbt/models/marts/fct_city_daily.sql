-- One row per city per day, with a 7-day rolling average of PM2.5.
{{ config(materialized='table') }}

with daily as (
    select
        city_id,
        local_date,
        count(*) as hours,
        round(avg(temperature_c)::numeric, 1) as avg_temp_c,
        max(temperature_c) as max_temp_c,
        min(temperature_c) as min_temp_c,
        round(sum(rain_mm)::numeric, 1) as rain_mm,
        round(avg(pm2_5)::numeric, 1) as avg_pm2_5,
        max(us_aqi) as max_us_aqi
    from {{ ref('fct_city_hourly') }}
    group by city_id, local_date
)

select
    d.*,
    c.city_name,
    c.state,
    -- range, not rows: "last 7 days" stays right when a day is missing
    round(avg(d.avg_pm2_5) over (
        partition by d.city_id
        order by d.local_date
        range between interval '6 days' preceding and current row
    ), 1) as pm2_5_7d_avg,
    rank() over (
        partition by d.local_date
        order by d.avg_pm2_5 desc nulls last
    ) as pollution_rank
from daily d
join {{ ref('cities') }} c using (city_id)
