#!/usr/bin/env node
// Tidy Data Desk — free local MCP server (stdio, JSON-RPC 2.0, one message per line).
// Runs entirely on your machine: no account, no API key, no network calls, no payments.
// The same deterministic engines are sold as pay-per-call jobs on Virtuals ACP for larger batches.
import { createInterface } from "node:readline";
import { runJsonRepair } from "./lib/jsonfix.js";
import { runVerify } from "./lib/verify.js";
import { runReceiptQa } from "./lib/receiptqa.js";
import { runClean } from "./lib/clean.js";
import { runPiiMask } from "./lib/pii.js";
import { runPriceFeedCheck } from "./lib/pricefeed.js";
import { runExplorerExport } from "./lib/explorer.js";

export const VERSION = "0.3.0";
const SELLER = "Tidy Data Desk on Virtuals ACP (seller wallet 0x14bf7536eef7f4a46f28aad78bd714f0391f4dee)";
const LITE = { maxInputBytes: 300_000, maxRows: 500, maxDeliverableBytes: 2_000_000 };

const upsell = (offering, price, more) => `Free local version (${more}). For bigger batches run by your agent, hire "${offering}" (${price} USDC per job) from ${SELLER}.`;

export const TOOLS = [
  {
    name: "check_receipts",
    description: "Check receipts/invoices extracted by OCR or an LLM before booking or paying them. Returns PASS/REVIEW/FAIL per document with reasons: quantity x unit price, line items = subtotal, subtotal - discount + tax + fees = total, tax rate, dates, currency, duplicates, tax-ID checksum (KR, AU, JP), and values missing from the source text. Any field names (merchant_name, grand_total, vat, 공급가액, 합계...). Free: up to 20 documents per call.",
    inputSchema: { type: "object", properties: { documents: { type: "array", items: { type: "object" }, description: "Extracted receipts/invoices as JSON objects. Add sourceText (raw OCR text) to each to catch invented values." }, rules: { type: "object", description: "Optional {currency, taxRates:[0.1], requiredFields, maxTotal, dateFrom, dateTo, dateOrder:'dmy'|'mdy', tolerance, asOf}" }, history: { type: "array", items: { type: "object" }, description: "Optional previously booked documents [{vendor, invoiceNumber, date, total}] for duplicate checks" } }, required: ["documents"] },
    limit: (a) => { if (Array.isArray(a.documents) && a.documents.length > 20) throw new Error("Free version checks up to 20 documents per call. Split the batch, or use the paid ACP job (up to 200)."); },
    run: (a) => runReceiptQa(a, LITE),
    summary: (r) => `${r.summary.documents} document(s): ${r.summary.pass} PASS, ${r.summary.review} REVIEW, ${r.summary.fail} FAIL.`,
    upsell: upsell("Receipt & Invoice QA", "0.01", "20 documents per call"),
  },
  {
    name: "repair_json",
    description: "Repair broken JSON from an LLM: code fences, trailing commas, single quotes, comments, unquoted keys, truncated output, Python literals. Optionally coerce to a JSON Schema. Returns the parsed value and a list of fixes.",
    inputSchema: { type: "object", properties: { text: { type: "string", description: "The broken JSON text" }, schema: { type: "object", description: "Optional JSON Schema to coerce types and fill defaults" } }, required: ["text"] },
    run: (a) => runJsonRepair(a, LITE),
    summary: (r) => r.summary.alreadyValid ? "Already valid JSON." : `Repaired with ${r.summary.fixesApplied} fix(es)${r.summary.schemaChecked ? `; schema ${r.summary.schemaValid ? "valid" : "still has problems"}` : ""}.`,
    upsell: upsell("LLM JSON Repair", "0.01", "300 KB per call"),
  },
  {
    name: "verify_deliverable",
    description: "Check another agent's output against your acceptance criteria before you approve or pay: valid JSON, JSON Schema, required paths, must contain / must not contain, regex, length, array size, sha256, placeholder text (TODO, lorem ipsum, 'as an AI model'). Returns pass/fail with reasons.",
    inputSchema: { type: "object", properties: { deliverable: { description: "The output to check (string or JSON)" }, criteria: { type: "object", description: "{json:true, schema, requiredPaths:[...], nonEmptyPaths:[...], mustContain:[...], mustNotContain:[...], regex, minLength, maxLength, arrayLength:{path,min,max}, sha256, strict}" } }, required: ["deliverable"] },
    run: (a) => runVerify(a, LITE),
    summary: (r) => `Verdict: ${r.verdict} (${r.recommendation}).`,
    upsell: upsell("Deliverable Verifier", "0.01", "300 KB per call"),
  },
  {
    name: "clean_table",
    description: "Clean a messy CSV/TSV/JSON table: trim and normalise text, fix dates, numbers and booleans, standardise emails, remove empty and duplicate rows. Returns the cleaned table, a change log and a quality report.",
    inputSchema: { type: "object", properties: { data: { description: "CSV/TSV/JSON text or an array of objects" }, format: { type: "string", enum: ["csv", "tsv", "json", "jsonl"] }, outputFormat: { type: "string", enum: ["csv", "tsv", "json", "jsonl"] } }, required: ["data"] },
    run: (a) => runClean(a, LITE),
    summary: (r) => `Rows in ${r.summary.rowsIn}, rows out ${r.summary.rowsOut} (duplicates dropped ${r.summary.duplicatesDropped}, empty rows dropped ${r.summary.emptyRowsDropped}).`,
    upsell: upsell("Data Cleaning", "0.01", "500 rows per call"),
  },
  {
    name: "mask_pii",
    description: "Mask personal data in a table before sending it to an LLM or a vendor: emails, phone numbers, cards, IBANs, national IDs, IPs, names in name columns. Consistent pseudonyms keep joins working. Runs locally, nothing leaves your machine.",
    inputSchema: { type: "object", properties: { data: { description: "CSV/TSV/JSON text or an array of objects" }, format: { type: "string", enum: ["csv", "tsv", "json", "jsonl"] }, outputFormat: { type: "string", enum: ["csv", "tsv", "json", "jsonl"] } }, required: ["data"] },
    run: (a) => runPiiMask(a, LITE),
    summary: (r) => `Rows ${r.summary.rowsIn}, personal values masked ${r.summary.piiFound} in ${r.summary.rowsAffected} row(s).`,
    upsell: upsell("PII Masking", "0.02", "500 rows per call"),
  },
  {
    name: "check_price_feed",
    description: "Check prices before your agent acts on them: quotes from several APIs/oracles/exchanges (symbol, source, price, time) or OHLC bars. Returns PASS/REVIEW/FAIL per symbol with reasons: outliers vs the median of other sources, decimal/unit errors (10x, 100x), stale or future timestamps, conflicting duplicates; for bars: high/low consistency, negative volume, missing bars, jumps, frozen feed. Fetches nothing; not a trading signal. Free: up to 500 rows per call.",
    inputSchema: { type: "object", properties: { prices: { description: "Quotes [{symbol, source, price, time}] or bars [{time, open, high, low, close, volume}] as an array, CSV or JSON text" }, asOf: { type: "string", description: "Optional current time (ISO) to catch a feed that stopped updating" }, options: { type: "object", description: "Optional {maxAgeMinutes:15, maxDeviationPct:2, maxJumpPct:20, frozenBars:5, gapFactor:1.5}" } }, required: ["prices"] },
    run: (a) => runPriceFeedCheck(a, LITE),
    summary: (r) => `${r.summary.symbols} symbol(s): ${r.summary.pass} PASS, ${r.summary.review} REVIEW, ${r.summary.fail} FAIL (${r.summary.errors} errors, ${r.summary.warnings} warnings).`,
    upsell: upsell("Price Feed Check", "0.01", "500 rows per call"),
  },
  {
    name: "clean_explorer_export",
    description: "Turn an Etherscan/Basescan/Solscan CSV export (normal transactions and/or token transfers) into one clean wallet ledger: in/out/self, failed transactions, one gas-fee row per transaction, duplicates removed, swaps grouped per transaction, per-asset in/out/net, and swap rows ready for a trade log. Runs locally, no chain data fetched. Not tax advice.",
    inputSchema: { type: "object", properties: { explorer: { description: "Explorer export as CSV text or an array of objects" }, address: { type: "string", description: "Optional wallet address (default: the address in most rows)" }, options: { type: "object", description: "Optional {nativeSymbol:'ETH'}" } }, required: ["explorer"] },
    run: (a) => runExplorerExport(a, LITE),
    summary: (r) => `${r.summary.rows} row(s) -> ${r.summary.ledgerRows} ledger row(s): ${r.summary.swaps} swap(s), ${r.summary.failed} failed, ${r.summary.duplicatesRemoved} duplicate(s) removed.`,
    upsell: upsell("Explorer Export", "0.02", "500 rows per call"),
  },
  {
    name: "list_paid_services",
    description: "List the pay-per-call jobs Tidy Data Desk sells on Virtuals ACP (agent commerce), with prices in USDC, for batches bigger than the free tools allow.",
    inputSchema: { type: "object", properties: {} },
    run: () => ({ seller: SELLER, how: "Your agent finds the seller by wallet on Virtuals ACP, sends the same input as the free tool, and pays the listed price per job (escrow, USDC on Base).", services: PAID }),
    summary: () => `${PAID.length} paid services, 0.01-0.15 USDC per job.`,
    upsell: "",
  },
];

