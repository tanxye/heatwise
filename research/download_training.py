"""Dry run by default. Only the approved training interval can be requested."""
import argparse
from datetime import date, datetime, timedelta, timezone
import hashlib
import json
import math
from pathlib import Path
import time
from urllib.parse import urlencode
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parent
PLAN = (ROOT / "RESEARCH-DESIGN.md").read_text(encoding="utf-8-sig")
RAW = ROOT / "raw" / "training"
START, END = date(1991, 1, 1), date(2020, 12, 31)
DATES = {(START + timedelta(days=i)).strftime("%Y%m%d")
         for i in range((END - START).days + 1)}


def requests_for_roster():
    cities = {}
    for row in PLAN.splitlines():
        if row.startswith("|") and row.count("|") == 6:
            _, _, city, lat, lon, _, _ = map(str.strip, row.split("|"))
            if city == "City" or city.startswith("-"):
                continue
            key = city.split(",")[0].lower().replace(" ", "_")
            params = dict(parameters="T2M_MAX", community="RE", format="JSON",
                          latitude=float(lat), longitude=float(lon),
                          start=min(DATES), end=max(DATES))
            params["time-standard"] = "LST"
            cities[key] = "https://power.larc.nasa.gov/api/temporal/daily/point?" + urlencode(params)
    if len(cities) != 12 or len(DATES) != 10958:
        raise ValueError("Check roster and training dates")
    return cities


def validate(body):
    data = json.loads(body)
    header = data["header"]
    units = data["parameters"]["T2M_MAX"]["units"]
    if units not in ("C", "°C", "degC") or header["time_standard"] != "LST":
        raise ValueError((units, header))
    fill = float(header["fill_value"])
    values = data["properties"]["parameter"]["T2M_MAX"]
    if set(values) != DATES or not all(math.isfinite(v) for v in values.values()):
        raise ValueError("Check daily coverage or nonfinite temperatures")
    missing = sum(v == fill for v in values.values())
    if missing == len(values):
        raise ValueError("No valid observations")
    return dict(units=units, fill=fill, missing=missing, days=len(values),
                coordinates=data["geometry"]["coordinates"])


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--download", action="store_true")
    live = parser.parse_args().download
    if live and "**Status:** LOCKED — PRE-ANALYSIS PLAN" not in PLAN:
        parser.error("Pre-analysis approval pending")
    for key, url in requests_for_roster().items():
        if not live:
            print(key, url)
            continue
        RAW.mkdir(parents=True, exist_ok=True)
        path = RAW / (key + ".json")
        meta = RAW / (key + ".meta.json")
        if path.exists():
            body = path.read_bytes()
            record = json.loads(meta.read_text())
            if record["url"] != url or record["sha256"] != hashlib.sha256(body).hexdigest():
                raise ValueError("Cache mismatch for " + key)
            print(key, validate(body))
            continue
        with urlopen(url, timeout=120) as response:
            body = response.read()
        record = validate(body)
        record.update(url=url, retrieved=datetime.now(timezone.utc).isoformat(),
                      sha256=hashlib.sha256(body).hexdigest())
        meta.write_text(json.dumps(record, indent=2))
        path.write_bytes(body)
        print(key, record, flush=True)
        time.sleep(1)


if __name__ == "__main__":
    main()
