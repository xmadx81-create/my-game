import { test } from "node:test";
import assert from "node:assert/strict";
import { runJsonRepair } from "../src/services/jsonfix.js";
import { runVerify } from "../src/services/verify.js";
import { runPack } from "../src/services/pack.js";
import { fulfil, resolveService } from "../src/services/index.js";
import { findComparable } from "../src/core/pricing.js";
import { CATALOG } from "../src/growth/catalog.js";
import { globalDescription, MAX_DESCRIPTION } from "../src/growth/global.js";

const L = { maxInputBytes: 1_000_000, maxRows: 20_000, maxDeliverableBytes: 500_000 };

const LLM_OUT = `Sure! Here is the JSON you asked for:
\`\`\`json
{
  // user record
  name: 'Ana',
  "age": "31",
  "active": True,
  "tags": ['a', 'b',],
  "score": NaN,
  "bio": "line1
line2",
}
\`\`\`
Let me know if you need anything else.`;

test("JSON 복구: LLM 출력의 흔한 오류를 모두 수정", () => {
  const r = runJsonRepair({ text: LLM_OUT }, L);
  const d = JSON.parse(r.json);
  assert.deepEqual(d, { name: "Ana", age: "31", active: true, tags: ["a", "b"], score: null, bio: "line1\nline2" });
  for (const f of ["code_fences", "comments", "single_quotes", "unquoted_keys", "python_literals", "non_json_literals", "trailing_commas", "raw_newlines_in_strings"]) assert.ok(r.fixes.includes(f), f);
});

test("JSON 복구: 잘린 출력은 닫기만 하고 내용을 지어내지 않음", () => {
  const r = runJsonRepair({ text: '{"items": [{"id": 1, "name": "x"}, {"id": 2, "na' }, L);
  assert.ok(r.fixes.includes("unterminated_string") || r.fixes.includes("unclosed_brackets"));
  const d = JSON.parse(r.json);
  assert.equal(d.items.length, 2);
  assert.equal(d.items[0].name, "x");
  assert.ok(r.notes.some((n) => n.includes("truncated")));
});

test("JSON 복구: 스키마 맞춤(타입 변환·기본값·추가필드 제거) + 남은 오류 보고", () => {
  const schema = { type: "object", properties: { age: { type: "integer" }, active: { type: "boolean" }, tags: { type: "array", items: { type: "string" } }, role: { type: "string", enum: ["admin", "user"], default: "user" }, email: { type: "string" } }, required: ["age", "role", "email"], additionalProperties: false };
  const r = runJsonRepair({ text: "{age: '42', active: 'yes', tags: 'solo', role: 'ADMIN', junk: 1}", schema }, L);
  assert.deepEqual(r.data, { age: 42, active: true, tags: ["solo"], role: "admin" });
  assert.equal(r.summary.schemaValid, false);
  assert.deepEqual(r.schemaErrors.map((e) => e.rule), ["required"]);
  assert.ok(r.coercions.some((c) => c.change === "removed_extra_field"));
});

test("JSON 복구: 정상 JSON은 그대로, 복구 불가 입력은 오류 코드", () => {
  const r = runJsonRepair({ text: '{"a":1}' }, L);
  assert.equal(r.summary.alreadyValid, true);
  assert.equal(r.fixes.length, 0);
  assert.throws(() => runJsonRepair({ text: "{a: @@@}" }, L), /UNREPAIRABLE|Unexpected/);
  const f = fulfil("j1", "json-repair", { text: LLM_OUT }, L);
  assert.ok(f.ok && f.qa.passed);
});

test("납품물 검수: 기준 충족 → pass/approve, 미충족 → fail/reject + 사유", () => {
  const good = { title: "Report", items: [{ id: 1 }, { id: 2 }], summary: "ok" };
  const criteria = { schema: { type: "object", required: ["title", "items"], properties: { items: { type: "array", minItems: 1 } } }, nonEmptyPaths: ["summary", "items[0].id"], arrayLength: { path: "items", min: 2 } };
  const p = runVerify({ deliverable: JSON.stringify(good), criteria }, L);
  assert.equal(p.verdict, "pass");
  assert.equal(p.recommendation, "approve");
  const bad = runVerify({ deliverable: JSON.stringify({ title: "TODO", items: [] }), criteria: { ...criteria, strict: true } }, L);
  assert.equal(bad.verdict, "fail");
  assert.equal(bad.recommendation, "reject");
  assert.ok(bad.reasons.some((x) => x.startsWith("non_empty:summary")));
  assert.ok(bad.reasons.some((x) => x.startsWith("no_placeholders")));
  const f = fulfil("j2", "deliverable-verifier", { deliverable: good, criteria }, L);
  assert.ok(f.ok && f.qa.passed);
});

