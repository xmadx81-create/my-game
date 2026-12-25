// 상품: 개인정보 마스킹 (PII Masking)
// 이메일·전화(국내/국제)·주민등록번호·카드번호(Luhn 검증)·IP·이름/주소 열을 탐지해 마스킹/가명화/삭제
// 원칙: 납품물에 원본 개인정보를 절대 포함하지 않음 (예시·보고서도 마스킹 값만), 납품 전 잔존 개인정보 재검사
// 결정적 처리 (LLM 없음)
import { createHash } from "node:crypto";
import { loadTable, serialize, isBlank, ServiceError, FORMATS } from "./common.js";

const RE = {
  iban: /\b[A-Z]{2}\d{2}(?: ?[A-Z0-9]{4}){2,7}(?: ?[A-Z0-9]{1,4})?\b/g,
  br_cpf: /\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/g,
  cn_id: /\b\d{17}[\dXx]\b/g,
  us_ssn: /\b(?!000|666|9\d\d)\d{3}-(?!00)\d{2}-(?!0000)\d{4}\b/g,
  email: /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g,
  kr_rrn: /\b\d{2}(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])-?[1-4]\d{6}\b/g,
  card: /\b(?:\d[ -]?){13,19}\b/g,
  phone: /(?:\+?\d{1,3}[ .-]?)?(?:\(?\d{2,4}\)?[ .-]?)\d{3,4}[ .-]?\d{4}\b/g,
  ipv4: /\b(?:25[0-5]|2[0-4]\d|1?\d?\d)(?:\.(?:25[0-5]|2[0-4]\d|1?\d?\d)){3}\b/g,
};
const NAME_COL = /(^|_)(name|full_?name|first_?name|last_?name|surname|customer|customer_?name|contact_?name|client_?name|author_?name|owner_?name|recipient|recipient_?name)$|이름|성명|고객명|담당자/i;
const ADDR_COL = /(^|_)(address|addr|street|street_?address|address_?line_?\d?|address\d)$|주소/i;
/** 열 이름 정규화: 중첩 경로("contact.fullName")의 마지막 부분 + camelCase → snake_case (2026-12-25, Apify 데이터셋 대응) */
const colKey = (c) => String(c).split(".").pop().replace(/([a-z0-9])([A-Z])/g, "$1_$2").toLowerCase();
const NON_PERSON = /^(product|item|company|brand|business|store|shop|seller|merchant|place|venue|city|country|region|file|domain|category|title|page|app|event|street|org|organization|team|project|channel|host|model|plan|tag|group|display_?product)_name$/;
const isCol = (re, c) => (re.test(c) || re.test(colKey(c))) && !(re === NAME_COL && NON_PERSON.test(colKey(c)));
const PHONE_COL = /(phone|tel|mobile|cell|fax|전화|연락처|휴대폰)/i;
const ID_COL = /(^|_)(id|no|num|number|code|amount|price|qty|count|total|sku|order)$|번호$/i;
const ALL_TYPES = ["email", "kr_rrn", "cn_id", "us_ssn", "br_cpf", "iban", "card", "phone", "ipv4", "name", "address"];

/** IBAN mod-97 검증 (ISO 13616) */
function ibanValid(raw) {
  const s = raw.replace(/ /g, "");
  if (s.length < 15 || s.length > 34) return false;
  const r = (s.slice(4) + s.slice(0, 4)).replace(/[A-Z]/g, (c) => String(c.charCodeAt(0) - 55));
  let m = 0;
  for (const ch of r) m = (m * 10 + +ch) % 97;
  return m === 1;
}
/** 브라질 CPF 검증 (체크 디지트 2개) */
function cpfValid(raw) {
  const d = raw.replace(/\D/g, "");
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
  const calc = (n) => { let s = 0; for (let i = 0; i < n; i++) s += +d[i] * (n + 1 - i); const r = (s * 10) % 11; return r === 10 ? 0 : r; };
  return calc(9) === +d[9] && calc(10) === +d[10];
}
/** 중국 주민신분증 18자리 검증 (ISO 7064 MOD 11-2) */
function cnIdValid(raw) {
  const w = [7, 9, 10, 5, 8, 4, 2, 1, 6, 3, 7, 9, 10, 5, 8, 4, 2];
  const c = "10X98765432";
  let s = 0;
  for (let i = 0; i < 17; i++) s += +raw[i] * w[i];
  return c[s % 11] === raw[17].toUpperCase();
}

