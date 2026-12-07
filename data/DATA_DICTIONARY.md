# Data dictionary

Everything the article "Who Owns a Spaceship?" rests on. Ledgers are hand-built from sources, one row per rule, ruling, event or price. Series are computed by the scripts in `scripts/`. Shared rules for ledgers are in `ledgers/CONVENTIONS.md`.

## Columns every ledger shares

| Column | Meaning |
|---|---|
| `date_precision` | `day`, `month`, `year` or `bracket` (the event falls between two known dates) |
| `url` | The source as first published |
| `archive_url` | Internet Archive copy, where one exists; empty does not mean none exists |
| `source_date` | The date the source itself carries |
| `quote` | Under 15 words, copied from the retrieved text |
| `quote_verified` | `yes` only if a script matched the quote against saved raw text in `raw/sources/<lane>/` |
| `source_type` | `operator`, `staff_post`, `court`, `data`, `press`, `player` or `scholar` |
| `notes` | Caveats. `NOT YET KNOWN` and `CORRECTION-CANDIDATE` mark open items |

## ledgers/rules.csv (57 rows)

Rule text recovered from archived copies of the operator's policy pages. 29 baseline rows (earliest recovered text of a clause) and 28 change or status rows.

| Column | Meaning |
|---|---|
| `rule_id` | `A-<document>-<nnn>` |
| `document` | Licence agreement, rules of conduct, reimbursement policy, naming policy, help-centre articles |
| `topic` | ownership, value_of_time, transfer_sale, character_transfer, impersonation, scam, rmt (real-money trading), gambling, botting, harassment, reimbursement, exploit, entity, other |
| `change_date` | The document's own stated date where it has one, else the first capture showing the change |
| `snapshot_before_ts`, `snapshot_after_ts` | Internet Archive capture timestamps bracketing the change |
| `before_text`, `after_text` | The clause before and after; `[...]` marks an omission |
| `change_summary` | One sentence, in this project's words |
| `announcement_url` | The operator's announcement, if found |

Limits: captures were bisected by content, so a change reverted between two matching captures is missed. No captures exist between January 2012 and March 2013. No document gives a reason for a change.

## ledgers/enforcement.csv (135 rows)

Public rulings and statements by the operator, June 2003 to October 2026. 130 from the operator's own posts, 5 from press where no operator text was found. Private rulings on support tickets are not visible and not included.

| Column | Meaning |
|---|---|
| `ruling_id` | `ENF-nnn` |
| `operator_name_at_date` | CCP hf. until 6 May 2026, Fenris Creations after |
| `staff_handle` | The posting name, as published |
| `action_type` | allowed_statement, refusal_to_act, ban, confiscation, exploit_notice, internal_discipline, reimbursement, reversal, policy_clarification, security_report |
| `conduct_type` | scam, insider_theft, impersonation, rmt, gambling, exploit, botting, hacking, developer_misconduct, harassment, out_of_game_threat, other |
| `target`, `accounts_affected` | Who and how many, as stated |
| `isk_value_bn`, `isk_value_estimator` | ISK in billions and who gave the figure |
| `what_operator_did`, `stated_reason` | In this project's words |
| `linked_event`, `linked_rule` | Cross-references to the other ledgers |

The article groups `action_type` into four classes: lets the loss stand (allowed_statement, refusal_to_act); punishes (ban, confiscation, exploit_notice, internal_discipline); restores (reimbursement, reversal); states policy (policy_clarification, security_report). That grouping is this project's.

## ledgers/events.csv (28 rows) and ledgers/events_valued.csv

Thefts, scams, betrayals, espionage, sabotage and battles, 2005 to 2026.

| Column | Meaning |
|---|---|
| `event_id` | `Ennn` |
| `type` | heist, scam, betrayal, espionage, sabotage, battle |
| `actors`, `victim_group` | Character and group names only |
| `mechanism` | How it was done, one sentence |
| `isk_bn`, `isk_estimator` | The ISK claimed, in billions, and who claimed it. A range is written `lo-hi`. These are claims |
| `usd_reported`, `usd_reporter` | A dollar figure a source printed, and who |
| `code_permitted`, `contract_forbade`, `custom_objection` | The three-law classification: did the software allow it, did the rules forbid it, did players object |
| `operator_response`, `operator_response_source_url` | allowed, punished, reversed, none_known. `none_known` means no record was found, not that it was approved |

