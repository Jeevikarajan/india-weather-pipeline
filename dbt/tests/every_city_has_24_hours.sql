-- Every city must have all 24 hours for every day we loaded. An hour counts if it
-- was loaded or quarantined, so this only catches hours that vanished unexplained.
with accounted_for as (
    select city_id, local_date, observed_at
    from {{ ref('fct_city_hourly') }}
    union
    select city_id, (observed_at at time zone 'Asia/Kolkata')::date, observed_at
    from {{ source('raw', 'rejected_rows') }}
    where source = 'weather'
)

select d.local_date, c.city_id, count(a.observed_at) as hours
from (select distinct local_date from {{ ref('fct_city_hourly') }}) d
cross join {{ ref('cities') }} c
left join accounted_for a using (local_date, city_id)
group by d.local_date, c.city_id
having count(a.observed_at) <> 24
