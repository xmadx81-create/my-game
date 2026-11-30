// 상품: JSON Schema 생성기 (Schema Inference)
// 데이터에서 JSON Schema(draft 2020-12)를 추론 + 당사 Data Validation 상품에 바로 쓸 수 있는 검수 스키마 동시 제공
// 결정적 처리 (LLM 없음): 같은 입력 → 같은 스키마
import { loadTable, isBlank, parseNumber, inferType, ServiceError } from "./common.js";

const TYPE_MAP = {
  integer: { type: "integer" },
  number: { type: "number" },
  boolean: { type: "boolean" },
  date: { type: "string", format: "date" },
  email: { type: "string", format: "email" },
  url: { type: "string", format: "uri" },
  string: { type: "string" },
  object: { type: "object" },
  empty: { type: "null" },
};
const VALIDATE_TYPE = { integer: "integer", number: "number", boolean: "boolean", date: "date", email: "email", url: "url", string: "string" };

function schemaForValues(values, opts, depth) {
  const nonBlank = values.filter((v) => !isBlank(v));
  const kind = Array.isArray(nonBlank[0]) && nonBlank.every(Array.isArray) ? "array" : inferType(values);
  if (kind === "array") {
    const items = nonBlank.flat();
    return { type: "array", items: items.length ? schemaForValues(items, opts, depth + 1) : {} };
  }
  if (kind === "object" && depth < opts.maxDepth && nonBlank.every((v) => v && typeof v === "object" && !Array.isArray(v))) {
    return objectSchema(nonBlank, opts, depth + 1);
  }
  const s = { ...TYPE_MAP[kind] };
  if (kind === "integer" || kind === "number") {
    const nums = nonBlank.map(parseNumber).filter((n) => n !== null);
    if (nums.length) Object.assign(s, { minimum: Math.min(...nums), maximum: Math.max(...nums) });
  }
  if (kind === "string") {
    const strs = nonBlank.map(String);
    const distinct = [...new Set(strs)];
    if (opts.detectEnums && distinct.length >= 2 && distinct.length <= opts.enumMaxDistinct && strs.length >= distinct.length * 3) s.enum = distinct.sort();
    else if (strs.length) s.maxLength = Math.max(...strs.map((x) => x.length));
  }
  return s;
}

function objectSchema(records, opts, depth) {
  const keys = [];
  const seen = new Set();
  for (const r of records) for (const k of Object.keys(r)) if (!seen.has(k)) (seen.add(k), keys.push(k));
  const properties = {};
  const required = [];
  for (const k of keys) {
    const values = records.map((r) => r[k]);
    const blanks = values.filter(isBlank).length;
    const s = schemaForValues(values, opts, depth);
    if (blanks > 0 && s.type !== "null") s.type = [s.type, "null"];
    properties[k] = s;
    if (blanks === 0) required.push(k);
  }
  return { type: "object", properties, required, additionalProperties: opts.additionalProperties };
}

export function runSchemaInfer(req, limits) {
  const opts = { title: "Inferred schema", detectEnums: true, enumMaxDistinct: 10, additionalProperties: true, maxDepth: 5, ...(req.options || {}) };
  if (!Number.isInteger(opts.enumMaxDistinct) || opts.enumMaxDistinct < 2 || opts.enumMaxDistinct > 100) throw new ServiceError("BAD_OPTION", "enumMaxDistinct must be an integer between 2 and 100");
  const table = loadTable(req.data, req.format, limits);
  if (!table.records.length) throw new ServiceError("EMPTY_DATA", "No rows to infer a schema from");
  const itemSchema = objectSchema(table.records, opts, 0);
  const jsonSchema = { $schema: "https://json-schema.org/draft/2020-12/schema", title: String(opts.title).slice(0, 120), type: "array", items: itemSchema };

  // 당사 Data Validation 상품용 검수 스키마 (최상위 열 기준)
  const columns = {};
  for (const [k, s] of Object.entries(itemSchema.properties)) {
    const kind = table.records.length ? inferType(table.records.map((r) => r[k])) : "string";
    const c = { required: itemSchema.required.includes(k) };
    if (VALIDATE_TYPE[kind]) c.type = VALIDATE_TYPE[kind];
    if (s.enum) c.enum = s.enum;
    const nonBlank = table.records.map((r) => r[k]).filter((v) => !isBlank(v)).map(String);
    if (/(^|_)(id|key|code)$/i.test(k) && nonBlank.length === table.records.length && new Set(nonBlank).size === nonBlank.length) c.unique = true;
    columns[k] = c;
  }
  const nullable = Object.entries(itemSchema.properties).filter(([, s]) => Array.isArray(s.type)).map(([k]) => k);
  return {
    notes: [
      `Inferred a JSON Schema (draft 2020-12) from ${table.records.length} rows and ${table.columns.length} top-level fields.`,
      `${itemSchema.required.length} field(s) are always present (required); ${nullable.length} are nullable.`,
      "Types describe the values' meaning (e.g. numbers inside CSV text are typed as number). Use 'validationSchema' with our Data Validation offering to audit future files.",
    ],
    summary: { rowsAnalyzed: table.records.length, fields: table.columns.length, required: itemSchema.required.length, nullable: nullable.length, inputFormat: table.format },
    jsonSchema,
    validationSchema: { columns, allowExtraColumns: true },
  };
}
