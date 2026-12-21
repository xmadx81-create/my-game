---
description: Check extracted receipts or invoices (PASS / REVIEW / FAIL with reasons)
argument-hint: "[file path or pasted JSON]"
---

Check the receipts or invoices in $ARGUMENTS with the `check_receipts` tool from Tidy Data Desk.

- If a file path is given, read it. If it is CSV, turn each row into one document object (keep the column names as field names).
- If raw OCR text is available for a document, pass it as `sourceText`.
- Up to 20 documents per call; split bigger batches.
- Report: counts first, then a table of documents that are not PASS (id, verdict, main reason, expected vs actual). Do not change any numbers yourself.
