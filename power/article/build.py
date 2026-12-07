"""Assemble "Where the Lines Cross" as one self-contained HTML page.

    python3 power/article/build.py

Inputs
  power/article/style.css.html   shared page style (copied from the EVE article)
  power/article/body.html        header, prose, figures, end matter
  power/article/lib_head.js      chart helpers
  power/article/charts.js        the charts
  power/article/lib_tail.js      scroll wiring and source cards
  power/data/ledgers/*.csv       the ledgers; every ledger row has a unique id
  power/data/ledgers/verification.csv   optional: id,status,note from the verification lane

Output
  power/article/index.html       the page; no network requests

How citations work
  In body.html a cited phrase is <span class="a" data-s="E-012">phrase</span>. In charts.js a
  plotted value is V("E-012"). Both name a ledger row id. The build fails if a row does not exist.
  A row the verification lane marked "fail" may not be cited: the build fails and names it.
  A quote is shown on a card only when verification marked the row "pass".
"""
import csv
import html
import json
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
LED = HERE.parent / "data" / "ledgers"


def num(s):
    try:
        return float(str(s).replace(",", ""))
    except (TypeError, ValueError):
        return None


def main():
    rows = {}
    counts = {}
    for f in sorted(LED.glob("*.csv")):
        with f.open(encoding="utf-8-sig", newline="") as fh:
            n = 0
            for r in csv.DictReader(fh):
                rid = (r.get("id") or "").strip()
                if not rid:
                    continue
                if rid in rows:
                    sys.exit(f"duplicate ledger id {rid} in {f.name}")
                r["_file"] = f.name
                rows[rid] = r
                n += 1
            counts[f.name] = n

    ver = {}
    for vf in sorted((LED.parent / "verification").glob("*.csv")):
        with vf.open(encoding="utf-8-sig", newline="") as fh:
            for r in csv.DictReader(fh):
                if r.get("id"):
                    ver[r["id"].strip()] = ((r.get("status") or "").strip().lower(), r.get("note", ""))

    body = (HERE / "body.html").read_text(encoding="utf-8")
    charts = (HERE / "charts_lib.js").read_text(encoding="utf-8") + "\n" + (HERE / "charts.js").read_text(encoding="utf-8")
    cited = set(re.findall(r'data-s="([^"]+)"', body)) | set(re.findall(r'\bV[LH]?\(\s*"([^"]+)"', charts)) \
        | set(re.findall(r'\bR\(\s*"([^"]+)"', charts))
    # ids written as string literals in the charts, and the id families the charts build in loops
    cited |= {m for m in re.findall(r'"((?:A1|A2V|A2D|B1|B2|C|D|E|F1|F2)-?\d{3})"', charts) if m in rows}
    fam = [r"A2V0(0[1-9]|[1-4]\d|50)$", r"B2-0(3[3-9]|4\d|5[0-4])$", r"E-0(0[1-8]|19|2\d)$", r"E-06[2-6]$"]
    cited |= {k for k in rows if any(re.match(f, k) for f in fam)}
    missing = sorted(c for c in cited if c not in rows)
    if missing:
        sys.exit("cited rows not in any ledger: " + ", ".join(missing))
    failed = sorted(c for c in cited if ver.get(c, ("",))[0] == "fail")
    if failed:
        sys.exit("cited rows that FAILED verification: " + ", ".join(failed))

    def compact(r, full):
        o = {"f": r["_file"], "lo": num(r.get("low")), "b": num(r.get("base") if "base" in r else r.get("number")),
             "hi": num(r.get("high")), "u": r.get("unit") or r.get("number_unit") or "",
             "lab": r.get("label", ""), "src": r.get("source", ""), "st": r.get("source_type", ""),
             "url": r.get("url", ""), "pd": r.get("pub_date", ""), "vin": r.get("vintage", ""),
             "reg": r.get("region", ""), "y": r.get("year", ""), "m": r.get("metric") or r.get("rule") or "",
             "v": ver.get(r["id"].strip(), ("unchecked",))[0]}
        if o["v"] == "pass" and r.get("quote"):
            o["q"] = r["quote"]
        if full:
            o["sum"] = r.get("summary", "")
        return o

    cards = {c: compact(rows[c], False) for c in cited}
    policy = [dict(compact(r, True), id=k, it=r.get("intervention_type", ""), ef=r.get("effect", ""),
                   status=r.get("status", ""), date=r.get("date", ""))
              for k, r in rows.items() if r["_file"].startswith("policy")]

    total = sum(counts.values())
    npass = sum(1 for c in cited if cards[c]["v"] == "pass")
    subs = {
        "{{N_ROWS}}": f"{total:,}", "{{N_CITED}}": str(len(cited)), "{{N_PASS}}": str(npass),
        "{{N_UNCHECKED}}": str(sum(1 for c in cited if cards[c]["v"] not in ("pass", "partial"))),
        "{{N_PARTIAL}}": str(sum(1 for c in cited if cards[c]["v"] == "partial")),
        "{{LEDGER_TABLE}}": "".join(
            f"<tr><td><code>power/data/ledgers/{html.escape(k)}</code></td><td>{v}</td></tr>" for k, v in counts.items()),
    }
    for k, v in subs.items():
        body = body.replace(k, v)


    # ---- verification report ----
    order = {"fail": 0, "partial": 1, "unchecked": 2, "pass": 3}
    allv = {k: ver.get(k, ("unchecked", "")) for k in rows}
    tally = {}
    for k, (st, _) in allv.items():
        st = st if st in order else "unchecked"
        tally[st] = tally.get(st, 0) + 1
    lines = ["# Verification report", "",
             "Independent pass (lane G): each source was re-opened without relying on the research lanes' notes. "
             "`pass` = number and date confirmed in the source opened; `partial` = partly confirmed, or confirmed only in a secondary source; "
             "`fail` = contradicted; `unchecked` = not reached or source would not open. The build refuses to cite a failed row.", "",
             f"All ledger rows ({len(rows)}): " + ", ".join(f"{tally.get(s, 0)} {s}" for s in ("pass", "partial", "fail", "unchecked")) + ".", "",
             f"Rows cited on the page ({len(cited)}): {npass} pass, " + subs["{{N_PARTIAL}}"] + " partial, 0 fail, " + subs["{{N_UNCHECKED}}"] + " unchecked.", "",
             "## Every claim cited on the page", "", "| Row | Claim (region, year, metric) | Value | Label | Source | Result | Verifier note |", "|---|---|---|---|---|---|---|"]
    def cell(x):
        return str(x or "").replace("|", "/").replace("\n", " ")[:220]
    for c in sorted(cited, key=lambda k: (order.get(allv[k][0], 2), k)):
        r = rows[c]
        valtxt = "/".join(x for x in (r.get("low", ""), r.get("base", r.get("number", "")), r.get("high", "")) if x) + " " + (r.get("unit") or r.get("number_unit") or "")
        lines.append(f"| {c} | {cell(r.get('region'))} {cell(r.get('year'))} {cell(r.get('metric') or r.get('rule'))} | {cell(valtxt)} | {cell(r.get('label'))} | [{cell(r.get('source'))[:80]}]({r.get('url', '')}) | {allv[c][0] or 'unchecked'} | {cell(allv[c][1])} |")
    lines += ["", "## Rows not cited that were not a clean pass", "", "| Row | Result | Verifier note |", "|---|---|---|"]
    for k in sorted(rows):
        if k not in cited and allv[k][0] in ("partial", "fail") and allv[k][1]:
            lines.append(f"| {k} | {allv[k][0]} | {cell(allv[k][1])} |")
    (HERE.parent / "VERIFICATION.md").write_text("\n".join(lines) + "\n", encoding="utf-8")

    js = lambda o: json.dumps(o, separators=(",", ":"), ensure_ascii=False).replace("</", "<\\/")
    out = ("<!DOCTYPE html>\n<html lang=\"en\">\n<head>\n<meta charset=\"utf-8\">\n"
           "<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">\n"
           "<title>Where the Lines Cross</title>\n"
           "<meta name=\"claude:search\" content=\"Where the Lines Cross: a long-form, chart-led explainer on US power supply, demand and wholesale prices by grid, 2025 to 2030. Readers scroll through numbered chapters with stepped charts, arithmetic tables, a policy grid and a closing answer table, and open source cards behind highlighted phrases. Black-on-white newspaper-style data article covering PJM, ERCOT, MISO, CAISO and other regions. Draft research input, not advice.\">\n"
           + (HERE / "style.css.html").read_text(encoding="utf-8")
           + (HERE / "extra.css.html").read_text(encoding="utf-8")
           + "</head>\n<body>\n" + body + "\n<div class=\"tip\" id=\"tip\"></div>\n<script>\n"
           + "const CARDS = " + js(cards) + ";\nconst POLICY = " + js(policy) + ";\n"
           + (HERE / "lib_head.js").read_text(encoding="utf-8") + "\n" + charts + "\n"
           + (HERE / "lib_tail.js").read_text(encoding="utf-8") + "\n</script>\n</body>\n</html>\n")
    if "—" in out:
        sys.exit("em dash found in output")
    (HERE / "index.html").write_text(out, encoding="utf-8")

    art = re.search(r"<article[\s\S]*</article>", body)
    words = len(re.sub(r"<[^>]+>", " ", html.unescape(art.group(0) if art else body)).split())
    wc = lambda t: len(re.sub(r"<[^>]+>", " ", html.unescape(t)).split())
    aside = sum(wc(x) for x in re.findall(r'<div class="tbl[\s\S]*?</table>', art.group(0))) + sum(wc(x) for x in re.findall(r'<div class="fig-f">[\s\S]*?</div>', art.group(0)))
    print(f"  of which tables and chart footnotes: about {aside}; prose, chart steps and case lists: about {words - aside}")
    print(f"index.html written: {len(out) / 1024:.0f} KB, about {words} words, {len(cited)} cited rows "
          f"of {total} ledger rows ({npass} verified pass), "
          f"{len(re.findall('data-open=', body))} not-yet-known cards, {len(re.findall('data-fix=', body))} correction cards")


if __name__ == "__main__":
    main()
