"""Lane H: assemble the article as one self-contained HTML page.

    python3 article/build.py

Inputs
  article/template.html      prose, layout, chart code
  data/ledgers/*.csv         the ledgers (every source card on the page is one ledger row)
  data/derived/same_corp_kills_yearly.csv

Outputs
  article/index.html                 the page; no network requests
  data/ledgers/events_valued.csv     events with a dollar equivalent at the month's PLEX rate

How citations work
  In the template a cited phrase is <span class="a" data-s="enf:ENF-066">phrase</span>.
  The prefix names the ledger (enf, ev, com, law, rule, data) and the rest is the row id.
  The build fails if a cited row does not exist. A quote is shown only when the row is
  marked quote_verified=yes. "Not yet known" and "Correction" cards are written in the
  template as data-open="..." and data-fix="...".
"""
import csv
import html
import json
import re
import sys
from pathlib import Path
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parent.parent
LED = ROOT / "data" / "ledgers"
HERE = Path(__file__).resolve().parent


def rows(name):
    with (LED / name).open(encoding="utf-8") as f:
        return list(csv.DictReader(f))


def num(s):
    try:
        return float(s)
    except (TypeError, ValueError):
        return None


def isk_range(s):
    """'800-850' -> (800, 850); '100 (first day)' -> (100, 100); '' -> None."""
    m = re.match(r"\s*([\d.]+)(?:\s*-\s*([\d.]+))?", s or "")
    if not m:
        return None
    lo = float(m.group(1))
    hi = float(m.group(2)) if m.group(2) else lo
    return lo, hi


def publisher(url):
    host = urlparse(url).netloc.lower().replace("www.", "")
    names = {
        "eveonline.com": "EVE Online news", "eve-online.com": "EVE Online site",
        "support.eveonline.com": "EVE Online help centre", "forums-archive.eveonline.com": "EVE Online forums",
        "forums.eveonline.com": "EVE Online forums", "community.eveonline.com": "EVE Online site",
        "secure.eveonline.com": "EVE Online store", "reddit.com": "Reddit, read through the Arctic Shift archive",
        "guinnessworldrecords.com": "Guinness World Records", "pcgamer.com": "PC Gamer", "engadget.com": "Engadget",
        "pcgamesn.com": "PCGamesN", "ibtimes.co.uk": "IBTimes UK", "tentonhammer.com": "Ten Ton Hammer",
        "techradar.com": "TechRadar", "massivelyop.com": "Massively Overpowered", "mein-mmo.de": "Mein-MMO",
        "dart.fss.or.kr": "Pearl Abyss filing, Korean regulator", "evefrontier.com": "EVE Frontier terms of service",
        "caselaw.nationalarchives.gov.uk": "National Archives case law", "supremecourt.uk": "UK Supreme Court",
        "gutenberg.org": "Project Gutenberg",
    }
    return names.get(host, host)


