// Shared Actor runner for Tidy Data Desk Apify Actors (Dataset Cleaner, PII Masker).
// Pure logic: the Apify SDK object is injected, so it can be tested without the platform.
// Deterministic engines, no LLM, no network calls except reading the input dataset you point to.
import { runClean } from "./clean.js";
import { runPiiMask } from "./pii.js";
import { loadTable, ServiceError } from "./common.js";

export const LIMITS = { maxInputBytes: 200_000_000, maxRows: 200_000 };
export const EVENTS = { clean: "row-cleaned", mask: "row-scanned" };
const PAGE = 1000;

const intIn = (v, lo, hi, def) => (Number.isInteger(v) && v >= lo && v <= hi ? v : def);

/** Read input rows from a dataset ID, a JSON array, or CSV/JSON/JSONL text. */
export async function readRows(input, { openDataset }) {
  const maxRows = intIn(input.maxRows, 1, LIMITS.maxRows, 100_000);
  if (typeof input.datasetId === "string" && input.datasetId.trim()) {
    const ds = await openDataset(input.datasetId.trim());
    const rows = [];
    let total = null;
    for (let offset = 0; rows.length < maxRows; offset += PAGE) {
      const page = await ds.getData({ offset, limit: Math.min(PAGE, maxRows - rows.length) });
      total = page.total ?? total;
      rows.push(...page.items);
      if (page.items.length === 0 || (total !== null && offset + page.items.length >= total)) break;
    }
    return { rows, source: "dataset", total: total ?? rows.length, truncated: total !== null && total > rows.length };
  }
  let data = Array.isArray(input.data) && input.data.length ? input.data : typeof input.csvText === "string" && input.csvText.trim() ? input.csvText : null;
  if (data === null) throw new ServiceError("MISSING_INPUT", "Provide datasetId (e.g. the default dataset of another Actor run), data (array of objects) or csvText.");
  const { records } = loadTable(data, "auto", { ...LIMITS, maxRows: Infinity });
  return { rows: records.slice(0, maxRows), source: Array.isArray(data) ? "data" : "csvText", total: records.length, truncated: records.length > maxRows };
}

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

/** Full Actor run. `Actor` is the Apify SDK Actor class (or a compatible test double). */
export async function runActor(kind, Actor) {
  const eventName = EVENTS[kind];
  if (!eventName) throw new Error(`Unknown kind: ${kind}`);
  const input = (await Actor.getInput()) || {};
  const read = await readRows(input, { openDataset: (id) => Actor.openDataset(id) });
  let rows = read.rows;
  const notes = [];
  if (read.truncated) notes.push(`Input had ${read.total} rows; processed the first ${rows.length} (maxRows).`);
  const budget = Actor.getChargingManager?.().calculateMaxEventChargeCountWithinLimit(eventName) ?? Infinity;
  if (rows.length > budget) {
    notes.push(`Your max cost per run allows ${budget} rows; processed the first ${budget} of ${rows.length}. Raise the limit to process all rows.`);
    rows = rows.slice(0, budget);
  }
  if (!rows.length) {
    const report = { summary: { rowsIn: 0, rowsOut: 0 }, notes: [...notes, "No rows to process."] };
    await Actor.setValue("OUTPUT", report);
    return report;
  }
  const { items, report } = kind === "clean" ? cleanRows(rows, input) : maskRows(rows, input);
  for (let i = 0; i < items.length; i += PAGE) await Actor.pushData(items.slice(i, i + PAGE));
  const charge = await Actor.charge({ eventName, count: rows.length });
  const full = { ...report, notes: [...notes, ...(report.notes || [])], source: read.source, charged: { eventName, count: charge?.chargedCount ?? rows.length } };
  await Actor.setValue("OUTPUT", full);
  Actor.log?.info?.(`${kind}: ${rows.length} rows in, ${items.length} rows out`);
  return full;
}