`events_valued.csv` is written by `article/build.py`: `isk_bn_low`, `isk_bn_high`, `usd_per_bn_isk_list_upper_bound` (the month's rate from the economy ledger), `usd_equivalent_low`, `usd_equivalent_high`, `share_of_money_supply_pct`. Events before November 2008 have no rate and no dollar equivalent.

## ledgers/commercialization.csv (51 rows) and ledgers/prices.csv (71 rows)

How the game is sold and owned.

| Column | Meaning |
|---|---|
| `item_id` | `Ennn` (separate numbering from events) |
| `category` | subscription, game_time_code, plex, cash_shop, skill_trading, raffle, free_to_play, ownership, funding, layoffs, other_title |
| `what_changed` | One sentence |
| `convertibility_effect` | `MORE`, `LESS` or `neither`, followed by the reason. This project's classification of whether the change made it easier or harder to turn money into tradable game assets |
| `usd_before`, `usd_after` | Prices, where the change is a price |

`prices.csv`: `effective_date`, `product`, `quantity`, `usd_price`, `is_sale`, `sale_end_date`. One row per dated list or sale price. Two rows carry no quote: one inferred price and one marked not yet known.

## ledgers/law.csv (30 rows)

Cases, statutes, regulation, scholarship and political theory.

| Column | Meaning |
|---|---|
| `item_id` | `<jurisdiction>-<short name>` |
| `kind` | case, statute, regulation, report, scholarship, theory |
| `holding_or_argument` | What it decided or argued |
| `treats_virtual_goods_as` | Property, service, licence and so on |
| `what_it_said_about_operator_terms` | Whether the operator's contract was treated as settling the question |
| `limits` | What it does not decide |
| `relevance_to_eve` | This project's application, labelled as such |

## ledgers/economy_monthly.csv (283 months, May 2003 to November 2026)

Built by `scripts/build_economy.py`. Splices S1 to S9 are documented at the top of that script and flagged row by row.

| Column | Unit and source |
|---|---|
| `month` | YYYY-MM |
| `players_bucket_mean` | Accounts logged in, mean of roughly ten-day values, eve-offline.net. Counts accounts, not people |
| `subscription_usd_list` | List price of one month, US dollars, from `prices.csv` |
| `cpi_u` | US CPI-U, all items, not seasonally adjusted (BLS series CUUR0000SA0) |
| `subscription_usd_real` | Subscription in dollars of the latest CPI month (October 2026) |
| `isk_for_30_days_m` | Millions of ISK to buy 30 days of game time on the in-game market: one PLEX until May 2017, 500 PLEX after |
| `plex_obs_date`, `plex_venue_region` | The day observed (on or near the 15th) and the market region (10000002 The Forge; 19000001 global PLEX market) |
| `usd_list_per_30_days_of_plex` | List price in dollars of the PLEX in the previous column |
| `usd_per_bn_isk_list_upper_bound` | Dollars per billion ISK implied by the two columns above. An upper bound: bulk packs and sales are cheaper. An equivalence, not a cash value: the rules allow dollars to become ISK and forbid the reverse |
| `money_supply_t_isk` | Trillions of ISK in all wallets at month end, from the operator's economic reports. Excludes ships, structures and goods. Starts February 2012 |
| `money_supply_usd_m_list` | The same, in millions of dollars at the month's rate |
| `destroyed_t_isk`, `destroyed_days_with_data` | Value of ships and goods destroyed in the month, trillions of ISK, and how many days the operator's file covers. Starts June 2012 |
| `destroyed_usd_m_list` | The same, in millions of dollars |
| `isk_velocity` | As published by the operator, from 2017 |
| `flags` | Which splices and assumptions apply to the row |

`ledgers/players_yearly_peak.csv`: yearly record of concurrent players as annotated by the same tracker.

## derived/

| File | Built by | Holds |
|---|---|---|
| `macro_monthly.csv` | `scripts/build_series.py` | Money supply, destruction, PLEX price and dollar rate by month; input to the economy ledger |
| `incidents_valued.csv` | `scripts/build_series.py` | An earlier hand-entered casebook (`data/incidents.csv`), superseded by `ledgers/events.csv`. Several of its dollar figures failed sourcing; do not cite it |
| `same_corp_kills_sample.csv` | `scripts/same_corp_kills.py` | One row per sampled day and security band: kills between players, and kills where every attacker was in the victim's corporation |
| `same_corp_kills_yearly.csv` | same | Yearly sums and rates per 10,000 kills. `same_corp_all_hull_100m_per_10k` is the series charted. It measures violent betrayal by proxy and also counts duels, tests and accidents. It does not measure theft or spying |

## raw/ (not in git)

Downloads the scripts and agents fetched: the operator's economic report archives, PLEX market rows, CPI, the player tracker page, and the raw text of every quoted source under `raw/sources/<lane>/`. Reproducible from the URLs in the scripts and ledgers.

## ledgers/verification.csv

Written by the independent verification pass: one row per claim the article cites (90) plus uncited factual sentences it found (13), with the source re-opened and a verdict of PASS, FAIL or UNVERIFIED. It records the article as it stood before the fixes it prompted.
