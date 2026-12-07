"""Betrayal-frequency proxy: kills where the killer and the victim share a corporation.

Source: https://data.everef.net/killmails/ (third-party archive of public
killmails, one tar.bz2 of JSON files per day, 2007-12 onward).

Sampling: every 15th day from 2008-01-05. A stride of 15 rotates through the
days of the week, so no weekday is over-represented. Each archive is
downloaded into memory, counted, and discarded; only counts are stored.

A kill is counted when
  * the victim has a character (so not a structure) and is in a PLAYER
    corporation (NPC corporations, ids 1,000,000 to 1,999,999, are excluded
    because thousands of unrelated new players share them), and
  * at least one attacker is a player character other than the victim.

Measures per day and security band
  pvp_kills              all kills meeting the conditions above
  same_corp_final        the final blow came from a member of the victim's corp
  same_corp_all          every player attacker was in the victim's corp
  same_alliance_final    final blow from another corp in the victim's alliance
  pvp_kills_hull_100m    pvp_kills where the victim's ship hull is worth at
                         least 100 million ISK
  same_corp_all_hull_100m  same_corp_all restricted to those ships

Hull value is CCP's mean item value from the October 2026 report
(static_type_values.csv), applied to every year. It ranks hulls; it is not the
price at the time. The filter exists because most same-corp kills are of
capsules, shuttles and corvettes (in CCP's October 2026 kill data, 10% of
losses under 1 million ISK were same-corp), which points to players killing
their own alternate characters, not to betrayal.

What this does and does not measure
  * It is a proxy for violent betrayal ("awoxing"), not for theft or
    espionage, which leave no killmail.
  * It also counts duels between corp mates, ship tests, accidents and
    insurance or loot arrangements. same_corp_all removes fleet accidents
    where a friend's stray shot lands alongside enemy fire, but not the rest.
  * Archive coverage of early years depends on what players submitted to
    public killboards, so counts before roughly 2012 are incomplete. Use the
    rate (share of pvp_kills), not the count, to compare years.
  * In high security space a corp could switch off friendly fire from
    2015-02-17, which removes most of the opportunity there.

Output: data/derived/same_corp_kills_sample.csv (one row per day and band)
        data/derived/same_corp_kills_yearly.csv
Re-running skips days already in the sample file.
"""
import bz2
import csv
import io
import json
import sys
import tarfile
import urllib.error
import urllib.request
import zipfile
from collections import defaultdict
from datetime import date, timedelta
from multiprocessing import Pool
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "data" / "derived"
SAMPLE = OUT / "same_corp_kills_sample.csv"
YEARLY = OUT / "same_corp_kills_yearly.csv"
MER_ZIP = ROOT / "data" / "raw" / "mer" / "MER_202610.zip"
URL = "https://data.everef.net/killmails/{y}/killmails-{y}-{m:02d}-{d:02d}.tar.bz2"
FIELDS = ["date", "band", "pvp_kills", "same_corp_final", "same_corp_all", "same_alliance_final",
          "pvp_kills_hull_100m", "same_corp_all_hull_100m"]
HULL_MIN = 100e6
START, STRIDE = date(2008, 1, 5), 15

_BANDS = None
_VALUES = None


def hull_values():
    global _VALUES
    if _VALUES is None:
        _VALUES = {}
        with zipfile.ZipFile(MER_ZIP) as z, z.open("data/static_type_values.csv") as f:
            for r in csv.DictReader(io.TextIOWrapper(f, "utf-8")):
                try:
                    _VALUES[int(r["type_id"])] = float(r["mean_isk_value"] or 0)
                except ValueError:
                    pass
    return _VALUES


def bands():
    global _BANDS
    if _BANDS is None:
        _BANDS = {}
        with zipfile.ZipFile(MER_ZIP) as z, z.open("data/static_solarsystems.csv") as f:
            for r in csv.DictReader(io.TextIOWrapper(f, "utf-8")):
                _BANDS[int(r["solarsystem_id"])] = r["solarsystem_metagroup"]
    return _BANDS


def is_npc_corp(cid):
    return cid is None or 1_000_000 <= cid < 2_000_000


