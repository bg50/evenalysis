# evenalysis

Research on the economy of EVE Online, 2003 to 2026, and a long-form article built from it: **"Who Owns a Spaceship?"**

The article asks how the game's operator has decided, case by case, when taking another player's assets is play and when it is a wrong.

## Status: draft, not verified

`article/index.html` is a first full draft. An independent pass re-opened all 90 cited sources (`data/ledgers/verification.csv`): every quote matched, and 21 sentences that said more than their source were reworded. The rewording and the computed chart figures have not yet been independently checked. Treat every figure as provisional until the banner at the top of the page is removed.

## What is here

| Path | Contents |
|---|---|
| `article/index.html` | The article: one self-contained page, no network requests. Add `#sheet` to the address to see every chart state at once |
| `article/template.html`, `article/build.py` | Prose and chart code, and the script that joins them to the ledgers |
| `data/ledgers/` | Hand-built ledgers: rules, enforcement, events, commercialization, prices, law, and the monthly economy series |
| `data/derived/` | Computed series, including the same-corporation kill sample |
| `data/DATA_DICTIONARY.md` | Every file and column |
| `scripts/` | Scripts that fetch and build the series |

Raw downloads (`data/raw/`) are not in the repository. They can be rebuilt from the URLs in the scripts and ledgers.

## Reading the numbers

- ISK values of thefts are claims. The ledger names who made each one.
- Dollar figures are equivalences at the list price of PLEX in the month, an upper bound, not cash.
- Players are referred to by character name only.
- Where two things happen close together and no document links them, no cause is claimed.

## Rebuild

```
python3 scripts/fetch_plex.py
python3 scripts/build_series.py
python3 scripts/build_economy.py
python3 article/build.py
```

EVE Online is a trademark of its operator. This project is independent and not affiliated with it.
