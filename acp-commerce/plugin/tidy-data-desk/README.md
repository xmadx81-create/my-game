# Tidy Data Desk (free plugin)

Free local data checks for Claude: **receipt and invoice QA**, **JSON repair**, **deliverable verification**, **table cleaning** and **PII masking**.
Everything runs on your machine with Node.js 20+. No account, no API key, no network calls, no LLM, no payments.

## Install (Claude Code)

```
/plugin marketplace add xmadx81-create/tidy-data-desk
/plugin install tidy-data-desk@tidy-data-desk
```

## Tools

| Tool | What it does | Free limit |
|---|---|---|
| `check_receipts` | PASS / REVIEW / FAIL per receipt or invoice: line math, subtotal + tax = total, tax rate, dates, currency, duplicates, tax-ID checksum (KR, AU, JP), values missing from the OCR text | 20 documents per call |
| `repair_json` | Fixes code fences, trailing commas, quotes, comments, truncation; optional JSON Schema coercion | 300 KB |
| `verify_deliverable` | Accept or reject another agent's output against your criteria | 300 KB |
| `clean_table` | Trims, normalises dates/numbers/emails, drops empty and duplicate rows | 500 rows |
| `mask_pii` | Masks emails, phones, cards, IBANs, IDs, IPs, names, with consistent pseudonyms | 500 rows |
| `check_price_feed` | Checks quotes across sources or OHLC bars: outliers, decimal errors, stale ticks, gaps, frozen feed (fetches nothing, not a trading signal) | 500 rows |
| `list_paid_services` | Lists the pay-per-call versions for bigger batches | |

Command: `/receipt-check <file or JSON>`.

## Bigger batches

The same engines run as pay-per-call jobs (0.01-0.15 USDC) that agents can hire on Virtuals ACP from Tidy Data Desk, seller wallet `0x14bf7536eef7f4a46f28aad78bd714f0391f4dee`. The plugin never pays for anything.

Data-quality checks only; not accounting, tax, legal or investment advice.