test("납품물 검수: 당사 납품물의 내장 sha256 검증, 위변조 탐지", () => {
  const f = fulfil("j3", "json-repair", { text: "{a:1}" }, L);
  const ok = runVerify({ deliverable: f.deliverable.text, criteria: { embeddedSha256: true } }, L);
  assert.equal(ok.verdict, "pass");
  const tampered = f.deliverable.text.replace('"a":1', '"a":2');
  assert.equal(runVerify({ deliverable: tampered, criteria: { embeddedSha256: true } }, L).verdict, "fail");
  const broken = runVerify({ deliverable: "{a: 1,}", criteria: { json: true } }, L);
  assert.equal(broken.summary.json, "repairable");
  assert.equal(broken.verdict, "fail");
});

test("컨텍스트 압축: 빈·상수 열 제거, 중복 제거, 토큰 절감 보고", () => {
  const rows = Array.from({ length: 40 }, (_, i) => ({ id: i % 20, name: `user ${i % 20}`, country: "KR", note: "", desc: "x".repeat(300) }));
  const r = runPack({ data: rows }, L);
  assert.deepEqual(r.droppedColumns.map((d) => d.column).sort(), ["country", "desc", "note"]);
  assert.equal(r.constants.country, "KR");
  assert.equal(r.summary.rowsOut, 20);
  assert.ok(r.summary.savedPct > 80);
  const j = JSON.parse(r.output.data);
  assert.deepEqual(j.columns, ["id", "name"]);
  const md = runPack({ data: "a,b\n1,2.3456\n3,4.5\n", options: { outputFormat: "markdown", decimals: 1, dropConstantColumns: false } }, L);
  assert.ok(md.output.data.includes("| 1 | 2.3 |"));
  for (const outputFormat of ["columnar", "csv", "json", "markdown"]) {
    const f = fulfil("j4", "context-pack", { data: rows, options: { outputFormat } }, L);
    assert.ok(f.ok && f.qa.passed, outputFormat);
  }
});

test("신상품: 서비스 추론·카탈로그·다국어 설명 500자·경쟁상품 매칭", () => {
  assert.equal(resolveService({ text: "{a:1}" }), "json-repair");
  assert.equal(resolveService({ deliverable: "x", criteria: {} }), "deliverable-verifier");
  for (const s of ["json-repair", "deliverable-verifier", "context-pack"]) {
    const c = CATALOG.find((x) => x.service === s);
    assert.equal(c.status, "ready");
    assert.ok(globalDescription(c).length <= MAX_DESCRIPTION);
  }
  const agents = [{ name: "X", walletAddress: "0x1", offerings: [{ name: "JSON Fixer", description: "fix malformed JSON from LLM output", priceValue: "0.5", priceType: "fixed" }] }];
  assert.equal(findComparable(agents, "json-repair").length, 1);
});

test("마켓 등록 규칙: 상품명 3~20자, SLA 5분 이상, 설명 500자 이하 (2026-12-09 등록 실패 재발 방지)", () => {
  for (const c of CATALOG) {
    assert.ok(c.name.length >= 3 && c.name.length <= 20, `name length: ${c.name}`);
    if (c.status === "ready") {
      assert.ok(c.slaMinutes >= 5, `sla: ${c.service}`);
      assert.ok(globalDescription(c).length <= MAX_DESCRIPTION, `desc: ${c.service}`);
    }
  }
});

// ---- ACP Listing Audit (외부 API는 가짜 fetch로 대체) ----
import { runListingAudit } from "../src/services/listing.js";
import { precheck } from "../src/services/index.js";

