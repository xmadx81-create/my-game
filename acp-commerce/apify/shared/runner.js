// Shared Actor runner for Tidy Data Desk Apify Actors (Dataset Cleaner, PII Masker).
// Pure logic: the Apify SDK object is injected, so it can be tested without the platform.
// Deterministic engines, no LLM, no network calls except reading the input dataset you point to.
import { runClean } from "./clean.js";
import { runPiiMask } from "./pii.js";
import { loadTable, ServiceError } from "./common.js";
import { createHash } from "node:crypto";

export const LIMITS = { maxInputBytes: 200_000_000, maxRows: 200_000 };
// clean: charged per row in the result (duplicates and already-seen rows are free). mask: per row scanned.
export const EVENTS = { clean: "row-output", mask: "row-scanned" };
export const MEMORY_STORE = "tidy-data-desk-memory";
const MEMORY_MAX = 2_000_000;
const PAGE = 1000;

const intIn = (v, lo, hi, def) => (Number.isInteger(v) && v >= lo && v <= hi ? v : def);

/** Dataset IDs from `datasetIds` (array) and/or `datasetId` (string), in order, without repeats. */
export function datasetIdsOf(input) {
  const ids = [...(Array.isArray(input.datasetIds) ? input.datasetIds : []), input.datasetId]
    .filter((x) => typeof x === "string" && x.trim())
    .map((x) => x.trim());
  return [...new Set(ids)];
}

/** Read input rows from one or more datasets (merged in order), a JSON array, or CSV/JSON/JSONL text. */
export async function readRows(input, { openDataset, demoRows = null }) {
  const maxRows = intIn(input.maxRows, 1, LIMITS.maxRows, 100_000);
  const ids = datasetIdsOf(input);
  if (ids.length) {
    const rows = [];
    const perDataset = [];
    let total = 0;
    for (const id of ids) {
      const ds = await openDataset(id);
      let read = 0, dsTotal = null;
      // Read until a short page: the reported total can lag behind on a freshly written dataset.
      for (let offset = 0; rows.length < maxRows; offset += PAGE) {
        const limit = Math.min(PAGE, maxRows - rows.length);
        const page = await ds.getData({ offset, limit });
        if (Number.isFinite(page.total)) dsTotal = Math.max(dsTotal ?? 0, page.total);
        rows.push(...page.items);
        read += page.items.length;
        if (page.items.length < limit) break;
      }
      const dsCount = Math.max(dsTotal ?? 0, read);
      total += dsCount;
      perDataset.push({ datasetId: id, rowsRead: read, total: dsCount });
    }
    return { rows, source: ids.length > 1 ? "datasets" : "dataset", total, truncated: total > rows.length, perDataset };
  }
  let data = Array.isArray(input.data) && input.data.length ? input.data : typeof input.csvText === "string" && input.csvText.trim() ? input.csvText : null;
  if (data === null && demoRows) return { rows: demoRows, source: "demo", total: demoRows.length, truncated: false };
  if (data === null) throw new ServiceError("MISSING_INPUT", "Provide datasetIds / datasetId (e.g. the default dataset of another Actor run), data (array of objects) or csvText.");
  const { records } = loadTable(data, "auto", { ...LIMITS, maxRows: Infinity });
  return { rows: records.slice(0, maxRows), source: Array.isArray(data) ? "data" : "csvText", total: records.length, truncated: records.length > maxRows };
}

/** Identity of a cleaned row for "only new items": the key fields if given and present, else the whole row. */
export function rowKey(item, keys) {
  const canon = (v) => (v && typeof v === "object" ? JSON.stringify(sortKeys(v)) : JSON.stringify(v ?? null));
  const present = (keys || []).filter((k) => k in item);
  const basis = present.length ? present.map((k) => `${k}=${canon(item[k])}`).join("\u0001") : canon(item);
  return createHash("sha256").update(basis).digest("hex").slice(0, 20);
}
function sortKeys(v) {
  if (Array.isArray(v)) return v.map(sortKeys);
  if (v && typeof v === "object") return Object.fromEntries(Object.keys(v).sort().map((k) => [k, sortKeys(v[k])]));
  return v;
}
export const memoryRecordKey = (name) => "seen-" + (String(name || "default").replace(/[^a-zA-Z0-9_.-]/g, "_").slice(0, 200) || "default");

/** Flatten nested objects/arrays into dot paths so every leaf value can be scanned. */
export function flatten(obj, prefix = "", out = {}) {
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === "object" && !(v instanceof Date) && Object.keys(v).length) flatten(v, key, out);
    else out[key] = v;
  }
  return out;
}

/** Rebuild nesting from dot paths; numeric segments become array indexes when the original was an array. */
export function unflatten(flat, shape) {
  const out = Array.isArray(shape) ? [] : {};
  for (const [path, v] of Object.entries(flat)) {
    const parts = path.split(".");
    let cur = out, ref = shape;
    for (let i = 0; i < parts.length - 1; i++) {
      const p = parts[i];
      ref = ref?.[p];
      if (cur[p] === undefined) cur[p] = Array.isArray(ref) ? [] : {};
      cur = cur[p];
    }
    cur[parts[parts.length - 1]] = v;
  }
  return out;
}

export function cleanRows(rows, input = {}) {
  const std = {};
  for (const k of ["dates", "numbers", "emails", "phones", "booleans"]) {
    const flag = input[`standardize${k[0].toUpperCase()}${k.slice(1)}`];
    if (typeof flag === "boolean") std[k] = flag;
  }
  const options = {
    normalizeHeaders: input.normalizeHeaders === "snake" ? "snake" : "keep",
    dedupe: input.dedupe !== false,
    dedupeKeys: Array.isArray(input.dedupeKeys) && input.dedupeKeys.length ? input.dedupeKeys : null,
    dropEmptyRows: input.dropEmptyRows !== false,
    dropEmptyColumns: input.dropEmptyColumns === true,
    standardize: std,
    ...(Array.isArray(input.nullValues) ? { nullValues: input.nullValues } : {}),
  };
  const r = runClean({ data: rows, outputFormat: "json", options }, LIMITS);
  const { output, ...report } = r;
  return { items: JSON.parse(output.data), report };
}