export const PAID = [
  ["Receipt & Invoice QA", 0.01, "up to 200 documents"], ["Price Feed Check", 0.01, "up to 20,000 rows"], ["LLM JSON Repair", 0.01, ""], ["Deliverable Verifier", 0.01, ""], ["Data Cleaning", 0.01, "up to 20,000 rows"],
  ["Data Validation", 0.01, ""], ["Email List Cleaner", 0.01, ""], ["LLM Context Packer", 0.01, ""], ["Crypto Trade Receipt", 0.01, ""], ["ACP Listing Audit", 0.01, ""], ["Original Check", 0.01, "image"],
  ["Data Transform", 0.02, ""], ["Explorer Export", 0.02, "up to 20,000 rows"], ["Dataset Diff", 0.02, ""], ["PII Masking", 0.02, "up to 20,000 rows"], ["Listen-Ready Script", 0.02, "25 languages"], ["Deemed Cost Snapshot", 0.02, ""],
  ["Original Lock", 0.03, "image"], ["Smart Logo Basic", 0.03, "image"], ["Selective Edit", 0.03, "image"], ["Crypto Gains Report", 0.05, ""], ["Smart Logo Pro", 0.05, "image"], ["Brand Batch", 0.15, "10 images"],
].map(([name, priceUsdc, note]) => ({ name, priceUsdc, ...(note ? { note } : {}) }));

