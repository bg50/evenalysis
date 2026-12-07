# Data dictionary: "Where the Lines Cross"

Everything the article rests on. One row per number or rule. Built 7 December 2026 from public sources by nine research lanes; checked by an independent verification pass (`verification/`, summarised in `../VERIFICATION.md`). Draft: not reviewed by a human.

## Region codes

`PJM`, `ERCOT`, `MISO`, `CAISO`, `SPP`, `NYISO`, `ISONE`, `SE` (Southeast, regulated), `WEST` (non-CAISO West), `US`.

## Columns shared by the number ledgers

| Column | Meaning |
|---|---|
| `id` | Lane prefix and number. Unique across all ledgers. This is what the page cites |
| `region`, `year` | Region code; the year the value applies to. For capacity auctions, the year the delivery year starts (2028 = 2028/29) |
| `metric` | What is measured. In `shape.csv` it is `<condition>:<quantity>` |
| `low`, `base`, `high` | The value. A single value sits in `base`. Some rows use `low`/`high` for two related values (summer and winter, two editions); the `notes` say so |
| `unit` | Unit and, for money, the dollar basis |
| `label` | `fact` (read from a source), `inference` (arithmetic on facts, shown in `notes`), `assumption` (a choice, or a figure seen only in a search summary) |
| `source`, `source_type`, `url`, `pub_date` | The document, its kind (`press` and `industry` are marked), where it is, when it was published |
| `vintage` | Which edition of a forecast or dataset |
| `quote` | Under 15 words copied from the source. Shown on the page only if the row passed verification |
| `notes` | Caveats, arithmetic, and whether the source was opened or only seen in a search summary |

## Ledgers

| File | Prefix | Contents |
|---|---|---|
| `ledgers/demand_chain.csv` | `A1` | Chip revenue to US grid load, one assumption per step, 2024 to 2030; cross-checks (LBNL, IEA, EPRI, EIA); connected and contracted load by utility; siting shares |
| `ledgers/forecast_vintages.csv` | `A2V` | Operator peak and energy forecasts by edition, and actual peaks |
| `ledgers/demand.csv` | `A2D` | Peak and energy by region and year, low/base/high; large-load queues; operator haircuts; forecast misses |
| `ledgers/supply.csv` | `B1` | Fleet by fuel, retirements (planned, actual, delayed, federally ordered), additions (actual, planned, queued), restarts and uprates |
| `ledgers/supply_firm.csv` | `B2` | Interconnection queues and completion rates, accreditation ratings, reserve margins, auction shortfalls, turbine backlogs, transmission dates, flexibility and on-site generation |
| `ledgers/cost.csv` | `C` | Gas prices and the stable-fuel assumption, heat rates, marginal cost by technology, carbon prices, build costs, cost of new entry, levelized costs |
| `ledgers/shape.csv` | `D` | Representative conditions for PJM, ERCOT, MISO and CAISO: real days and records, 2021 to 2026 |
| `ledgers/prices.csv` | `E` | Energy, capacity, all-in and forward prices by region, 2019 to 2026; caps, floors, shortfalls, PJM's uncapped simulations |
| `ledgers/policy_federal_pjm.csv` | `F1` | Federal and PJM actions |
| `ledgers/policy_regions.csv` | `F2` | State and regional actions outside PJM |

## Policy ledger columns

`id, region, date, year, rule, body, intervention_type, effect, status, summary, number, number_unit, source, source_type, url, pub_date, quote, notes`

- `intervention_type`: `price_cap_collar`, `large_load_tariff`, `colocation_interconnection`, `byo_generation`, `retirement_delay`, `tax_credit`, `state_legislation`, `expedited_interconnection`, `cost_allocation`, `demand_flexibility`, `moratorium`, `other`.
- `effect`: `changes_price`, `changes_who_pays`, `changes_timeline` (the main one; others in `notes`).
- `status`: `in_force`, `ordered`, `proposed`, `pending`, `rejected`, `expired`.

## Verification files

`verification/*.csv`: `id, status, note`. `pass`, `partial`, `fail`, `unchecked`. The build refuses to cite a `fail`.

## Known limits

- Many rows, above all policy rows, were first written from search summaries. Their `notes` say so and their label is often `assumption`.
- `low`/`base`/`high` in `demand.csv` for ERCOT mix forecast editions; do not read them as one distribution.
- Peaks are on different bases across sources (operator, EIA hourly, net of demand response). The `notes` give the basis.
- Regional retirements and additions for 2027 to 2030 are missing.