function luhn(digits) {
  let sum = 0, alt = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let n = +digits[i];
    if (alt) { n *= 2; if (n > 9) n -= 9; }
    sum += n; alt = !alt;
  }
  return sum % 10 === 0;
}

function maskKeep(s, keepStart, keepEnd, ch) {
  const chars = [...s];
  return chars.map((c, i) => (i < keepStart || i >= chars.length - keepEnd || !/[\p{L}\p{N}]/u.test(c) ? c : ch)).join("");
}

export function runPiiMask(req, limits) {
  const o = { mode: "mask", types: ALL_TYPES, maskChar: "*", salt: "", columns: {}, ...(req.options || {}) };
  if (!["mask", "hash", "redact"].includes(o.mode)) throw new ServiceError("BAD_OPTION", "mode must be mask | hash | redact");
  if (!Array.isArray(o.types) || o.types.some((t) => !ALL_TYPES.includes(t))) throw new ServiceError("BAD_OPTION", `types must be a subset of: ${ALL_TYPES.join(", ")}`);
  if (typeof o.maskChar !== "string" || [...o.maskChar].length !== 1) throw new ServiceError("BAD_OPTION", "maskChar must be a single character");
  const table = loadTable(req.data, req.format, limits);
  const outputFormat = req.outputFormat || table.format;
  if (!FORMATS.includes(outputFormat)) throw new ServiceError("BAD_FORMAT", `Unsupported outputFormat: ${outputFormat}`);
  const types = new Set(o.types);
  const byType = {}, byColumn = {};
  const rowsAffected = new Set();
  const samples = [];

  const replace = (type, value, col, row) => {
    byType[type] = (byType[type] || 0) + 1;
    byColumn[col] = (byColumn[col] || 0) + 1;
    rowsAffected.add(row);
    let out;
    if (o.mode === "redact") out = `[REDACTED:${type.toUpperCase()}]`;
    else if (o.mode === "hash") out = "h_" + createHash("sha256").update(o.salt + "|" + type + "|" + value).digest("hex").slice(0, 16);
    else if (type === "email") { const [l, d] = value.split("@"); out = (l.length <= 1 ? o.maskChar : maskKeep(l, 1, 0, o.maskChar)) + "@" + d; }
    else if (type === "kr_rrn") out = value.replace(/^(\d{6}-?\d)\d{6}$/, (_, a) => a + o.maskChar.repeat(6));
    else if (type === "card" || type === "phone" || type === "iban" || type === "us_ssn" || type === "br_cpf") out = maskKeep(value, type === "phone" || type === "iban" ? (type === "iban" ? 2 : 3) : 0, type === "br_cpf" ? 2 : 4, o.maskChar);
    else if (type === "cn_id") out = value.slice(0, 6) + o.maskChar.repeat(8) + value.slice(14, 14) + o.maskChar.repeat(3) + value.slice(17);
    else if (type === "ipv4") out = value.split(".").map((p, i) => (i < 2 ? p : o.maskChar)).join(".");
    else if (type === "name") out = maskKeep(value, 1, 0, o.maskChar);
    else if (type === "address") { const parts = value.trim().split(/\s+/); out = parts[0] + (parts.length > 1 ? " " + o.maskChar.repeat(3) : ""); }
    if (samples.length < 10) samples.push({ row, column: col, type, masked: out });
    return out;
  };

  const records = table.records.map((r, idx) => {
    const row = idx + 1;
    const n = { ...r };
    for (const col of table.columns) {
      let v = n[col];
      if (isBlank(v) || typeof v === "object") continue;
      v = String(v);
      const forced = o.columns[col];
      if (forced) { n[col] = replace(forced === "name" || forced === "address" ? forced : "custom", v, col, row); continue; }
      if (types.has("name") && isCol(NAME_COL, col)) { n[col] = replace("name", v, col, row); continue; }
      if (types.has("address") && isCol(ADDR_COL, col)) { n[col] = replace("address", v, col, row); continue; }
      // 원본 값에서 우선순위대로 탐지 → 겹치지 않는 구간만 한 번에 치환 (치환 결과의 재탐지 방지)
      const spans = [];
      const take = (type, re, ok = () => true) => {
        if (!types.has(type)) return;
        for (const m of v.matchAll(re)) {
          const s0 = m.index, e0 = s0 + m[0].length;
          if (!ok(m[0]) || spans.some((x) => s0 < x.e && e0 > x.s)) continue;
          spans.push({ s: s0, e: e0, type, text: m[0] });
        }
      };
      const idLike = ID_COL.test(col) && !PHONE_COL.test(col);
      take("email", RE.email);
      take("kr_rrn", RE.kr_rrn);
      take("cn_id", RE.cn_id, cnIdValid);
      take("us_ssn", RE.us_ssn);
      take("br_cpf", RE.br_cpf, cpfValid);
      take("iban", RE.iban, ibanValid);
      take("card", RE.card, (t) => { const d = t.replace(/\D/g, ""); return d.length >= 13 && d.length <= 19 && !/^(\d)\1+$/.test(d) && luhn(d); });
      take("ipv4", RE.ipv4);
      if (!idLike) take("phone", RE.phone, (t) => { const d = t.replace(/\D/g, ""); return d.length >= 9 && d.length <= 15 && !/^(\d)\1+$/.test(d); });
      spans.sort((a, b) => a.s - b.s);
      let outStr = "", pos = 0;
      for (const sp of spans) { outStr += v.slice(pos, sp.s) + replace(sp.type, sp.text, col, row); pos = sp.e; }
      v = outStr + v.slice(pos);
      n[col] = v;
    }
    return n;
  });

  const total = Object.values(byType).reduce((a, b) => a + b, 0);
  return {
    notes: [
      `Masked ${total} PII value(s) in ${rowsAffected.size} of ${table.records.length} rows (mode: ${o.mode}).`,
      o.mode === "hash" ? "Hash mode is deterministic pseudonymization: the same value maps to the same token (use a private 'salt'), so joins still work." : "Original values are never included in this deliverable.",
      "Detection is rule-based with checksum validation: email, phone (international), Korean RRN, China resident ID, US SSN, Brazil CPF, IBAN, Luhn-valid card, IPv4, name/address columns. Review 'findingsByColumn' for coverage.",
    ],
    summary: { rowsIn: table.records.length, rowsOut: records.length, rowsAffected: rowsAffected.size, piiFound: total, mode: o.mode },
    findingsByType: byType,
    findingsByColumn: byColumn,
    maskedSamples: samples,
    columns: table.columns,
    output: { format: outputFormat, rows: records.length, data: serialize(table.columns, records, outputFormat) },
  };
}

/** 잔존 개인정보 검사 (납품 전 자동 검수용): 마스킹 결과에 원형 그대로의 이메일·주민번호·카드번호가 남아 있으면 실패 */
export function residualPii(text) {
  const left = [];
  for (const _ of text.matchAll(RE.email)) left.push("email"); // 마스킹된 이메일은 로컬부에 '*'가 있어 패턴에 걸리지 않음
  for (const m of text.matchAll(RE.kr_rrn)) if (!m[0].includes("*")) left.push("kr_rrn");
  for (const m of text.matchAll(RE.iban)) if (ibanValid(m[0])) left.push("iban");
  for (const m of text.matchAll(RE.cn_id)) if (cnIdValid(m[0])) left.push("cn_id");
  for (const m of text.matchAll(RE.br_cpf)) if (cpfValid(m[0])) left.push("br_cpf");
  for (const _ of text.matchAll(RE.us_ssn)) left.push("us_ssn");
  for (const m of text.matchAll(RE.card)) { const d = m[0].replace(/\D/g, ""); if (d.length >= 13 && d.length <= 19 && !/^(\d)\1+$/.test(d) && luhn(d)) left.push("card"); }
  return left;
}
