"""Lane D: the monthly economy ledger, 2003 to present, with every splice documented.

Run scripts/fetch_plex.py and scripts/build_series.py first.

Inputs
  data/derived/macro_monthly.csv           money supply, destruction, PLEX, dollars per billion ISK
  data/raw/econ/bls_cpi_*.json             US CPI-U, all items, not seasonally adjusted (series
                                           CUUR0000SA0), from api.bls.gov/publicAPI/v2/timeseries/data/
  data/raw/econ/eve_offline_history.html   https://eve-offline.net/?server=TRANQUILITY&history=1

Output
  data/ledgers/economy_monthly.csv
  data/ledgers/players_yearly_peak.csv     yearly record concurrent players, as annotated by eve-offline.net

Splices and assumptions (each is also a row-level flag in the output)
  S1  Game time for ISK before November 2008: no series. Game time codes were traded for ISK
      through the forums, not the market, so the market history archive has no price. Months
      before 2008-11 carry no ISK price and no dollars-per-billion value.
  S2  2008-11 to 2017-05-08: PLEX is item type 29668, one unit = 30 days.
  S3  From 2017-05-09: PLEX is item type 44992; 500 units = 30 days. Prices are multiplied by
      500 to stay comparable. (A November 2025 store sale priced a month at 400 PLEX; this series
      keeps 500, the standing rate, so it overstates the ISK cost of a month during that sale.)
  S4  Venue: The Forge region until the global PLEX market (region 19000001) carries more volume,
      from mid-2025.
  S5  Dollar price of 500 PLEX (or one old PLEX), LIST price, from data/ledgers/prices.csv:
      17.495 until 2017-05-08 (34.99 for two; seen 2009-02 and 2015-06, assumed between);
      19.99 until 2022-05-16; 24.99 until 2025-07-24; 25.00 after. Bulk packs and sales are
      cheaper, so dollars per billion ISK is an upper bound for anyone buying two or more.
  S6  Subscription, one month, list, from data/ledgers/prices.csv: 12.95 at launch (last seen
      2003-08-11); 14.95 (first seen 2004-02-29) until 2022-05-16; 19.99 until 2025-07; 20.00
      after (inferred from sale posts). The date of the first rise is unknown within
      2003-09..2004-02; those months are carried at 14.95 and flagged.
  S7  Real dollars: nominal price times CPI of the latest month available, divided by CPI of
      the month. Months with no CPI value published use the nearest earlier month.
  S8  Players: eve-offline.net publishes one value per roughly ten-day bucket and does not say
      whether a bucket is a peak or an average; values track daily peaks. The monthly figure
      is the mean of the buckets that start in the month. Each account logged in counts once,
      and one person may run several accounts.
  S9  Money supply starts 2012-02 and destruction 2012-06 (CCP report data begins there).
"""
import csv
import glob
import json
import re
from collections import defaultdict
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RAW = ROOT / "data" / "raw" / "econ"
OUT = ROOT / "data" / "ledgers"

MONTHS = {m: i for i, m in enumerate(
    ["January", "February", "March", "April", "May", "June", "July", "August", "September",
     "October", "November", "December"], start=1)}


def load_cpi():
    cpi = {}
    for f in glob.glob(str(RAW / "bls_cpi_*.json")):
        for d in json.load(open(f))["Results"]["series"][0]["data"]:
            if d["periodName"] in MONTHS and d["value"] not in ("-", ""):
                cpi[f"{d['year']}-{MONTHS[d['periodName']]:02d}"] = float(d["value"])
    return cpi


def load_players():
    html = (RAW / "eve_offline_history.html").read_text(encoding="utf-8", errors="replace")
    block = html[html.find("fulldata"):].split("]])")[0]
    by_month = defaultdict(list)
    for ts, v in re.findall(r"\[(\d{12,13}),([\d.]+)\]", block):
        if float(v) <= 0:
            continue
        d = datetime.fromtimestamp(int(ts) / 1000, tz=timezone.utc)
        by_month[f"{d.year}-{d.month:02d}"].append(float(v))
    peaks = re.findall(r"text : '(\d{4}) high concurrent players - ([\d,]+)'", html)
    record = re.search(r"all-time high player record - ([\d,]+)", html)
    return by_month, peaks, record.group(1) if record else ""