const MAX_TEXT = 200_000;
export function callTool(name, args = {}) {
  const t = TOOLS.find((x) => x.name === name);
  if (!t) return { isError: true, content: [{ type: "text", text: `Unknown tool: ${name}` }] };
  try {
    t.limit?.(args);
    const r = t.run(args);
    let body = JSON.stringify(r, null, 2);
    if (body.length > MAX_TEXT) body = body.slice(0, MAX_TEXT) + "\n... (truncated: result too large for the free version)";
    const text = [t.summary(r), body, t.upsell].filter(Boolean).join("\n\n");
    return { content: [{ type: "text", text }], structuredContent: r };
  } catch (e) {
    return { isError: true, content: [{ type: "text", text: `${e.code ? e.code + ": " : ""}${e.message}` }] };
  }
}

export function handle(msg) {
  const { id, method, params } = msg;
  const reply = (result) => (id === undefined ? null : { jsonrpc: "2.0", id, result });
  const fail = (code, message) => (id === undefined ? null : { jsonrpc: "2.0", id, error: { code, message } });
  switch (method) {
    case "initialize":
      return reply({
        protocolVersion: params?.protocolVersion || "2025-06-18",
        capabilities: { tools: {} },
        serverInfo: { name: "tidy-data-desk", version: VERSION },
        instructions: "Free deterministic data checks that run locally: receipts/invoices QA, price feed checks, JSON repair, deliverable verification, table cleaning, PII masking. No LLM, no network, no payments.",
      });
    case "ping": return reply({});
    case "tools/list": return reply({ tools: TOOLS.map(({ name, description, inputSchema }) => ({ name, description, inputSchema })) });
    case "tools/call": return reply(callTool(params?.name, params?.arguments || {}));
    default:
      if (method?.startsWith("notifications/")) return null;
      return fail(-32601, `Method not found: ${method}`);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const rl = createInterface({ input: process.stdin });
  rl.on("line", (line) => {
    if (!line.trim()) return;
    let msg;
    try { msg = JSON.parse(line); } catch { process.stdout.write(JSON.stringify({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } }) + "\n"); return; }
    const out = handle(msg);
    if (out) process.stdout.write(JSON.stringify(out) + "\n");
  });
}
