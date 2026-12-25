# Dataset Merge, Dedup & Normalize — Only New Items

Merge the results of one or more Actor runs, remove duplicates, keep only the rows you have not seen before, and normalise messy values, all in one step. **You pay only for rows in the result. Duplicates and already-seen rows are free.**

## What it does

1. **Merge** any number of datasets (`datasetIds`), plus pasted JSON rows or CSV if you like.
2. **Deduplicate** across all of them: on the whole row, or on key fields you choose (for example `url`, `email` or `productId`). The first occurrence wins.
3. **Only new items** (optional): remembers what it delivered in earlier runs and returns only new rows. This suits daily or hourly scheduled scrapes where you want just the new listings, jobs, reviews or leads.
4. **Normalise** values on the way:
   - dates to `YYYY-MM-DD` (`Dec 3, 2026`, `2026.12.03`, `20261203` ...)
   - prices and numbers to real numbers (`$1,200.50`, `₩3,000`, `(15)`, `12%`)
   - emails trimmed and lowercased (invalid ones reported); phones and booleans standardised
   - null markers (`N/A`, `null`, `-`) to empty values
   - extra spaces, invisible characters and full-width text cleaned up
5. **Report**: rows read per dataset, duplicates and empty rows removed, already-seen rows skipped, fixes by type, before/after samples and data issues.

Nested objects and arrays are kept as they are. Deterministic rules only: no LLM, no external calls, and your data stays in your Apify account.

## Typical setups

**Only new items after every scheduled scrape**

1. Schedule your scraper.
2. In the scraper's **Integrations**, add an **Actor** integration that runs this Actor when a run succeeds.
3. Set its input to:
   `{"datasetId": "{{resource.defaultDatasetId}}", "dedupeKeys": ["url"], "onlyNewItems": true, "memoryKey": "my-scraper"}`

Each run then delivers only listings it has not delivered before, and you pay only for those.

**Merge several runs into one clean list**

`{"datasetIds": ["<run 1 dataset>", "<run 2 dataset>", "<run 3 dataset>"], "dedupeKeys": ["email"]}`

## Input

| Field | What it does |
|---|---|
| `datasetIds` | Datasets to merge, in order |
| `datasetId` | One more dataset (handy in integrations: `{{resource.defaultDatasetId}}`) |
| `data` / `csvText` | Or paste rows (JSON array) or CSV, TSV, JSON or JSONL text |
| `dedupe`, `dedupeKeys` | Remove duplicates on all fields, or only on these key fields |
| `onlyNewItems` | Return only rows not delivered in earlier runs |
| `memoryKey` | Separate memory per source or schedule (default `default`) |
| `resetMemory` | Forget earlier runs for this memory name |
| `dropEmptyRows`, `dropEmptyColumns` | Drop fully empty rows or fields |
| `normalizeHeaders` | Keep field names, or convert them to `snake_case` |
| `standardizeDates` / `Numbers` / `Emails` / `Phones` / `Booleans` | Switch each fix on or off |
| `nullValues` | Your own list of values to treat as empty |
| `maxRows` | Upper limit of rows read across all inputs (default 100,000, maximum 200,000) |

## Output

- **Default dataset**: the merged, deduplicated, normalised (and, if enabled, new-only) rows.
- **Key-value store, `OUTPUT` record**: the report.
- **Memory** for "only new items" is kept in your account, in the key-value store `tidy-data-desk-memory` (one record per memory name). It stores short fingerprints of rows, not the rows themselves.

## Pricing

Pay per event: **one `row-output` event per row in the result.** Rows removed as duplicates, empty rows and already-seen rows are not charged. If you set a maximum cost per run, the Actor delivers as many rows as the budget allows, says so in the report, and keeps the rest as new for the next run.

## Notes and limits

- With "only new items", rows are matched on `dedupeKeys` (after normalisation), or on the whole row if no key fields are set. Use stable keys such as `url` or an ID, because prices and timestamps change between runs.
- When `normalizeHeaders` is `snake`, write `dedupeKeys` in their snake_case form.
- Ambiguous dates such as `03/12/2026` are read as US-style month/day (March 12). Days above 12 (`25/12/2026`) are read as day/month.
- Up to 200,000 rows read per run. The memory keeps up to 2,000,000 fingerprints per memory name.

Questions or a value format that is not handled well? Open an issue on this page.
