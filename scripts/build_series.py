"""Build the monthly macro series and value the incident casebook against them.

Inputs
  data/raw/mer/MER_Jan2019.zip   CCP Monthly Economic Report, January 2019
  data/raw/mer/MER_Sep2023.zip   CCP Monthly Economic Report, September 2023
  data/raw/mer/MER_202610.zip    CCP Monthly Economic Report, October 2026
  data/raw/plex/plex_rows.csv    from scripts/fetch_plex.py
  data/incidents.csv             hand-entered casebook with sources

Download locations for the report zips
  https://web.ccpgamescdn.com/aws/community/EVEOnline_MER_Jan2019.zip
  https://web.ccpgamescdn.com/aws/community/EVEOnline_MER_Sep2023.zip
  https://monthly-economic-report.s3.eu-west-1.amazonaws.com/EVEOnline_MER_202610.zip

Outputs (data/derived/)
  macro_monthly.csv      month, money supply, velocity, destroyed value,
                         PLEX price, dollars per billion ISK, dollar value of
                         the money supply and of monthly destruction
  incidents_valued.csv   each incident at the PLEX-implied rate of its month,
                         and as a share of the money supply

Assumptions (all flagged in the output column names or here)
  * Dollar value of ISK uses the LIST price of the smallest standard PLEX
    purchase. Bulk packs and sales are cheaper, so this is an upper bound on
    what a dollar buys, i.e. an upper bound on dollars per billion ISK.
    Every step is a dated row in data/ledgers/prices.csv.
      - until 2017-05-08: 34.99 USD for two 30-day PLEX = 17.495 each
        (seen 2009-02 and 2015-06; 2010 to 2014 not observed and assumed
        the same; a single PLEX was 19.95 by 2015-06, so for one-PLEX
        buyers the true ceiling is 14% higher)
      - 2017-05-09 to 2022-05-16: 19.99 USD per 500 PLEX
      - 2022-05-17 to 2025-07-24: 24.99 USD per 500 PLEX
      - from 2025-07-25: 25.00 USD per 500 PLEX (.99 endings dropped)
  * PLEX price is the daily average on or near the 15th of the month, in
    The Forge (region 10000002) while PLEX trades there, otherwise the
    global PLEX market (region 19000001).
  * Money supply is the last daily value in each month. It counts ISK only,
    not ships, structures or items.
"""
import csv
import io
import zipfile
from collections import defaultdict
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MER = ROOT / "data" / "raw" / "mer"
OUT = ROOT / "data" / "derived"

FORGE, GLOBAL_PLEX = "10000002", "19000001"
OLD_PLEX, NEW_PLEX = "29668", "44992"


def zip_rows(zip_name, member_suffix):
    with zipfile.ZipFile(MER / zip_name) as z:
        name = next(n for n in z.namelist() if n.endswith(member_suffix))
        with z.open(name) as f:
            yield from csv.DictReader(io.TextIOWrapper(f, "utf-8"))


def usd_per_500_plex(d):
    if d < date(2017, 5, 9):
        return 17.495
    if d < date(2022, 5, 17):
        return 19.99
    if d < date(2025, 7, 25):
        return 24.99
    return 25.0


def month_of(s):
    return s[:7]


def load_money_supply():
    """month -> (total_isk, velocity or None), last day of month wins."""
    daily = {}
    for r in zip_rows("MER_Jan2019.zip", "MoneySupply.csv"):
        if r["date"] < "2017-01-01":
            daily[r["date"]] = (float(r["total"]), None)
    for r in zip_rows("MER_202610.zip", "data/money_supply.csv"):
        daily[r["history_date"]] = (float(r["total_isk"]), float(r["isk_velocity"]))
    monthly = {}
    for d in sorted(daily):
        monthly[month_of(d)] = (d,) + daily[d]
    return monthly, daily


def load_destroyed():
    """month -> (isk destroyed, days with data)."""
    daily = {}
    for r in zip_rows("MER_Jan2019.zip", "ProducedDestroyedMined.csv"):
        if r["date"] < "2019-01-01" and r["destroyed"] not in ("", "NA"):
            daily[r["date"]] = float(r["destroyed"])
    for r in zip_rows("MER_Sep2023.zip", "produced_destroyed_mined.csv"):
        # some days are blank in CCP's file; they stay missing (see days_with_data)
        if r["history_date"] < "2023-10-01" and r["destruction_isk"] != "":
            daily[r["history_date"]] = float(r["destruction_isk"])
    by_loc = defaultdict(float)
    for r in zip_rows("MER_202610.zip", "data/mining_production_destruction.csv"):
        if r["destroyed_value"] != "":
            by_loc[r["history_date"]] += float(r["destroyed_value"])
    daily.update(by_loc)
    monthly = defaultdict(lambda: [0.0, 0])
    for d, v in daily.items():
        monthly[month_of(d)][0] += v
        monthly[month_of(d)][1] += 1
    return monthly


