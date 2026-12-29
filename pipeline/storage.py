"""Raw storage: S3 when RAW_STORE starts with s3://, otherwise a local folder.

The key depends only on source and day, so a rerun overwrites the same object.
"""
import json
import os
from pathlib import Path
from urllib.parse import urlparse

import boto3


def raw_key(source: str, day: str) -> str:
    return f"{source}/date={day}/data.json"


def _s3_location(store: str, key: str) -> tuple[str, str]:
    parsed = urlparse(store)
    prefix = parsed.path.strip("/")
    return parsed.netloc, f"{prefix}/{key}" if prefix else key


def write_raw(source: str, day: str, payload: list[dict]) -> str:
    store = os.getenv("RAW_STORE", "./data/raw")
    key = raw_key(source, day)
    body = json.dumps(payload)

    if store.startswith("s3://"):
        bucket, full_key = _s3_location(store, key)
        boto3.client("s3").put_object(
            Bucket=bucket, Key=full_key, Body=body, ContentType="application/json"
        )
    else:
        path = Path(store) / key
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(body)
    return key


def read_raw(key: str) -> list[dict]:
    store = os.getenv("RAW_STORE", "./data/raw")
    if store.startswith("s3://"):
        bucket, full_key = _s3_location(store, key)
        obj = boto3.client("s3").get_object(Bucket=bucket, Key=full_key)
        return json.loads(obj["Body"].read())
    return json.loads((Path(store) / key).read_text())