const ME = "0x14bf7536eef7f4a46f28aad78bd714f0391f4dee";
function fakeFetch({ visible }) {
  const me = { name: "Tidy Data Desk", walletAddress: ME, createdAt: "2026-11-25T00:00:00Z", imageUrl: "https://x/Square.png", socials: [], description: "Deterministic data services for AI agents: cleaning, conversion, validation.",
    offerings: [{ name: "Data Cleaning", description: "Deterministic CSV/JSON cleanup with self-QA and sha256, before/after samples.", priceValue: "0.50", priceType: "fixed", slaMinutes: 10, requirements: { type: "object" } }] };
  const rival = (n, p, d) => ({ name: n, walletAddress: "0x" + String(n.length).repeat(40).slice(0, 40), createdAt: "2026-10-01T00:00:00Z", offerings: [{ name: "data cleaning", description: d, priceValue: String(p), priceType: "fixed" }] });
  const rivals = [rival("A1", 0.1, "data cleaning dedupe normalize csv"), rival("B22", 0.2, "data cleaning dedupe normalize excel"), rival("C333", 0.3, "data cleaning dedupe normalize json")];
  const calls = [];
  const f = async (url) => {
    calls.push(url);
    const body = url.includes("/agents/wallet/") ? { data: me } : { data: visible ? [me, ...rivals] : rivals };
    return { ok: true, status: 200, json: async () => body };
  };
  f.calls = calls;
  return f;
}

test("Listing Audit: 검색 미노출이면 critical, 가격·키워드·프로필 문제를 우선순위로", async () => {
  const fetch = fakeFetch({ visible: false });
  const r = await runListingAudit({ wallet: ME }, { fetch });
  assert.equal(r.summary.visibleByName, false);
  assert.equal(r.issues[0].severity, "critical");
  assert.equal(r.issues[0].area, "visibility");
  assert.ok(r.issues.some((i) => i.area === "price"));
  assert.ok(r.market[0].missingKeywords.includes("dedupe"));
  assert.equal(r.market[0].priceMedianUsdc, 0.2);
  assert.ok(r.issues.some((i) => i.problem.includes("placeholder image")));
  assert.ok(fetch.calls.length <= 8);
  const ok = await runListingAudit({ wallet: ME }, { fetch: fakeFetch({ visible: true }) });
  assert.equal(ok.summary.visibleByName, true);
  assert.ok(ok.summary.score > r.summary.score);
});

test("Listing Audit: 예산 제시 전엔 입력 검증만(외부 호출 없음), 납품은 비동기 처리 + QA", async () => {
  const pre = precheck("listing-audit", { wallet: ME }, L);
  assert.equal(pre.ok, true);
  assert.equal(precheck("listing-audit", { wallet: "nope" }, L).ok, false);
  assert.equal(precheck("listing-audit", {}, L).ok, false);
  const f = await fulfil("j5", "listing-audit", { wallet: ME }, { ...L, fetch: fakeFetch({ visible: false }) });
  assert.ok(f.ok && f.qa.passed);
  assert.equal(resolveService({ wallet: ME }), "listing-audit");
});

// ---- 출시 대기열 ----
import { processLaunchQueue } from "../src/growth/launchQueue.js";
test("출시 대기열: 승인 없으면 보류, 승인 시 1회만 출시, 마켓에 이미 있으면 기록만", async () => {
  const mk = (approved, listed = []) => {
    const created = [];
    return {
      created,
      args: {
        cfg: { offerings: [], policy: { growth: { launchQueue: ["listing-audit", "no-such"] } } },
        store: { state: { launched: [] }, save() {} },
        guard: { isApproved: (a) => approved && a === "auto-launch" },
        ops: { listOfferings: async () => listed, createOffering: async (o) => (created.push(o.name), { id: "new1" }) },
      },
    };
  };
  const a = mk(false);
  assert.equal((await processLaunchQueue(a.args))[0].result, "pending approval (auto-launch)");
  assert.equal(a.created.length, 0);
  const b = mk(true);
  const r = await processLaunchQueue(b.args);
  assert.equal(r[0].result, "launched");
  assert.equal(r[1].result, "not ready in catalog");
  assert.deepEqual(b.created, ["ACP Listing Audit"]);
  await processLaunchQueue(b.args); // 두 번째 실행: 이미 판매 중 → 중복 등록 없음
  assert.equal(b.created.length, 1);
  const c = mk(true, [{ name: "ACP Listing Audit", id: "old" }]);
  const r2 = await processLaunchQueue(c.args);
  assert.equal(r2[0].result, "recorded (already listed)");
  assert.equal(c.created.length, 0);
});
