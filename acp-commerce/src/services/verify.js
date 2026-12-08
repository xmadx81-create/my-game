// 상품: Deliverable Verifier (ACP 납품물 자동 검수·평가자)
// 다른 에이전트가 받은 납품물을 승인/거절 기준(criteria)으로 결정적 검사 → verdict(pass/fail) + 항목별 근거
// 검사: JSON 파싱(깨졌으면 복구 가능 여부), JSON Schema, 필수 경로, 포함/금지 문구, 정규식, 길이, 배열 크기,
//       sha256 일치(외부 기대값 또는 납품물 내장 해시), 빈 값·플레이스홀더(TODO, lorem ipsum, "as an AI") 탐지
import { ServiceError, sha256 } from "./common.js";
import { lenientParse, extractJson, applySchema } from "./jsonfix.js";

const PLACEHOLDER_RE = /\b(TODO|TBD|FIXME|lorem ipsum|placeholder|as an ai (language )?model|i (cannot|can't) (help|assist))\b/i;

function getPath(obj, path) {
  let cur = obj;
  for (const part of String(path).replace(/\[(\d+)\]/g, ".$1").split(".").filter(Boolean)) {
    if (cur === null || typeof cur !== "object" || !(part in cur)) return { found: false };
    cur = cur[part];
  }
  return { found: true, value: cur };
}
const isEmpty = (v) => v === null || v === undefined || v === "" || (Array.isArray(v) && !v.length) || (typeof v === "object" && v && !Array.isArray(v) && !Object.keys(v).length);

export function runVerify(req, limits) {
  if (req.deliverable === undefined || req.deliverable === null) throw new ServiceError("MISSING_DATA", "Missing required field: deliverable (string or JSON)");
  const c = req.criteria ?? {};
  if (typeof c !== "object" || Array.isArray(c)) throw new ServiceError("BAD_CRITERIA", "criteria must be an object");
  const text = typeof req.deliverable === "string" ? req.deliverable : JSON.stringify(req.deliverable);
  const size = Buffer.byteLength(text);
  if (size > limits.maxInputBytes) throw new ServiceError("TOO_LARGE", `Deliverable size ${size}B exceeds the limit of ${limits.maxInputBytes}B`);

  const checks = [];
  const add = (name, passed, detail, severity = "required") => checks.push({ name, passed, severity, ...(detail !== undefined ? { detail } : {}) });

  // 1) JSON 해석
  let parsed;
  let isJson = typeof req.deliverable !== "string";
  if (isJson) parsed = req.deliverable;
  else {
    try { parsed = JSON.parse(text); isJson = true; } catch {
      try {
        const ex = extractJson(text);
        if (/^[[{]/.test(ex.text.trim())) { const p = lenientParse(ex.text); parsed = p.value; isJson = "repaired"; }
      } catch { /* plain text */ }
    }
  }
  const wantJson = c.json === true || c.schema || c.requiredPaths || c.nonEmptyPaths || c.arrayLength;
  if (wantJson) add("valid_json", isJson === true, isJson === "repaired" ? "JSON is malformed but repairable (try our LLM JSON Repair offering)" : isJson ? undefined : "deliverable is not JSON");

  // 2) 스키마
  if (c.schema && parsed !== undefined) {
    const errors = [];
    applySchema(parsed, c.schema, { coerce: false, errors });
    add("schema", errors.length === 0, errors.length ? errors.slice(0, 20) : undefined);
  }
  // 3) 필수·비어있지 않은 경로
  for (const p of c.requiredPaths || []) { const g = parsed !== undefined ? getPath(parsed, p) : { found: false }; add(`path:${p}`, g.found, g.found ? undefined : "missing"); }
  for (const p of c.nonEmptyPaths || []) { const g = parsed !== undefined ? getPath(parsed, p) : { found: false }; add(`non_empty:${p}`, g.found && !isEmpty(g.value), !g.found ? "missing" : isEmpty(g.value) ? "empty" : undefined); }
  if (c.arrayLength) {
    const { path = "$", min, max } = c.arrayLength;
    const g = path === "$" ? { found: parsed !== undefined, value: parsed } : getPath(parsed ?? {}, path);
    const len = Array.isArray(g.value) ? g.value.length : null;
    add(`array_length:${path}`, len !== null && (min === undefined || len >= min) && (max === undefined || len <= max), len === null ? "not an array" : `length ${len}`);
  }
  // 4) 텍스트 기준
  const lower = text.toLowerCase();
  for (const s of c.mustContain || []) add(`contains:${String(s).slice(0, 40)}`, lower.includes(String(s).toLowerCase()));
  for (const s of c.mustNotContain || []) add(`not_contains:${String(s).slice(0, 40)}`, !lower.includes(String(s).toLowerCase()));
  for (const r of c.regex || []) {
    let ok = false; let detail;
    try { ok = new RegExp(r, "u").test(text); } catch { detail = "invalid regex"; }
    add(`regex:${String(r).slice(0, 40)}`, ok, detail);
  }
  if (c.minLength !== undefined) add("min_length", text.length >= c.minLength, `${text.length} chars`);
  if (c.maxLength !== undefined) add("max_length", text.length <= c.maxLength, `${text.length} chars`);
  // 5) 무결성
  if (c.sha256) add("sha256_match", sha256(text) === String(c.sha256).toLowerCase(), `actual ${sha256(text)}`);
  if (c.embeddedSha256 !== false && parsed && typeof parsed === "object" && !Array.isArray(parsed) && typeof parsed.sha256 === "string" && /^[0-9a-f]{64}$/.test(parsed.sha256)) {
    const { sha256: h, ...rest } = parsed;
    add("embedded_sha256", sha256(JSON.stringify(rest)) === h, undefined, c.embeddedSha256 ? "required" : "advisory");
  }
  // 6) 품질 경고 (기본 advisory, criteria.strict=true면 필수)
  const sev = c.strict ? "required" : "advisory";
  add("no_placeholders", !PLACEHOLDER_RE.test(text), PLACEHOLDER_RE.exec(text)?.[0], sev);
  add("not_empty", text.trim().length > 0 && !(parsed !== undefined && isEmpty(parsed)), undefined, "required");
  if (parsed && typeof parsed === "object" && parsed.qa && typeof parsed.qa.passed === "boolean") add("provider_self_qa", parsed.qa.passed, undefined, sev);

  const required = checks.filter((x) => x.severity === "required");
  const failed = required.filter((x) => !x.passed);
  const warnings = checks.filter((x) => x.severity === "advisory" && !x.passed);
  const verdict = failed.length === 0 ? "pass" : "fail";
  const score = Math.round((100 * required.filter((x) => x.passed).length) / Math.max(1, required.length));
  return {
    notes: [
      verdict === "pass" ? `PASS: all ${required.length} required check(s) passed${warnings.length ? `, ${warnings.length} warning(s)` : ""}.` : `FAIL: ${failed.length} of ${required.length} required check(s) failed: ${failed.map((f) => f.name).join(", ")}.`,
      "Deterministic verdict from your criteria only (no LLM opinion). Use 'reasons' as the evaluator memo when approving or rejecting the job.",
    ],
    summary: { verdict, score, requiredChecks: required.length, failed: failed.length, warnings: warnings.length, deliverableBytes: size, json: isJson === true ? "valid" : isJson === "repaired" ? "repairable" : "no" },
    verdict,
    recommendation: verdict === "pass" ? "approve" : "reject",
    reasons: failed.map((f) => `${f.name}${f.detail ? `: ${typeof f.detail === "string" ? f.detail : JSON.stringify(f.detail).slice(0, 200)}` : ""}`),
    checks,
  };
}