def main():
    econ = rows("economy_monthly.csv")
    events = rows("events.csv")
    enf = rows("enforcement.csv")
    com = rows("commercialization.csv")
    law = rows("law.csv")
    rules = rows("rules.csv")

    rate = {r["month"]: num(r["usd_per_bn_isk_list_upper_bound"]) for r in econ}
    supply = {r["month"]: num(r["money_supply_t_isk"]) for r in econ}

    # ---- events with a dollar equivalent --------------------------------------------------
    ev_out = []
    for r in events:
        rng = isk_range(r["isk_bn"])
        mo = r["date"][:7]
        rt = rate.get(mo)
        lo = hi = usd_lo = usd_hi = share = None
        if rng:
            lo, hi = rng
            if rt:
                usd_lo, usd_hi = lo * rt, hi * rt
            if supply.get(mo):
                share = (lo + hi) / 2 * 1e9 / (supply[mo] * 1e12) * 100
        ev_out.append({
            "id": r["event_id"], "date": r["date"], "precision": r["date_precision"], "name": r["name"],
            "type": r["type"], "isk_lo": lo, "isk_hi": hi, "estimator": r["isk_estimator"],
            "rate": rt, "usd_lo": usd_lo, "usd_hi": usd_hi, "share": share,
            "response": r["operator_response"], "mechanism": r["mechanism"],
        })
    with (LED / "events_valued.csv").open("w", newline="", encoding="utf-8") as f:
        w = csv.writer(f, quoting=csv.QUOTE_ALL)
        w.writerow(["event_id", "date", "name", "isk_bn_low", "isk_bn_high", "isk_estimator",
                    "usd_per_bn_isk_list_upper_bound", "usd_equivalent_low", "usd_equivalent_high",
                    "share_of_money_supply_pct", "notes"])
        for e in ev_out:
            note = ""
            if e["isk_lo"] is None:
                note = "no ISK figure in the events ledger"
            elif e["rate"] is None:
                note = "no PLEX price for the month (series starts 2008-11): no dollar equivalent"
            w.writerow([e["id"], e["date"], e["name"],
                        "" if e["isk_lo"] is None else f"{e['isk_lo']:g}",
                        "" if e["isk_hi"] is None else f"{e['isk_hi']:g}", e["estimator"],
                        "" if e["rate"] is None else f"{e['rate']:.2f}",
                        "" if e["usd_lo"] is None else f"{e['usd_lo']:.0f}",
                        "" if e["usd_hi"] is None else f"{e['usd_hi']:.0f}",
                        "" if e["share"] is None else f"{e['share']:.3f}", note])

    # ---- same-corporation kills -----------------------------------------------------------
    ff = []
    with (ROOT / "data" / "derived" / "same_corp_kills_yearly.csv").open() as f:
        for r in csv.DictReader(f):
            if r["band"] in ("High Sec", "Null Sec (Sov)"):
                ff.append({"year": int(r["year"]), "band": r["band"], "n": int(r["pvp_kills_hull_100m"]),
                           "k": int(r["same_corp_all_hull_100m"]), "rate": num(r["same_corp_all_hull_100m_per_10k"]),
                           "days": int(r["days_sampled"])})

    data = {
        "econ": [{"m": r["month"], "players": num(r["players_bucket_mean"]), "subN": num(r["subscription_usd_list"]),
                  "subR": num(r["subscription_usd_real"]), "isk30": num(r["isk_for_30_days_m"]),
                  "usdbn": num(r["usd_per_bn_isk_list_upper_bound"]), "ms": num(r["money_supply_t_isk"]),
                  "msusd": num(r["money_supply_usd_m_list"])} for r in econ],
        "events": ev_out,
        "enf": [{"id": r["ruling_id"], "date": r["date"], "action": r["action_type"], "conduct": r["conduct_type"],
                 "did": r["what_operator_did"]} for r in enf],
        "com": [{"id": r["item_id"], "date": r["date"], "cat": r["category"], "what": r["what_changed"],
                 "conv": r["convertibility_effect"].split(" ")[0].strip().upper()} for r in com],
        "rules": [{"id": r["rule_id"], "date": r["change_date"], "topic": r["topic"], "doc": r["document"],
                   "sum": r["change_summary"], "base": r["notes"].startswith("BASELINE") or r["notes"].startswith("NON-CHANGE")}
                  for r in rules],
        "ff": ff,
    }

    # ---- source cards ---------------------------------------------------------------------
    def card(label, date, r, url=None, archive=None):
        q = r["quote"] if r.get("quote_verified") == "yes" else ""
        return {"label": label, "date": date, "quote": q, "url": url or r.get("url", ""),
                "archive": archive if archive is not None else r.get("archive_url", "")}

    cards = {}
    for r in enf:
        who = r["operator_name_at_date"] + (", " + r["staff_handle"] if r["staff_handle"] else "")
        if r["source_type"] == "press":
            who = publisher(r["url"]) + " (press; no operator text found)"
        cards["enf:" + r["ruling_id"]] = card(who, r["source_date"] or r["date"], r)
    for r in events:
        cards["ev:" + r["event_id"]] = card(publisher(r["url"]), r["source_date"] or r["date"], r)
    for r in com:
        cards["com:" + r["item_id"]] = card(publisher(r["url"]), r["source_date"] or r["date"], r)
    for r in law:
        cards["law:" + r["item_id"]] = card(r["title"] + (", " + r["citation"].split(";")[0][:60] if r["citation"] else ""),
                                            r["source_date"] or r["date"], r)
    for r in rules:
        cards["rule:" + r["rule_id"]] = card(r["document"], r["change_date"], r,
                                             url=r["url"] or r["archive_url"], archive=r["archive_url"])
    datacards = {
        "data:plex": ("PLEX price: daily market history on or near the 15th of each month, EVE Ref archive of the "
                      "operator's market data. Built by scripts/fetch_plex.py.", "https://data.everef.net/market-history/"),
        "data:mer": ("Money supply and destruction: the operator's Monthly Economic Report data files "
                     "(January 2019, September 2023, October 2026). Built by scripts/build_series.py.",
                     "https://www.eveonline.com/news/t/monthly-economic-report"),
        "data:cpi": ("US consumer prices: Bureau of Labor Statistics, CPI-U all items, series CUUR0000SA0.",
                     "https://www.bls.gov/cpi/"),
        "data:players": ("Players online: eve-offline.net, a third-party tracker. One value per ten days; it counts "
                         "accounts logged in, not people.", "https://eve-offline.net/?server=TRANQUILITY&history=1"),
        "data:kills": ("Kill records: EVE Ref archive of public kill reports, every 15th day from January 2008, 459 days. "
                       "Built by scripts/same_corp_kills.py.", "https://data.everef.net/killmails/"),
        "data:valued": ("Dollar equivalents: ISK figure from the events ledger times the PLEX-implied rate for that "
                        "month. data/ledgers/events_valued.csv.", ""),
    }
    for k, (text, url) in datacards.items():
        cards[k] = {"label": text, "date": "", "quote": "", "url": url, "archive": "", "data": True}

    tpl = (HERE / "template.html").read_text(encoding="utf-8")
    cited = re.findall(r'data-s="([^"]+)"', tpl)
    missing = sorted({c for c in cited if c not in cards})
    if missing:
        sys.exit("cited rows not in any ledger: " + ", ".join(missing))
    used = {c: cards[c] for c in cited}

    changes = [r for r in data["rules"] if not r["base"]]
    counts = {
        "{{N_RULES}}": len(changes),
        "{{N_CASH}}": sum(r["topic"] in ("rmt", "gambling", "transfer_sale", "character_transfer") for r in changes),
        "{{N_TAKE}}": sum(r["topic"] in ("scam", "impersonation") for r in changes),
    }
    for k, v in counts.items():
        tpl = tpl.replace(k, str(v))
    out = tpl.replace("/*__DATA__*/null", json.dumps(data, separators=(",", ":"), ensure_ascii=False).replace("</", "<\\/"))
    out = out.replace("/*__CARDS__*/null", json.dumps(used, separators=(",", ":"), ensure_ascii=False).replace("</", "<\\/"))
    if "—" in out:
        sys.exit("em dash found in output")
    (HERE / "index.html").write_text(out, encoding="utf-8")

    text = re.sub(r"<(script|style)[\s\S]*?</\1>", " ", tpl)
    body = re.search(r"<article[\s\S]*</article>", text)
    words = len(re.sub(r"<[^>]+>", " ", html.unescape(body.group(0) if body else text)).split())
    print(f"index.html written: {len(out) / 1024:.0f} KB, about {words} words in the article, "
          f"{len(cited)} citations to {len(used)} ledger rows, "
          f"{len(re.findall('data-open=', tpl))} not-yet-known cards, {len(re.findall('data-fix=', tpl))} correction cards")


if __name__ == "__main__":
    main()