def count_day(d):
    url = URL.format(y=d.year, m=d.month, d=d.day)
    req = urllib.request.Request(url, headers={"User-Agent": "research-script"})
    try:
        with urllib.request.urlopen(req, timeout=300) as resp:
            raw = resp.read()
    except urllib.error.HTTPError as e:
        if e.code == 404:
            return d, None
        raise
    lookup = bands()
    values = hull_values()
    counts = defaultdict(lambda: [0, 0, 0, 0, 0, 0])
    with tarfile.open(fileobj=io.BytesIO(bz2.decompress(raw)), mode="r:") as tar:
        for member in tar:
            if not member.isfile():
                continue
            try:
                km = json.load(tar.extractfile(member))
            except (ValueError, TypeError):
                continue
            victim = km.get("victim") or {}
            v_char, v_corp, v_all = victim.get("character_id"), victim.get("corporation_id"), victim.get("alliance_id")
            if v_char is None or is_npc_corp(v_corp):
                continue
            players = [a for a in km.get("attackers") or [] if a.get("character_id") and a.get("character_id") != v_char]
            if not players:
                continue
            band = lookup.get(km.get("solar_system_id"), "Other")
            c = counts[band]
            c[0] += 1
            final = next((a for a in players if a.get("final_blow")), None)
            if final is not None:
                if final.get("corporation_id") == v_corp:
                    c[1] += 1
                elif v_all and final.get("alliance_id") == v_all:
                    c[3] += 1
            big = values.get(victim.get("ship_type_id"), 0) >= HULL_MIN
            if big:
                c[4] += 1
            if all(a.get("corporation_id") == v_corp for a in players):
                c[2] += 1
                if big:
                    c[5] += 1
    return d, dict(counts)


def sample_days():
    d, today = START, date.today()
    while d < today - timedelta(days=3):
        yield d
        d += timedelta(days=STRIDE)


def write_yearly():
    agg = defaultdict(lambda: [0, 0, 0, 0, 0, 0, set()])
    with SAMPLE.open() as f:
        for r in csv.DictReader(f):
            for key in ((r["date"][:4], r["band"]), (r["date"][:4], "All")):
                a = agg[key]
                for i, k in enumerate(FIELDS[2:]):
                    a[i] += int(r[k])
                a[6].add(r["date"])
    with YEARLY.open("w", newline="") as f:
        w = csv.writer(f)
        w.writerow(["year", "band", "days_sampled", "pvp_kills", "same_corp_final", "same_corp_all",
                    "same_alliance_final", "pvp_kills_hull_100m", "same_corp_all_hull_100m",
                    "same_corp_final_per_10k", "same_corp_all_per_10k", "same_alliance_final_per_10k",
                    "same_corp_all_hull_100m_per_10k"])
        for (year, band), a in sorted(agg.items()):
            n = a[0]
            rate = lambda x: f"{x / n * 1e4:.1f}" if n else ""
            big = f"{a[5] / a[4] * 1e4:.1f}" if a[4] else ""
            w.writerow([year, band, len(a[6]), n, a[1], a[2], a[3], a[4], a[5],
                        rate(a[1]), rate(a[2]), rate(a[3]), big])


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    done = set()
    if SAMPLE.exists():
        with SAMPLE.open() as f:
            done = {r["date"] for r in csv.DictReader(f)}
    todo = [d for d in sample_days() if d.isoformat() not in done]
    new_file = not SAMPLE.exists()
    with SAMPLE.open("a", newline="") as f:
        w = csv.writer(f)
        if new_file:
            w.writerow(FIELDS)
        with Pool(4) as pool:
            for d, counts in pool.imap_unordered(count_day, todo):
                if counts is None:
                    print(d, "missing", file=sys.stderr)
                    continue
                if not counts:
                    w.writerow([d.isoformat(), "All bands empty", 0, 0, 0, 0, 0, 0])
                for band, c in sorted(counts.items()):
                    w.writerow([d.isoformat(), band] + c)
                f.flush()
                print(d, sum(c[0] for c in counts.values()), file=sys.stderr)
    write_yearly()


if __name__ == "__main__":
    main()
