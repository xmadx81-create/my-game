// 상품: LLM JSON Repair (깨진 JSON 복구 + JSON Schema 맞춤)
// LLM이 내놓는 흔한 오류를 결정적으로 고친다: 코드펜스·앞뒤 설명문, 작은따옴표, 따옴표 없는 키, 끝 쉼표,
// 주석, True/False/None, NaN/undefined, 문자열 내 줄바꿈, 잘린 출력(닫히지 않은 괄호·문자열)
// 스키마를 주면 타입 변환("42"→42, "true"→true, 단일값→배열)·기본값 채움·추가 필드 제거 후 검증
// LLM 호출 없음: 같은 입력 → 같은 결과
import { ServiceError } from "./common.js";

const MAX_DEPTH = 64;

/** 관대한 JSON 파서. 고친 항목을 fixes에 기록 */
export function lenientParse(src) {
  const fixes = new Set();
  let i = 0;
  const n = src.length;
  const err = (msg) => {
    throw new ServiceError("UNREPAIRABLE", `${msg} at position ${i} near ${JSON.stringify(src.slice(Math.max(0, i - 15), i + 15))}`);
  };
  const ws = () => {
    for (;;) {
      while (i < n && /\s/.test(src[i])) i++;
      if (src.startsWith("//", i)) { fixes.add("comments"); while (i < n && src[i] !== "\n") i++; }
      else if (src.startsWith("/*", i)) { fixes.add("comments"); const e = src.indexOf("*/", i + 2); i = e < 0 ? n : e + 2; }
      else break;
    }
  };
  const ESC = { n: "\n", t: "\t", r: "\r", b: "\b", f: "\f", "/": "/", "\\": "\\", '"': '"', "'": "'", "`": "`" };
  const str = () => {
    const q = src[i++];
    if (q !== '"') fixes.add("single_quotes");
    let out = "";
    while (i < n) {
      const c = src[i];
      if (c === q) { i++; return out; }
      if (c === "\\") {
        const e = src[i + 1];
        if (e === "u" && /^[0-9a-fA-F]{4}$/.test(src.slice(i + 2, i + 6))) { out += String.fromCharCode(parseInt(src.slice(i + 2, i + 6), 16)); i += 6; continue; }
        if (e !== undefined && e in ESC) { out += ESC[e]; i += 2; continue; }
        fixes.add("invalid_escapes"); out += e ?? ""; i += 2; continue;
      }
      if (c === "\n" || c === "\r") fixes.add("raw_newlines_in_strings");
      out += c; i++;
    }
    fixes.add("unterminated_string");
    return out;
  };
  const num = () => {
    const m = /^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?/.exec(src.slice(i, i + 400));
    if (!m) err("Unexpected character");
    const t = m[0];
    if (/^\+|^[+-]?\.|\.$|^-?0\d/.test(t)) fixes.add("number_format");
    i += t.length;
    return Number(t);
  };
  const word = () => {
    const m = /^[A-Za-z_$][\w$]*/.exec(src.slice(i, i + 200));
    if (!m) return undefined;
    i += m[0].length;
    const w = m[0];
    if (w === "true" || w === "false") return w === "true";
    if (w === "null") return null;
    if (w === "True" || w === "False") { fixes.add("python_literals"); return w === "True"; }
    if (w === "None") { fixes.add("python_literals"); return null; }
    if (["NaN", "Infinity", "undefined", "nil"].includes(w)) { fixes.add("non_json_literals"); return null; }
    fixes.add("unquoted_strings");
    return w;
  };
  const value = (depth) => {
    if (depth > MAX_DEPTH) err("Nesting too deep");
    ws();
    if (i >= n) { fixes.add("truncated_output"); return null; }
    const c = src[i];
    if (c === "{") return obj(depth);
    if (c === "[") return arr(depth);
    if (c === '"' || c === "'" || c === "`") return str();
    if (c === "-" && src.startsWith("-Infinity", i)) { i += 9; fixes.add("non_json_literals"); return null; }
    if (/[-+.\d]/.test(c)) return num();
    const w = word();
    if (w !== undefined) return w;
    err("Unexpected character");
  };
  const key = () => {
    const c = src[i];
    if (c === '"' || c === "'" || c === "`") return str();
    const m = /^[^\s:,{}[\]"']+/.exec(src.slice(i, i + 200));
    if (!m) err("Expected a key");
    fixes.add("unquoted_keys");
    i += m[0].length;
    return m[0];
  };
  const obj = (depth) => {
    i++;
    const o = {};
    for (;;) {
      ws();
      if (i >= n) { fixes.add("unclosed_brackets"); return o; }
      if (src[i] === "}") { i++; return o; }
      if (src[i] === ",") { fixes.add("extra_commas"); i++; continue; }
      if (src[i] === "]") { fixes.add("mismatched_brackets"); i++; return o; }
      const k = key();
      ws();
      if (src[i] === ":" || src[i] === "=") { if (src[i] === "=") fixes.add("non_json_separators"); i++; }
      else if (i >= n) { fixes.add("truncated_output"); o[k] = null; return o; }
      else err("Expected ':'");
      o[k] = value(depth + 1);
      ws();
      if (src[i] === ",") { i++; ws(); if (src[i] === "}") fixes.add("trailing_commas"); }
      else if (i < n && src[i] !== "}" && src[i] !== "]") fixes.add("missing_commas");
    }
  };
  const arr = (depth) => {
    i++;
    const a = [];
    for (;;) {
      ws();
      if (i >= n) { fixes.add("unclosed_brackets"); return a; }
      if (src[i] === "]") { i++; return a; }
      if (src[i] === ",") { fixes.add("extra_commas"); i++; continue; }
      if (src[i] === "}") { fixes.add("mismatched_brackets"); i++; return a; }
      a.push(value(depth + 1));
      ws();
      if (src[i] === ",") { i++; ws(); if (src[i] === "]") fixes.add("trailing_commas"); }
      else if (i < n && src[i] !== "]" && src[i] !== "}") fixes.add("missing_commas");
    }
  };
  ws();
  const v = value(0);
  ws();
  return { value: v, rest: src.slice(i), fixes };
}

/** LLM 출력 텍스트에서 JSON 부분만 추출 (코드펜스 우선, 없으면 첫 { 또는 [ 부터) */
export function extractJson(text) {
  const notes = [];
  let t = String(text).replace(/^﻿/, "");
  const fence = /```[ \t]*(?:json5?|javascript|js)?[ \t]*\r?\n?([\s\S]*?)(?:```|$)/i.exec(t);
  if (fence && fence[1].trim()) { if (fence.index > 0 || fence[0].length < t.trim().length) notes.push("extracted_from_text"); notes.push("code_fences"); t = fence[1]; }
  const start = t.search(/[{[]/);
  if (start > 0 && t.slice(0, start).trim()) { notes.push("extracted_from_text"); t = t.slice(start); }
  else if (start < 0) {
    const s = t.trim();
    if (!s) throw new ServiceError("NO_JSON", "No JSON found in the input text");
    return { text: s, notes };
  }
  return { text: t, notes };
}

// ---- JSON Schema (실무용 부분집합) 검증 + 선택적 타입 변환 ----
const typeOf = (v) => (v === null ? "null" : Array.isArray(v) ? "array" : Number.isInteger(v) ? "integer" : typeof v);
const matches = (v, t) => t === typeOf(v) || (t === "number" && typeof v === "number") ;

function coerceTo(v, t) {
  if (t === "number" || t === "integer") {
    if (typeof v === "string" && v.trim() !== "" && !isNaN(Number(v.trim().replace(/,/g, "")))) {
      const x = Number(v.trim().replace(/,/g, ""));
      if (t === "number" || Number.isInteger(x)) return { ok: true, v: x };
    }
    if (typeof v === "boolean") return { ok: true, v: v ? 1 : 0 };
  }
  if (t === "boolean") {
    if (typeof v === "string" && /^(true|yes|y|1)$/i.test(v.trim())) return { ok: true, v: true };
    if (typeof v === "string" && /^(false|no|n|0)$/i.test(v.trim())) return { ok: true, v: false };
    if (v === 0 || v === 1) return { ok: true, v: v === 1 };
  }
  if (t === "string" && (typeof v === "number" || typeof v === "boolean")) return { ok: true, v: String(v) };
  if (t === "null" && typeof v === "string" && /^(null|none|n\/a|)$/i.test(v.trim())) return { ok: true, v: null };
  return { ok: false };
}

/** value를 schema로 검사. coerce=true면 안전한 변환을 적용한 새 값을 반환 */
export function applySchema(value, schema, { coerce = true, path = "$", errors = [], changes = [], depth = 0 } = {}) {
  if (!schema || typeof schema !== "object" || depth > MAX_DEPTH) return value;
  let v = value;
  const types = schema.type ? [].concat(schema.type) : null;
  if (types && !types.some((t) => matches(v, t))) {
    let fixed = false;
    if (coerce) {
      if (types.includes("array") && !Array.isArray(v) && v !== null && v !== undefined) { changes.push({ path, change: "wrapped_in_array" }); v = [v]; fixed = true; }
      else for (const t of types) { const c = coerceTo(v, t); if (c.ok) { changes.push({ path, change: `${typeOf(v)}→${t}`, from: v, to: c.v }); v = c.v; fixed = true; break; } }
    }
    if (!fixed) errors.push({ path, rule: "type", expected: types.join("|"), actual: typeOf(v) });
  }
  if (schema.enum && !schema.enum.some((e) => JSON.stringify(e) === JSON.stringify(v))) {
    const ci = typeof v === "string" ? schema.enum.find((e) => typeof e === "string" && e.toLowerCase() === v.trim().toLowerCase()) : undefined;
    if (coerce && ci !== undefined) { changes.push({ path, change: "enum_case", from: v, to: ci }); v = ci; }
    else errors.push({ path, rule: "enum", expected: schema.enum, actual: v });
  }
  if (schema.const !== undefined && JSON.stringify(schema.const) !== JSON.stringify(v)) errors.push({ path, rule: "const", expected: schema.const, actual: v });
  if (typeof v === "number") {
    if (schema.minimum !== undefined && v < schema.minimum) errors.push({ path, rule: "minimum", expected: schema.minimum, actual: v });
    if (schema.maximum !== undefined && v > schema.maximum) errors.push({ path, rule: "maximum", expected: schema.maximum, actual: v });
  }
  if (typeof v === "string") {
    if (schema.minLength !== undefined && v.length < schema.minLength) errors.push({ path, rule: "minLength", expected: schema.minLength, actual: v.length });
    if (schema.maxLength !== undefined && v.length > schema.maxLength) errors.push({ path, rule: "maxLength", expected: schema.maxLength, actual: v.length });
    if (schema.pattern) { try { if (!new RegExp(schema.pattern, "u").test(v)) errors.push({ path, rule: "pattern", expected: schema.pattern }); } catch { errors.push({ path, rule: "pattern", detail: "invalid pattern in schema" }); } }
  }
  if (Array.isArray(v)) {
    if (schema.minItems !== undefined && v.length < schema.minItems) errors.push({ path, rule: "minItems", expected: schema.minItems, actual: v.length });
    if (schema.maxItems !== undefined && v.length > schema.maxItems) errors.push({ path, rule: "maxItems", expected: schema.maxItems, actual: v.length });
    if (schema.items && typeof schema.items === "object") v = v.map((x, k) => applySchema(x, schema.items, { coerce, path: `${path}[${k}]`, errors, changes, depth: depth + 1 }));
  }
  if (v && typeof v === "object" && !Array.isArray(v)) {
    const props = schema.properties || {};
    const out = {};
    for (const [k, x] of Object.entries(v)) {
      if (props[k]) out[k] = applySchema(x, props[k], { coerce, path: `${path}.${k}`, errors, changes, depth: depth + 1 });
      else if (schema.additionalProperties === false) {
        if (coerce) changes.push({ path: `${path}.${k}`, change: "removed_extra_field" });
        else { errors.push({ path: `${path}.${k}`, rule: "additionalProperties" }); out[k] = x; }
      } else out[k] = x;
    }
    for (const r of schema.required || []) {
      if (out[r] !== undefined) continue;
      if (coerce && props[r] && props[r].default !== undefined) { out[r] = props[r].default; changes.push({ path: `${path}.${r}`, change: "filled_default", to: props[r].default }); }
      else errors.push({ path: `${path}.${r}`, rule: "required" });
    }
    v = out;
  }
  return v;
}

const FIX_TEXT = {
  extracted_from_text: "removed prose around the JSON", code_fences: "removed markdown code fences", comments: "removed comments",
  single_quotes: "converted single/back quotes to double quotes", unquoted_keys: "quoted bare keys", unquoted_strings: "quoted bare words",
  trailing_commas: "removed trailing commas", extra_commas: "removed extra commas", missing_commas: "inserted missing commas",
  python_literals: "converted True/False/None", non_json_literals: "replaced NaN/Infinity/undefined with null", raw_newlines_in_strings: "escaped raw newlines inside strings",
  invalid_escapes: "fixed invalid escape sequences", unterminated_string: "closed an unterminated string", unclosed_brackets: "closed unclosed brackets (truncated output)",
  truncated_output: "completed truncated output with null", mismatched_brackets: "fixed mismatched brackets", number_format: "normalized number formats",
  non_json_separators: "converted '=' to ':'", trailing_text_removed: "removed trailing text after the JSON",
};

export function runJsonRepair(req, limits) {
  const raw = req.text ?? req.data;
  if (raw === undefined || raw === null) throw new ServiceError("MISSING_DATA", "Missing required field: text (the broken JSON / LLM output)");
  const input = typeof raw === "string" ? raw : JSON.stringify(raw);
  const size = Buffer.byteLength(input);
  if (size > limits.maxInputBytes) throw new ServiceError("TOO_LARGE", `Input size ${size}B exceeds the limit of ${limits.maxInputBytes}B`);
  const opts = { coerce: true, ...(req.options || {}) };
  if (req.schema !== undefined && (req.schema === null || typeof req.schema !== "object")) throw new ServiceError("BAD_SCHEMA", "schema must be a JSON Schema object");

  let alreadyValid = false;
  try { JSON.parse(input); alreadyValid = true; } catch { /* repair */ }
  const ex = extractJson(input);
  const p = lenientParse(ex.text);
  const fixes = [...new Set([...ex.notes, ...p.fixes])];
  if (p.rest.trim()) fixes.push("trailing_text_removed");
  let value = p.value;
  const errors = [];
  const changes = [];
  if (req.schema) value = applySchema(value, req.schema, { coerce: opts.coerce !== false, errors, changes });
  const json = JSON.stringify(value);
  return {
    notes: [
      alreadyValid && !fixes.length ? "Input was already valid JSON; returned normalized (minified) JSON." : `Repaired ${fixes.length} kind(s) of problems: ${fixes.map((f) => FIX_TEXT[f] || f).join("; ")}.`,
      req.schema ? (errors.length ? `Schema check: ${errors.length} problem(s) remain that cannot be fixed safely (see schemaErrors).` : `Schema check passed${changes.length ? ` after ${changes.length} safe coercion(s)` : ""}.`) : "No schema given: syntax repaired only. Send 'schema' to also coerce types and check required fields.",
      ...(fixes.includes("truncated_output") || fixes.includes("unclosed_brackets") || fixes.includes("unterminated_string") ? ["The input looked truncated: missing parts were closed, not invented. Check whether the LLM hit its output limit."] : []),
    ],
    summary: { inputBytes: size, outputBytes: Buffer.byteLength(json), alreadyValid, fixesApplied: fixes.length, schemaChecked: Boolean(req.schema), schemaValid: req.schema ? errors.length === 0 : null, coercions: changes.length },
    fixes,
    coercions: changes.slice(0, 200),
    schemaErrors: errors.slice(0, 200),
    json,
    data: value,
  };
}
