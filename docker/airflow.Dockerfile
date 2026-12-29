FROM apache/airflow:3.4.1
# dbt lives in its own environment so its packages can't clash with Airflow's.
RUN python -m venv /home/airflow/dbt-venv \
 && /home/airflow/dbt-venv/bin/pip install --no-cache-dir dbt-core==1.12.8 dbt-postgres==1.11.0
RUN pip install --no-cache-dir apache-airflow==3.4.1 boto3 psycopg2-binary requests
