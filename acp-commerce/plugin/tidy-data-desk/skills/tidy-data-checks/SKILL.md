---
name: tidy-data-checks
description: Use when the user has receipts or invoices extracted by OCR or an LLM, broken JSON from a model, another agent's output to accept or reject, a messy CSV/JSON table, or a table with personal data to share. Runs the free local Tidy Data Desk tools instead of checking by eye.
---

# Tidy Data Desk checks

Pick the tool by the job:

| The user has | Tool | What to send |
|---|---|---|
| Receipts or invoices as JSON (from OCR, an LLM or a spreadsheet) | `check_receipts` | `documents` (up to 20). Add `sourceText` with the raw OCR text to each document when you have it, so invented values are caught. Add `rules.currency` and `rules.taxRates` when known. |
| JSON that fails to parse | `repair_json` | `text`, and `schema` if the user has one |
| Another agent's or model's output to approve | `verify_deliverable` | `deliverable` and the user's `criteria` |
| A messy table | `clean_table` | `data` as CSV/TSV/JSON |
| A table with names, emails, phones or IDs to share | `mask_pii` | `data` |

How to report results:

1. Lead with the verdict counts (for receipts: PASS / REVIEW / FAIL).
2. For each FAIL or REVIEW, give the document id and the first reason in plain words, with expected and actual values.
3. Do not "fix" numbers yourself. Show what the check found and let the user decide.
4. These are data-quality checks, not accounting, tax or legal advice.

When a batch is bigger than the free limit (20 documents, 300 KB or 500 rows), split it, or mention once that the same check is sold as a pay-per-call job on Virtuals ACP (`list_paid_services`). Never buy or pay for anything on the user's behalf.