export function maskRows(rows, input = {}) {
  const scanNested = input.scanNested !== false;
  const flat = scanNested ? rows.map((r) => flatten(r)) : rows;
  const options = {
    mode: ["mask", "hash", "redact"].includes(input.mode) ? input.mode : "mask",
    ...(Array.isArray(input.types) && input.types.length ? { types: input.types } : {}),
    ...(typeof input.maskChar === "string" && input.maskChar ? { maskChar: input.maskChar } : {}),
    ...(typeof input.salt === "string" ? { salt: input.salt } : {}),
    ...(input.columns && typeof input.columns === "object" ? { columns: input.columns } : {}),
  };
  const r = runPiiMask({ data: flat, outputFormat: "json", options }, LIMITS);
  const { output, ...report } = r;
  const masked = JSON.parse(output.data);
  const items = scanNested ? masked.map((m, i) => unflatten(m, rows[i])) : masked;
  return { items, report: { ...report, scanNested } };
}

/** Example rows used when a run gets no input at all (e.g. a plain API call or an automated health check). */
export const DEMO = {
  clean: [
    { title: " Blue Mug ", price: "$12.50", date: "Dec 3, 2026", email: "Sales@Shop.com ", url: "https://shop.example/mug" },
    { title: "Blue Mug", price: "12.5", date: "2026-12-03", email: "sales@shop.com", url: "https://shop.example/mug" },
    { title: "Green Plate", price: "N/A", date: "2026.12.04", email: "", url: "https://shop.example/plate" },
  ],
  mask: [
    { customer: "Jane Doe", email: "jane.doe@example.com", phone: "+1 415 555 0134", note: "call back +44 20 7946 0958" },
  ],
};

/** Full Actor run. `Actor` is the Apify SDK Actor class (or a compatible test double). */
export async function runActor(kind, Actor) {
  const eventName = EVENTS[kind];
  if (!eventName) throw new Error(`Unknown kind: ${kind}`);
  const input = (await Actor.getInput()) || {};
  const read = await readRows(input, { openDataset: (id) => Actor.openDataset(id), demoRows: DEMO[kind] });
  let rows = read.rows;
  const notes = [];
  const demo = read.source === "demo";
  if (demo) notes.push("No input was given, so the built-in example rows were processed (not charged). Provide datasetIds / datasetId, data or csvText to process your own data.");
  if (read.truncated) notes.push(`Input had ${read.total} rows; read the first ${rows.length} (maxRows).`);
  const budget = Actor.getChargingManager?.().calculateMaxEventChargeCountWithinLimit(eventName) ?? Infinity;
  const budgetNote = (n, of, what) => notes.push(`Your max cost per run allows ${n} ${what}; delivered the first ${n} of ${of}. Raise the limit to get all of them.`);

  if (kind === "mask" && rows.length > budget) {
    budgetNote(budget, rows.length, "rows");
    rows = rows.slice(0, budget);
  }
  if (!rows.length) {
    const report = { summary: { rowsIn: 0, rowsOut: 0 }, notes: [...notes, "No rows to process."] };
    await Actor.setValue("OUTPUT", report);
    return report;
  }

  let { items, report } = kind === "clean" ? cleanRows(rows, input) : maskRows(rows, input);
  let memory = null;
  if (kind === "clean") {
    const keys = Array.isArray(input.dedupeKeys) && input.dedupeKeys.length ? input.dedupeKeys : null;
    let seenSkipped = 0;
    if (input.onlyNewItems === true) {
      const store = await Actor.openKeyValueStore(MEMORY_STORE);
      const recordKey = memoryRecordKey(input.memoryKey);
      const prev = input.resetMemory === true ? [] : (await store.getValue(recordKey)) || [];
      const seen = new Set(prev);
      const before = items.length;
      items = items.filter((it) => !seen.has(rowKey(it, keys)));
      seenSkipped = before - items.length;
      memory = { store, recordKey, prev, keys, reset: input.resetMemory === true };
    }
    if (items.length > budget) {
      budgetNote(budget, items.length, "result rows");
      items = items.slice(0, budget);
    }
    report = { ...report, merge: { datasets: read.perDataset || [], rowsRead: rows.length }, onlyNewItems: input.onlyNewItems === true ? { skippedAlreadySeen: seenSkipped, newRows: items.length, memoryKey: memory.recordKey } : null };
  }

  for (let i = 0; i < items.length; i += PAGE) await Actor.pushData(items.slice(i, i + PAGE));
  const count = demo ? 0 : kind === "clean" ? items.length : rows.length;
  const charge = count ? await Actor.charge({ eventName, count }) : null;
  if (memory) {
    // Remember only what was delivered, so rows cut by the budget still count as new next time.
    const merged = [...new Set([...memory.prev, ...items.map((it) => rowKey(it, memory.keys))])];
    await memory.store.setValue(memory.recordKey, merged.slice(-MEMORY_MAX));
  }
  const full = { ...report, notes: [...notes, ...(report.notes || [])], source: read.source, charged: { eventName, count: charge?.chargedCount ?? count } };
  await Actor.setValue("OUTPUT", full);
  Actor.log?.info?.(`${kind}: ${rows.length} rows in, ${items.length} rows out`);
  return full;
}
