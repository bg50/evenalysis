"""Fetch one PLEX price observation per month from the EVE Ref market-history archive.

Source: https://data.everef.net/market-history/ (third-party archive of CCP's
market history endpoint; one bz2 CSV per day covering every item and region).

PLEX has two item types:
  29668  "30 Day Pilot's License Extension", one unit = 30 days (until May 2017)
  44992  "PLEX", 500 units = the old item (from the May 2017 split)

For each month we take the 15th (or the nearest day that exists) and keep only
PLEX rows, for every region. Nothing else from the daily file is stored.

Output: data/raw/plex/plex_rows.csv   (date, region_id, type_id, average,
                                       highest, lowest, volume, order_count)
Re-running skips months already present.
"""
import bz2
import csv
import io
import sys
import time
import urllib.error
import urllib.request
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "data" / "raw" / "plex" / "plex_rows.csv"
BASE = "https://data.everef.net/market-history/{y}/market-history-{y}-{m:02d}-{d:02d}.csv.bz2"
PLEX_TYPES = {"29668", "44992"}
FIELDS = ["date", "region_id", "type_id", "average", "highest", "lowest", "volume", "order_count"]
DAY_ORDER = [15, 14, 16, 13, 17, 12, 18]


def fetch_day(y, m, d):
    url = BASE.format(y=y, m=m, d=d)
    req = urllib.request.Request(url, headers={"User-Agent": "research-script"})
    try:
        with urllib.request.urlopen(req, timeout=120) as resp:
            raw = resp.read()
    except urllib.error.HTTPError as e:
        if e.code == 404:
            return None
        raise
    text = bz2.decompress(raw).decode("utf-8", errors="replace")
    rows = []
    for row in csv.DictReader(io.StringIO(text)):
        if (row.get("type_id") or "").strip() in PLEX_TYPES:
            rows.append({k: (row.get(k) or "").strip() for k in FIELDS})
    return rows


def main():
    OUT.parent.mkdir(parents=True, exist_ok=True)
    done = set()
    if OUT.exists():
        with OUT.open() as f:
            for row in csv.DictReader(f):
                done.add(row["date"][:7])
    new_file = not OUT.exists()
    today = date.today()
    with OUT.open("a", newline="") as f:
        w = csv.DictWriter(f, fieldnames=FIELDS)
        if new_file:
            w.writeheader()
        y, m = 2008, 11
        while (y, m) <= (today.year, today.month):
            key = f"{y}-{m:02d}"
            if key not in done:
                got = None
                for d in DAY_ORDER:
                    if date(y, m, d) >= today:
                        continue
                    rows = fetch_day(y, m, d)
                    time.sleep(0.2)
                    if rows:
                        got = rows
                        break
                if got:
                    w.writerows(got)
                    f.flush()
                    print(key, len(got), "rows", file=sys.stderr)
                else:
                    print(key, "no PLEX rows found", file=sys.stderr)
            m += 1
            if m == 13:
                y, m = y + 1, 1


if __name__ == "__main__":
    main()
