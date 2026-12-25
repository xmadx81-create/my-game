# PII Masker for Datasets

Mask personal data in any Apify dataset before it goes to an LLM, a vendor, a shared spreadsheet or a public demo. Point it at a dataset ID (or paste rows) and get a masked copy plus a report of what was found where.

**Detected types** (rule-based, with checksum validation where one exists):

| Type | Example in | Example out (mask mode) |
|---|---|---|
| Email | `jane.doe@example.com` | `j***.***@example.com` |
| Phone (international) | `+1 415 555 0134` | `+1 *** *** 0134` |
| Payment card (Luhn-valid only) | `4111 1111 1111 1111` | `**** **** **** 1111` |
| IBAN | `DE89 3704 0044 0532 0130 00` | `DE** ...` |
| IPv4 | `203.0.113.42` | `203.0.*.*` |
| US SSN, Brazil CPF, China resident ID, Korean RRN | national ID formats | partly masked |
| Names, addresses | fields such as `name`, `fullName`, `customer`, `contact.firstName`, `address`, `street` | `J*** ***`, `221B ***` |

**Nested fields are scanned too.** `{"contact": {"email": "..."}}` and arrays inside rows are checked, and the original structure is kept.

## Three modes

- **Mask** keeps a hint of the value (last digits, email domain).
- **Hash** replaces each value with a stable token (`h_3f9a...`): the same email always gets the same token, so joins and deduplication still work. Set a private **salt** so tokens cannot be reversed by guessing.
- **Redact** replaces values with `[REDACTED:EMAIL]`, `[REDACTED:PHONE]`, ...

No LLM and no external calls. Original values are never written to the report.

## Typical uses

- Before sending scraped leads, reviews or support tickets to an LLM.
- Before sharing a dataset with a contractor, client or vendor.
- Building demo or test data from real exports.

## Run it after another Actor automatically

1. Open your scraper Actor and go to **Integrations**.
2. Add an **Actor** integration that runs **PII Masker for Datasets** when a run succeeds.
3. Set the input to `{"datasetId": "{{resource.defaultDatasetId}}", "mode": "hash"}`.

## Input

| Field | What it does |
|---|---|
| `datasetId` | Dataset to mask |
| `data` / `csvText` | Or paste rows (JSON array) or CSV, TSV, JSON or JSONL text |
| `mode` | `mask`, `hash` or `redact` |
| `types` | Which PII types to look for (empty = all) |
| `salt` | Secret salt for hash mode |
| `maskChar` | Mask character (default `*`) |
| `columns` | Force a type for a field, e.g. `{"contact.handle": "name"}` (dot paths for nested fields) |
| `scanNested` | Scan inside nested objects and arrays (default on) |
| `maxRows` | Upper limit of rows to read (default 100,000, maximum 200,000) |

## Output

- **Default dataset**: the masked rows, in the original structure.
- **Key-value store, `OUTPUT` record**: rows affected, findings by type and by field, masked samples, and the settings used.

## Pricing

Pay per event: you are charged per input row scanned (`row-scanned`), at the price shown on this page. If you set a maximum cost per run, the Actor processes only as many rows as that budget allows and says so in the report.

## Notes and limits

- A field named just `name` is treated as a person's name. If your data uses `name` for products, untick **Names** in PII types. Fields such as `productName`, `companyName` or `storeName` are not treated as people.
- Detection is rule-based, not a legal guarantee. Review `findingsByColumn` in the report, and use `columns` to force types for fields with unusual names.
- Up to 200,000 rows per run.

Questions or a format that is missed? Open an issue on this page.
