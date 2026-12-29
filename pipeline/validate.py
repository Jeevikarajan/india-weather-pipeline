"""Decide which rows are fit to load, before any of them reach the main tables."""
from .config import Source

# One or two odd readings are normal. If more than this share of a batch is bad,
# something bigger is wrong (say, the API changed its units), so stop the load.
MAX_REJECTED_SHARE = 0.10


def find_problems(source: Source, row: tuple) -> list[str]:
    """List everything wrong with one row. An empty list means it is fine."""
    problems = []
    values = row[2:]  # after city_id and observed_at
    for name, value in zip(source.variables, values, strict=True):
        if value is None:
            if name in source.required:
                problems.append(f"{name} is missing")
            continue
        low, high = source.limits[name]
        if not low <= value <= high:
            problems.append(f"{name}={value} is outside {low} to {high}")
    return problems


def split_rows(
    source: Source, rows: list[tuple]
) -> tuple[list[tuple], list[tuple[tuple, str]]]:
    """Return (good rows, rejected rows paired with the reason)."""
    good, rejected = [], []
    for row in rows:
        problems = find_problems(source, row)
        if problems:
            rejected.append((row, "; ".join(problems)))
        else:
            good.append(row)
    return good, rejected
