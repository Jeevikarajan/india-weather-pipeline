-- Quarantined rows should be looked at, but shouldn't stop the pipeline: warn only.
{{ config(severity='warn') }}
select source, city_id, observed_at, reason
from {{ source('raw', 'rejected_rows') }}