def subscription(month):
    if month < "2003-09":
        return 12.95  # last seen 2003-08-11
    if month < "2022-06":
        return 14.95  # first seen 2004-02-29; change to 19.99 took effect 2022-05-17
    if month < "2025-08":
        return 19.99
    return 20.0  # .99 endings dropped 2025-07-25; 20 is inferred from later sale posts


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    cpi = load_cpi()
    players, peaks, record = load_players()
    macro = {r["month"]: r for r in csv.DictReader(open(ROOT / "data" / "derived" / "macro_monthly.csv"))}
    latest_cpi_month = max(cpi)
    base = cpi[latest_cpi_month]

    months = []
    y, m = 2003, 5
    last = max(max(macro), max(players))
    while f"{y}-{m:02d}" <= last:
        months.append(f"{y}-{m:02d}")
        m += 1
        if m == 13:
            y, m = y + 1, 1

    cols = ["month", "players_bucket_mean", "subscription_usd_list", "cpi_u", "subscription_usd_real",
            "isk_for_30_days_m", "plex_obs_date", "plex_venue_region", "usd_list_per_30_days_of_plex",
            "usd_per_bn_isk_list_upper_bound", "money_supply_t_isk", "money_supply_usd_m_list",
            "destroyed_t_isk", "destroyed_days_with_data", "destroyed_usd_m_list", "isk_velocity", "flags"]
    with (OUT / "economy_monthly.csv").open("w", newline="") as f:
        w = csv.writer(f, quoting=csv.QUOTE_ALL)
        w.writerow(cols)
        last_cpi = None
        for mo in months:
            r = macro.get(mo, {})
            flags = []
            c = cpi.get(mo)
            if c is None:
                c = last_cpi
                if c is not None:
                    flags.append("S7 cpi carried forward")
            last_cpi = c
            sub = subscription(mo)
            if "2003-09" <= mo <= "2004-02":
                flags.append("S6 price rose from 12.95 to 14.95 on an unknown date in this window; carried at 14.95")
            if mo >= "2025-08":
                flags.append("S6 20.00 inferred")
            if mo == "2022-05":
                flags.append("S6 price changed on the 17th; month carried at old price")
            if not r.get("isk_per_500_plex_m"):
                flags.append("S1 no ISK price of game time" if mo < "2008-11" else "no PLEX observation")
            elif r["plex_obs_date"] < "2017-05-09":
                flags.append("S2 old PLEX item" + ("; S5 dollar price assumed between observations" if "2009-03" <= mo <= "2015-05" else ""))
            else:
                flags.append("S3 new PLEX item x500")
            if r.get("plex_region") == "19000001":
                flags.append("S4 global PLEX market")
            p = players.get(mo)
            w.writerow([
                mo,
                f"{sum(p) / len(p):.0f}" if p else "",
                f"{sub:.2f}",
                f"{c:.3f}" if c else "",
                f"{sub * base / c:.2f}" if c else "",
                r.get("isk_per_500_plex_m", ""),
                r.get("plex_obs_date", ""),
                r.get("plex_region", ""),
                r.get("usd_list_per_500_plex", ""),
                r.get("usd_per_bn_isk_list_upper_bound", ""),
                r.get("money_supply_t_isk", ""),
                r.get("money_supply_usd_m_list", ""),
                r.get("destroyed_t_isk", ""),
                r.get("destroyed_days_with_data", ""),
                r.get("destroyed_usd_m_list", ""),
                r.get("isk_velocity", ""),
                "; ".join(flags),
            ])
    with (OUT / "players_yearly_peak.csv").open("w", newline="") as f:
        w = csv.writer(f, quoting=csv.QUOTE_ALL)
        w.writerow(["year", "peak_concurrent_players", "url", "source_type", "notes"])
        for yr, n in peaks:
            w.writerow([yr, n.replace(",", ""), "https://eve-offline.net/?server=TRANQUILITY&history=1", "data",
                        "third-party tracker annotation; all-time record on the page: " + record])
    print(len(months), "months; real dollars are", latest_cpi_month, "dollars; yearly peaks:", len(peaks))


if __name__ == "__main__":
    main()
