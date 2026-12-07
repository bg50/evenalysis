# Ledger conventions (shared by every research lane)

Files live in data/ledgers/. One CSV per lane, UTF-8, header row, every field
quoted, ISO dates (YYYY-MM-DD; use the first day when only month or year is
known and say so in date_precision: day | month | year | bracket).

Columns every ledger carries, last, in this order:
  url             where the source lives now (or lived)
  archive_url     an archive.org snapshot of that exact page, if one exists
  source_date     the date the source itself was published
  quote           verbatim, under 15 words, one per row
  quote_verified  yes = copied from raw page text you retrieved yourself
                  no  = from a tool summary, a search snippet, or memory
  source_type     operator | staff_post | court | data | press | player | scholar
  notes           caveats, conflicts between sources, who estimated a value

Rules
- Primary sources first (operator documents, dev blogs, staff forum posts,
  court opinions, raw data). Press only where no primary record exists.
- A value reported by a player is a claim: name the estimator.
- Character names only, unless a person is publicly identified in a
  professional capacity. No real-world identities.
- Company name correct for the date: CCP (CCP hf., trading as CCP Games) to
  May 2026; owned by Pearl Abyss from October 2018 to May 2026; Fenris
  Creations from 6 May 2026.
- Never record a cause inferred from timing. If a document links a rule to an
  event, cite it; otherwise write NOT YET KNOWN in the relevant field.
- Save the raw text of every source you quote under
  data/raw/sources/<lane>/ so the verification lane can re-open it.
