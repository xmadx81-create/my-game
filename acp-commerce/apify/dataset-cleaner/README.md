# Dataset Cleaner & Deduplicator

Clean any Apify dataset right after scraping. Point it at a dataset ID (or paste rows) and get back a tidy dataset plus a quality report:

- **Text**: trims spaces, collapses repeated whitespace, removes invisible characters, normalises Unicode (full-width letters and digits, NFC).
- **Dates** to `YYYY-MM-DD`: `Dec 3, 2026`, `2026.12.03`, `20261203`, `3 Dec 2026` and more.
- **Numbers**: `$1,200.50`, `₩3,000`, `(15)`, `12%` become real numbers.
- **Emails** trimmed and lowercased; invalid ones are counted in the report.
- **Phone numbers** and **booleans** (`yes/no`, `Y/N`, `1/0`) standardised.
- **Null markers** (`N/A`, `null`, `-`, `none`, ...) become real empty values.
- **Duplicates removed**, across all fields or only the key fields you choose (for example `url` or `email`).
- **Empty rows** (and optionally empty fields) dropped.

Nested objects and arrays are kept as they are. Deterministic rules only: no LLM, no external calls, and your data never leaves Apify.

## Typical uses

- After a scraper run: remove duplicate listings and fix prices and dates before you export to a sheet or database.
- Before loading into an LLM or vector store: fewer, cleaner rows mean fewer tokens.
- Merging results from several runs: deduplicate on `url` to keep one row per page.

## Run it after another Actor automatically

1. Open your scraper Actor and go to **Integrations**.
2. Add an **Actor** integration that runs **Dataset Cleaner & Deduplicator** when a run succeeds.
3. Set the input to `{"datasetId": "{{resource.defaultDatasetId}}", "dedupeKeys": ["url"]}`.

Each scraper run is then cleaned automatically, and the cleaned rows land in this Actor's default dataset.

## Input

| Field | What it does |
|---|---|
| `datasetId` | Dataset to clean, for example the default dataset of a scraper run |
| `data` / `csvText` | Or paste rows (JSON array) or CSV, TSV, JSON or JSONL text |
| `dedupe`, `dedupeKeys` | Remove duplicates across all fields, or only on these key fields |
| `dropEmptyRows`, `dropEmptyColumns` | Drop fully empty rows or fields |
| `normalizeHeaders` | Keep field names, or convert them to `snake_case` |
| `standardizeDates` / `Numbers` / `Emails` / `Phones` / `Booleans` | Switch each fix on or off |
| `nullValues` | Your own list of values to treat as empty |
| `maxRows` | Upper limit of rows to read (default 100,000, maximum 200,000) |

## Output

- **Default dataset**: the cleaned rows.
- **Key-value store, `OUTPUT` record**: a report with row counts (in and out, duplicates and empty rows removed), the number of fixes by type, the detected type of each field, before/after samples of changed values, and issues such as invalid emails or dates.

## Pricing

Pay per event: you are charged per input row processed (`row-cleaned`), at the price shown on this page. If you set a maximum cost per run, the Actor processes only as many rows as that budget allows and says so in the report.

## Notes and limits

- Ambiguous dates such as `03/12/2026` are read as US-style month/day (March 12). Days above 12 (`25/12/2026`) are read as day/month.
- Up to 200,000 rows per run. For larger datasets, run it several times with `maxRows` on slices of the data.
- Rules are deterministic: the same input always gives the same output.

Questions or a field type that is not handled well? Open an issue on this page.