def load_plex():
    """month -> (obs_date, isk per 500 PLEX, region used)."""
    by_month = defaultdict(dict)
    with (ROOT / "data" / "raw" / "plex" / "plex_rows.csv").open() as f:
        for r in csv.DictReader(f):
            try:
                avg, vol = float(r["average"]), float(r["volume"] or 0)
            except ValueError:
                continue
            if avg <= 0:
                continue
            by_month[month_of(r["date"])][(r["region_id"], r["type_id"])] = (r["date"][:10], avg, vol)
    out = {}
    for m, rows in by_month.items():
        pick = None
        # after the split prefer the new item; choose the more liquid venue
        for type_id, mult in ((NEW_PLEX, 500.0), (OLD_PLEX, 1.0)):
            cands = [(rows[(reg, type_id)], reg) for reg in (FORGE, GLOBAL_PLEX) if (reg, type_id) in rows]
            if cands:
                (obs, avg, vol), reg = max(cands, key=lambda c: c[0][2])
                pick = (obs, avg * mult, reg)
                break
        if pick:
            out[m] = pick
    return out


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    money, money_daily = load_money_supply()
    destroyed = load_destroyed()
    plex = load_plex()

    months = sorted(set(money) | set(plex) | set(destroyed))
    rate = {}
    with (OUT / "macro_monthly.csv").open("w", newline="") as f:
        w = csv.writer(f)
        w.writerow([
            "month", "money_supply_t_isk", "isk_velocity", "destroyed_t_isk", "destroyed_days_with_data",
            "plex_obs_date", "isk_per_500_plex_m", "plex_region", "usd_list_per_500_plex",
            "usd_per_bn_isk_list_upper_bound", "money_supply_usd_m_list", "destroyed_usd_m_list",
        ])
        for m in months:
            ms = money.get(m)
            ds = destroyed.get(m)
            px = plex.get(m)
            usd_bn = None
            usd_500 = None
            if px:
                y, mo, dd = (int(x) for x in px[0].split("-"))
                usd_500 = usd_per_500_plex(date(y, mo, dd))
                usd_bn = usd_500 / (px[1] / 1e9)
                rate[m] = usd_bn
            w.writerow([
                m,
                f"{ms[1] / 1e12:.1f}" if ms else "",
                f"{ms[2]:.3f}" if ms and ms[2] is not None else "",
                f"{ds[0] / 1e12:.2f}" if ds else "",
                ds[1] if ds else "",
                px[0] if px else "",
                f"{px[1] / 1e6:.1f}" if px else "",
                px[2] if px else "",
                usd_500 if usd_500 else "",
                f"{usd_bn:.2f}" if usd_bn else "",
                f"{ms[1] / 1e9 * usd_bn / 1e6:.2f}" if ms and usd_bn else "",
                f"{ds[0] / 1e9 * usd_bn / 1e6:.3f}" if ds and usd_bn else "",
            ])

    with (ROOT / "data" / "incidents.csv").open() as f, (OUT / "incidents_valued.csv").open("w", newline="") as g:
        w = csv.writer(g)
        w.writerow([
            "date", "name", "isk_bn", "reported_usd", "usd_per_bn_isk_list_upper_bound",
            "implied_usd_list", "reported_over_implied", "money_supply_t_isk", "share_of_money_supply_pct",
            "isk_source_quality",
        ])
        for r in csv.DictReader(f):
            m = month_of(r["date"])
            isk_bn = float(r["isk_bn"])
            usd_bn = rate.get(m)
            implied = isk_bn * usd_bn if usd_bn else None
            rep = float(r["reported_usd"]) if r["reported_usd"] else None
            ms = money_daily.get(r["date"]) or ((money[m][1], None) if m in money else None)
            w.writerow([
                r["date"], r["name"], f"{isk_bn:.0f}", f"{rep:.0f}" if rep else "",
                f"{usd_bn:.2f}" if usd_bn else "",
                f"{implied:.0f}" if implied else "",
                f"{rep / implied:.2f}" if rep and implied else "",
                f"{ms[0] / 1e12:.1f}" if ms else "",
                f"{isk_bn * 1e9 / ms[0] * 100:.3f}" if ms else "",
                r["isk_source_quality"],
            ])
    print("months:", len(months), "with rate:", len(rate))


if __name__ == "__main__":
    main()
