// 자율 성장 시스템 테스트: 가격 안전장치, 피드백 판단, 신상품 프리셋, 성장 사이클, 자산관리
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { guardPrice, bounds, costFloor } from "../src/growth/priceGuard.js";
import { classify, collect, decide } from "../src/growth/feedback.js";
import { CATALOG, toOffering, applyPreset } from "../src/growth/catalog.js";
import { runGrowthCycle } from "../src/growth/cycle.js";
import { treasuryReport } from "../src/growth/treasury.js";
import { fulfil, registerOfferings, resolveService } from "../src/services/index.js";
import { Store } from "../src/core/store.js";
import { Guard } from "../src/core/guard.js";
import { loadConfig } from "../src/config.js";

const cfg0 = loadConfig();
const policy = cfg0.policy;
const L = { maxInputBytes: 1e6, maxRows: 2e4, maxDeliverableBytes: 5e5 };
const day = 86400e3;

test("가격 가드: 1회 변동폭 ±10%, 하한(정책·원가·기준가 -30%), 상한 2배", () => {
  const p = { service: "x", priceUsdc: 0.3, basePriceUsdc: 0.3 };
  assert.equal(guardPrice({ product: p, requested: 0.01, policy }).priceUsdc, 0.27); // -10% 캡
  assert.equal(guardPrice({ product: p, requested: 9, policy }).priceUsdc, 0.33); // +10% 캡
  assert.equal(costFloor({ protocolFeeRate: 0.2 }), 0.04); // 0.03 / 0.8 = 0.0375 → 0.04
  assert.equal(bounds(p, policy).floor, 0.21); // 0.3 × 0.7
  assert.equal(bounds(p, policy).ceiling, 0.6);
});

test("가격 가드: 무한 인하 방지 — 매주 인하 요청을 반복해도 기준가 -30%에서 멈춤", () => {
  const p = { service: "x", priceUsdc: 0.3, basePriceUsdc: 0.3 };
  const history = [];
  let now = Date.parse("2026-01-01");
  for (let week = 0; week < 20; week++) {
    const g = guardPrice({ product: p, requested: p.priceUsdc * 0.5, history, policy, now: new Date(now), evidenceChanged: true });
    if (g.changed) (history.push({ service: "x", at: new Date(now).toISOString(), from: p.priceUsdc, to: g.priceUsdc }), (p.priceUsdc = g.priceUsdc));
    now += 7 * day;
  }
  assert.equal(p.priceUsdc, 0.21);
  assert.ok(history.length <= 4);
});

test("가격 가드: 쿨다운 7일, 근거 없는 연속 인하 금지", () => {
  const p = { service: "x", priceUsdc: 0.27, basePriceUsdc: 0.3 };
  const history = [{ service: "x", at: "2026-01-01T00:00:00Z", from: 0.3, to: 0.27 }];
  assert.match(guardPrice({ product: p, requested: 0.2, history, policy, now: new Date("2026-01-03") }).blocked, /cooldown/);
  assert.match(guardPrice({ product: p, requested: 0.2, history, policy, now: new Date("2026-01-20"), evidenceChanged: false }).blocked, /consecutive decrease/);
  assert.equal(guardPrice({ product: p, requested: 0.29, history, policy, now: new Date("2026-01-20"), evidenceChanged: false }).priceUsdc, 0.29); // 인상은 허용
});

test("피드백 분류: 품질·가격·칭찬·기능요청 태그", () => {
  assert.deepEqual(classify("The output is wrong, rows missing").categories, ["quality_bug"]);
  assert.ok(classify("Too expensive").categories.includes("price"));
  assert.deepEqual(classify("Can you support Excel xlsx files?").tags, ["format:xlsx"]);
  assert.ok(classify("great, thanks").categories.includes("praise"));
});

const M = (o = {}) => ({ orders: 0, completed: 0, rejected: 0, failed: 0, declined: 0, feedback: { quality_bug: 0, price: 0, speed: 0, praise: 0, feature_request: 0 }, tags: {}, samples: [], lastOrderAt: null, ...o });

test("판단: 품질 문제 → 보완(patch) + 가격 동결 (품질 문제를 가격 인하로 덮지 않음)", () => {
  const d = decide("data-clean", M({ orders: 5, completed: 3, rejected: 2, feedback: { quality_bug: 0, price: 5, speed: 0, praise: 0, feature_request: 0 } }), { currentPrice: 0.3 });
  assert.equal(d.decision, "patch");
  assert.equal(d.priceAction, "hold");
  assert.equal(d.backlog[0].type, "patch");
});

test("판단: 같은 기능 요청 3회 이상 → 업그레이드, 출시 후 1단계 인상", () => {
  const d = decide("data-transform", M({ tags: { "format:xlsx": 3 } }), { currentPrice: 0.25 });
  assert.equal(d.decision, "upgrade");
  assert.equal(d.priceAction, "hold");
  assert.equal(d.backlog[0].tag, "format:xlsx");
  assert.equal(decide("data-transform", M(), { currentPrice: 0.25, upgradeShipped: true }).priceAction, "increase");
});

test("판단: 수요 강함 → 인상 / 주문 없음+경쟁 저가 → 인하 / 주문 없음+경쟁 없음 → 유지", () => {
  assert.equal(decide("s", M({ orders: 25, completed: 25 }), { currentPrice: 0.2 }).priceAction, "increase");
  const now = new Date("2026-02-01");
  assert.equal(decide("s", M({ lastOrderAt: "2026-01-01T00:00:00Z" }), { currentPrice: 0.3, competitorLowest: 0.2, now }).priceAction, "decrease");
  assert.equal(decide("s", M(), { currentPrice: 0.3, competitorLowest: null, now }).priceAction, "hold");
});

test("피드백 수집: 메시지·거절·사전거절 신호 → 상품별 지표·태그", () => {
  const now = new Date("2026-02-01T00:00:00Z");
  const at = "2026-01-30T00:00:00Z";
  const state = {
    jobs: { 1: { service: "data-clean", status: "rejected", createdAt: at }, 2: { service: "data-clean", status: "completed", createdAt: at } },
    feedback: [{ at, service: "data-clean", source: "rejection", text: "wrong date format" }, { at, service: "data-clean", source: "message", text: "please support xlsx" }],
    signals: [{ at, kind: "invalid_request", code: "BAD_FORMAT", detail: "Unsupported format: xlsx", service: "data-clean" }],
  };
  const m = collect(state, { now })["data-clean"];
  assert.equal(m.orders, 2);
  assert.equal(m.rejected, 1);
  assert.equal(m.feedback.quality_bug, 1);
  assert.equal(m.tags["format:xlsx"], 2);
});

test("신상품 프리셋: 카탈로그 ready 상품이 기존 엔진으로 동작", () => {
  const ready = CATALOG.filter((c) => c.status === "ready").map(toOffering);
  registerOfferings(ready);
  const r = fulfil("j", "email-list-clean", { data: "Name,Email\nKim,KIM@x.com\nKim2,kim@x.com\n" }, L);
  assert.equal(r.ok, true);
  assert.equal(JSON.parse(r.deliverable.text).summary.rowsOut, 1);
  assert.deepEqual(applyPreset({ operations: [{ op: "sort", by: "a" }] }, { operations: [{ op: "flatten" }], outputFormat: "csv" }), { operations: [{ op: "flatten" }, { op: "sort", by: "a" }], outputFormat: "csv" });
});

function fakeOps({ agents = [] } = {}) {
  const calls = [];
  return {
    calls,
    async address() { return "0xME"; },
    async browse() { return agents; },
    async listOfferings() { return [{ id: "o1", name: "Data Cleaning" }, { id: "o2", name: "Data Transform" }, { id: "o3", name: "Data Validation" }]; },
    async createOffering(o) { calls.push(["create", o.name, o.priceUsdc]); return { id: "new-" + o.service }; },
    async updateOfferingPrice(id, p) { calls.push(["price", id, p]); },
  };
}

// 자동 가격 조정 경로 시험: 사용량 우선 모드(지정가 유지)는 끄고 시험 (모드 켜짐 동작은 usage-first.test.js와 아래 보류 시험)
function setup({ usageFirst = false } = {}) {
  const dir = mkdtempSync(join(tmpdir(), "growth-"));
  const store = new Store(dir);
  const cfg = { ...cfg0, policy: { ...cfg0.policy, usageFirst: { ...cfg0.policy.usageFirst, enabled: usageFirst } }, offerings: JSON.parse(JSON.stringify(cfg0.offerings)) };
  return { store, cfg, guard: new Guard(store, cfg.policy), dir };
}

test("성장 사이클: 승인 없으면 출시·가격변경 보류, 승인 시 주 1개 출시", async () => {
  const { store, cfg, guard, dir } = setup();
  const ops = fakeOps();
  const r1 = await runGrowthCycle({ store, cfg, ops, guard, now: new Date("2026-03-01"), reportDir: join(dir, "g") });
  assert.match(r1.launch.result, /pending approval/);
  assert.equal(ops.calls.length, 0);
  guard.approve("auto-launch", "test");
  const r2 = await runGrowthCycle({ store, cfg, ops, guard, now: new Date("2026-03-02") });
  assert.equal(r2.launch.result, "launched");
  assert.equal(cfg.offerings.length, 4);
  const r3 = await runGrowthCycle({ store, cfg, ops, guard, now: new Date("2026-03-03") });
  assert.equal(r3.launch, null); // 주 1개 한도
  const r4 = await runGrowthCycle({ store, cfg, ops, guard, now: new Date("2026-03-10") });
  assert.equal(r4.launch.result, "launched");
  assert.equal(ops.calls.filter((c) => c[0] === "create").length, 2);
  assert.ok(r1.products.every((p) => p.priceResult === "unchanged")); // 주문·경쟁 데이터 없음 → 가격 유지
});

test("성장 사이클: 사용량 우선 모드면 지정가 상품은 경쟁가가 바뀌어도 자동 가격 조정 보류", async () => {
  const { store, cfg, guard } = setup({ usageFirst: true });
  guard.approve("price-change", "test");
  const agents = [{ name: "Cheap", walletAddress: "0xC", offerings: [{ name: "CSV cleaner", description: "data cleaning for csv tables", priceType: "fixed", priceValue: 0.001 }] }];
  const r = await runGrowthCycle({ store, cfg, ops: fakeOps({ agents }), guard, now: new Date("2026-04-01") });
  assert.equal((store.state.priceHistory || []).length, 0);
  const clean = r.products?.find((p) => p.service === "data-clean");
  if (clean) assert.equal(clean.priceResult, "usage-first: admin price held");
});

test("성장 사이클: 경쟁가가 더 싸면 중앙값까지 맞추되 절대 하한(0.05) 아래로는 절대 안 내려감", async () => {
  const { store, cfg, guard } = setup();
  guard.approve("price-change", "test");
  const agents = [{ name: "Cheap", walletAddress: "0xC", offerings: [
    { name: "Data cleaning pro", description: "csv data cleaning", priceType: "fixed", priceValue: 0.01 },
    { name: "CSV cleaner", description: "data cleaning for csv tables", priceType: "fixed", priceValue: 0.2 },
    { name: "Table cleanup", description: "cleanup data table rows", priceType: "fixed", priceValue: 0.4 },
  ] }];
  const ops = fakeOps({ agents });
  await runGrowthCycle({ store, cfg, ops, guard, now: new Date("2026-04-01") });
  const clean = cfg.offerings.find((o) => o.service === "data-clean");
  assert.equal(clean.priceUsdc, 0.2); // 중앙값 0.2로 맞춤 (최저 0.01은 따라가지 않음)
  // 경쟁가가 계속 내려가도 절대 하한 0.05 아래로는 안 내려감
  let now = Date.parse("2026-04-08");
  for (const v of [0.1, 0.03, 0.01, 0.001]) {
    agents[0].offerings.forEach((o) => (o.priceValue = v));
    await runGrowthCycle({ store, cfg, ops, guard, now: new Date(now) });
    now += 7 * day;
  }
  assert.equal(clean.priceUsdc, 0.05);
  assert.ok(store.state.priceHistory.every((h) => h.to >= 0.05));
  // 이미 경쟁가 이하이면 변경 없음 (덤핑 금지)
  const before = store.state.priceHistory.length;
  await runGrowthCycle({ store, cfg, ops, guard, now: new Date(now + 7 * day) });
  assert.equal(store.state.priceHistory.length, before);
});

test("성장 사이클: 거절 반복 → 보완 백로그, 가격 동결 / 모의 실행은 아무것도 바꾸지 않음", async () => {
  const { store, cfg, guard } = setup();
  guard.approve("price-change", "test");
  const at = "2026-05-05T00:00:00Z";
  for (let i = 0; i < 4; i++) store.state.jobs[i] = { service: "data-validate", status: i < 2 ? "rejected" : "completed", createdAt: at };
  store.state.feedback.push({ at, service: "data-validate", source: "rejection", text: "wrong result" });
  const ops = fakeOps();
  const r = await runGrowthCycle({ store, cfg, ops, guard, now: new Date("2026-05-07"), dryRun: true });
  const v = r.products.find((p) => p.service === "data-validate");
  assert.equal(v.decision, "patch");
  assert.equal(v.priceResult, "unchanged");
  assert.ok(r.backlog.some((b) => b.type === "patch" && b.service === "data-validate"));
  assert.equal(ops.calls.length, 0);
});

test("자산관리: 제안만 생성(승인 필요), 토큰발행·트레이딩 제안 없음", () => {
  const state = { ledger: Array.from({ length: 12 }, () => ({ type: "revenue", netUsdc: 2, at: new Date().toISOString() })), jobs: {}, wallet: { usdc: 30 } };
  const t = treasuryReport({ state, policy });
  assert.equal(t.availableUsdc, 28);
  assert.ok(t.proposals.length >= 4);
  assert.ok(t.proposals.every((p) => p.requiresApproval));
  assert.ok(!t.proposals.some((p) => /token|trade|트레이딩|토큰 발행|swap/i.test(p.title)));
});

test("운영 상태 덧씌우기: 코드 업데이트 후에도 가격 변경·출시 상품 유지", async () => {
  const { loadConfig, applyRuntimeOverlay } = await import("../src/config.js");
  const cfg = loadConfig();
  const state = { launched: [{ service: "email-list-clean" }, { service: "unknown-x" }], priceHistory: [{ service: "data-clean", at: "2026-01-01T00:00:00Z", from: 0.3, to: 0.27 }] };
  applyRuntimeOverlay(cfg, state);
  assert.deepEqual(cfg.offerings.map((o) => o.service), ["data-clean", "data-transform", "data-validate", "email-list-clean"]);
  assert.equal(cfg.offerings[0].priceUsdc, 0.27);
  assert.equal(cfg.offerings[0].basePriceUsdc, 0.3); // 기준가는 정의값 유지 → 하한 계산 기준 불변
  applyRuntimeOverlay(cfg, state); // 반복 적용해도 중복 없음
  assert.equal(cfg.offerings.length, 4);
});

test("신규 엔진 JSON Schema 생성기: 타입·필수·널허용·enum·중첩 추론, 검수 스키마 연계", async () => {
  const { runSchemaInfer } = await import("../src/services/schema.js");
  const { runValidate } = await import("../src/services/validate.js");
  const csv = "id,email,plan,amount,joined,active\n1,a@x.com,pro,10.5,2024-01-02,true\n2,b@x.com,free,,2024-02-03,false\n3,c@x.com,pro,3,2024-03-04,true\n4,d@x.com,free,7,2024-04-05,true\n5,e@x.com,pro,1,2024-05-06,false\n6,f@x.com,free,2,2024-06-07,true\n";
  const r = runSchemaInfer({ data: csv }, L);
  const p = r.jsonSchema.items.properties;
  assert.equal(p.id.type, "integer");
  assert.deepEqual([p.email.type, p.email.format], ["string", "email"]);
  assert.deepEqual(p.plan.enum, ["free", "pro"]);
  assert.deepEqual(p.amount.type, ["number", "null"]);
  assert.equal(p.joined.format, "date");
  assert.ok(!r.jsonSchema.items.required.includes("amount"));
  assert.equal(r.validationSchema.columns.id.unique, true);
  // 생성된 검수 스키마로 같은 데이터를 검수하면 통과해야 함 (자기 일관성)
  assert.equal(runValidate({ data: csv, schema: r.validationSchema }, L).summary.valid, true);
  const nested = runSchemaInfer({ data: [{ user: { name: "A", tags: ["x"] } }, { user: { name: "B", tags: [] } }] }, L);
  assert.equal(nested.jsonSchema.items.properties.user.properties.name.type, "string");
  assert.equal(nested.jsonSchema.items.properties.user.properties.tags.type, "array");
  // 납품 파이프라인(자동검수·해시) 통과 + 카탈로그 ready
  const f = fulfil("j", "schema-infer", { data: csv }, L);
  assert.equal(f.ok, true);
  assert.ok(f.qa.checks.some((c) => c.name === "schema_shape" && c.passed));
  assert.equal(CATALOG.find((c) => c.service === "schema-infer").status, "ready");
  assert.throws(() => runSchemaInfer({ data: "a\n" }, L), /No rows/);
});

test("경쟁가 비교: 비교 규칙이 없는 상품도 사이클이 중단되지 않음", async () => {
  const { findComparable } = await import("../src/core/pricing.js");
  const agents = [{ name: "A", walletAddress: "0xA", offerings: [{ name: "JSON Schema generator", description: "infer schema", priceType: "fixed", priceValue: 0.3 }] }];
  assert.deepEqual(findComparable(agents, "unknown-service"), []);
  assert.equal(findComparable(agents, "schema-infer")[0].priceUsdc, 0.3);
});

test("신규 엔진 Dataset Diff: 키 자동감지·셀 변경·추가/삭제·열 변화·대사 검수", async () => {
  const { runDiff } = await import("../src/services/diff.js");
  const base = "id,name,price,stock\n1,Apple,1.00,10\n2,Banana,0.50,5\n3,Cherry,3.00,0\n";
  const cmp = "id,name,price,color\n1,Apple,1.0,red\n2,Banana,0.55,yellow\n4,Durian,9.00,green\n";
  const r = runDiff({ base, compare: cmp }, L);
  assert.deepEqual(r.summary.key, ["id"]);
  assert.deepEqual([r.summary.added, r.summary.removed, r.summary.changed, r.summary.unchanged], [1, 1, 1, 1]); // 1.00 vs 1.0 은 숫자로 같음
  assert.deepEqual(r.changed[0].changes, { price: { from: "0.50", to: "0.55" } });
  assert.deepEqual(r.columns, { added: ["color"], removed: ["stock"], shared: ["id", "name", "price"] });
  assert.equal(runDiff({ base, compare: cmp, options: { numericTolerance: 0.1 } }, L).summary.changed, 0);
  // 키 없음: 전체 행(중복 포함) 비교
  const r2 = runDiff({ base: "a,b\nx,1\nx,1\ny,2\n", compare: "a,b\nx,1\nz,3\n" }, L);
  assert.equal(r2.summary.mode, "row");
  assert.deepEqual([r2.summary.added, r2.summary.removed, r2.summary.unchanged], [1, 2, 1]);
  // 오류: 키 중복, 키 없음
  assert.throws(() => runDiff({ base: "id,v\n1,a\n1,b\n", compare: "id,v\n1,a\n", key: "id" }, L), /Duplicate key/);
  assert.throws(() => runDiff({ base, compare: cmp, key: "nope" }, L), /Key column/);
  // 납품 파이프라인·라우팅·카탈로그
  const f = fulfil("j", "data-diff", { base, compare: cmp }, L);
  assert.equal(f.ok, true);
  assert.ok(f.qa.checks.filter((c) => /reconcile/.test(c.name)).every((c) => c.passed));
  assert.equal(resolveService({ base, compare: cmp }, null, []), "data-diff");
  assert.equal(CATALOG.find((c) => c.service === "data-diff").status, "ready");
});

test("경쟁 상품 판별 오탐 방지: 무관 상품·시험용 상품 제외, 실제 유사 상품은 포함", async () => {
  const { findComparable } = await import("../src/core/pricing.js");
  const agents = [{ name: "X", walletAddress: "0xX", offerings: [
    { name: "cryptonews", description: "normalized crypto news headlines", priceType: "fixed", priceValue: 0.01 },
    { name: "Test 1", description: "csv data cleaning", priceType: "fixed", priceValue: 0.001 },
    { name: "JSON Cleanup", description: "json cleanup and normalize json records", priceType: "fixed", priceValue: 0.02 },
    { name: "CSV cleaner", description: "data cleaning for csv tables", priceType: "fixed", priceValue: 0.05 },
  ] }];
  assert.deepEqual(findComparable(agents, "data-clean").map((c) => c.offering), ["JSON Cleanup", "CSV cleaner"]);
});

test("시장 분석: 실적 정보가 없으면 0이 아닌 null로 표기", async () => {
  const { analyzeMarket } = await import("../src/growth/research.js");
  const m = analyzeMarket({ offerings: [{ queries: ["csv"], priceUsdc: 0.1, successfulJobCount: null }] });
  assert.equal(m.categories.csv.totalSuccessfulJobs, null);
});

test("신상품 점수: 카테고리 공급이 많아도 직접 경쟁이 없는 후보는 출시 기준 통과", async () => {
  const { scoreCandidates } = await import("../src/growth/research.js");
  const market = { empty: false, categories: { csv: { offerings: 200, totalSuccessfulJobs: null }, json: { offerings: 139, totalSuccessfulJobs: null } } };
  const needs = { topKeywords: [] };
  const cands = CATALOG.filter((c) => ["data-diff", "schema-infer"].includes(c.service));
  const noDirect = scoreCandidates(cands, { market, needs });
  const withDirect = scoreCandidates(cands, { market, needs, directCompetitors: { "data-diff": 0, "schema-infer": 8 } });
  assert.equal(withDirect[0].service, "data-diff");
  assert.ok(withDirect[0].score >= 50); // 빈 시장 → 출시 대상
  assert.ok(withDirect[1].score < 50); // 경쟁 8개 → 보류
  assert.ok(noDirect.find((c) => c.service === "data-diff").score <= withDirect[0].score);
});

test("가격 가드 match 모드: 인하만, 경쟁 중앙값까지, 절대 하한 유지", () => {
  const p = { service: "x", priceUsdc: 0.27, basePriceUsdc: 0.3 };
  assert.equal(guardPrice({ product: p, requested: 0.2, policy, mode: "match" }).priceUsdc, 0.2);
  assert.equal(guardPrice({ product: p, requested: 0.01, policy, mode: "match" }).priceUsdc, 0.05);
  assert.equal(guardPrice({ product: p, requested: 0.5, policy, mode: "match" }).changed, false); // 인상은 match 대상 아님
});

test("재투자 구조: 순매출 자동 배분(50/30/20), 풀 한도 내 ROI 순 추천, 집행분 차감, 투기성 항목 없음", async () => {
  const { reinvestPlan, REINVEST_MENU } = await import("../src/growth/reinvest.js");
  const state = { ledger: [{ type: "revenue", netUsdc: 8 }, { type: "revenue", netUsdc: 2 }, { type: "reinvest", id: "erc8004", usdc: 0.5 }], reinvestApprovals: [] };
  const r = reinvestPlan({ state, policy });
  assert.equal(r.netRevenueTotalUsdc, 10);
  assert.deepEqual([r.profitReserveUsdc, r.reinvestPoolUsdc, r.opsBufferUsdc], [5, 3, 2]);
  assert.equal(r.poolAvailableUsdc, 2.5);
  assert.ok(r.recommended.every((m) => m.costUsdc <= 2.5 && !m.executed));
  assert.equal(r.recommended[0].roi >= r.recommended.at(-1).roi, true);
  assert.ok(!REINVEST_MENU.some((m) => /token|trade|swap|defi|토큰|트레이딩/i.test(m.title)));
  assert.equal(reinvestPlan({ state: { ledger: [] }, policy }).poolAvailableUsdc, 0);
});

test("신규 엔진 PII 마스킹: 탐지·3가지 모드·원본 미포함·ID 열 보존·잔존 검사", async () => {
  const { runPiiMask, residualPii } = await import("../src/services/pii.js");
  const csv = "order_id,name,email,phone,rrn,card,memo\n100023456789,김철수,chulsoo.kim@example.com,010-1234-5678,900101-1234567,4111 1111 1111 1111,call +82 10 9876 5432 or a@b.io\n";
  const m = runPiiMask({ data: csv }, L);
  assert.match(m.output.data, /^order_id,/);
  assert.match(m.output.data, /100023456789,김\*\*,c\*+\.\*+@example\.com,010-\*\*\*\*-5678,900101-1\*{6},\*{4} \*{4} \*{4} 1111,/);
  assert.deepEqual(m.findingsByType, { name: 1, email: 2, phone: 2, kr_rrn: 1, card: 1 });
  for (const mode of ["mask", "hash", "redact"]) {
    const r = runPiiMask({ data: csv, options: { mode, salt: "x" } }, L);
    const all = JSON.stringify(r);
    for (const original of ["chulsoo.kim@example.com", "1234-5678", "900101-1234567", "4111 1111 1111 1111", "김철수", "a@b.io"]) assert.ok(!all.includes(original), `${mode}: ${original} leaked`);
    assert.deepEqual(residualPii(all), []);
  }
  // 해시 모드는 결정적(같은 값 → 같은 토큰)
  const h1 = runPiiMask({ data: "email\nx@y.com\nx@y.com\n", options: { mode: "hash", salt: "s" } }, L).output.data.split("\n");
  assert.equal(h1[1], h1[2]);
  // 원본이 남으면 납품 거부 (자동 검수)
  assert.deepEqual(residualPii("contact x@y.com 4111111111111111"), ["email", "card"]);
  const f = fulfil("j", "pii-mask", { data: csv }, L);
  assert.equal(f.ok, true);
  assert.ok(f.qa.checks.some((c) => c.name === "no_residual_pii" && c.passed));
  assert.throws(() => runPiiMask({ data: csv, options: { mode: "encrypt" } }, L), /mode/);
});

test("PII 글로벌 업그레이드: IBAN·CPF·중국 신분증·SSN 체크섬 탐지, 잘못된 번호·0 반복 숫자는 무시", async () => {
  const { runPiiMask, residualPii } = await import("../src/services/pii.js");
  const csv = "id,iban,cpf,cn,ssn\n1,DE89 3704 0044 0532 0130 00,529.982.247-25,11010519491231002X,123-45-6789\n2,0000000000000000,111.111.111-11,110105194912310021x,000-12-3456\n";
  const r = runPiiMask({ data: csv }, L);
  assert.deepEqual(r.findingsByType, { iban: 1, br_cpf: 1, cn_id: 1, us_ssn: 1 });
  const all = JSON.stringify(r);
  for (const v of ["DE89 3704 0044 0532 0130 00", "529.982.247-25", "11010519491231002X", "123-45-6789"]) assert.ok(!all.includes(v), v);
  assert.match(r.output.data, /2,0000000000000000,111\.111\.111-11,/); // 유효하지 않은 값은 그대로
  assert.deepEqual(residualPii(all), []);
  assert.equal(CATALOG.find((c) => c.service === "pii-mask").version, "1.1.0");
});

test("글로벌 설명: 500자 제한 준수, 다국어 키워드 부착, 중복 없음, 프리셋은 엔진 키워드", async () => {
  const { globalDescription, MAX_DESCRIPTION, SHORT } = await import("../src/growth/global.js");
  for (const svc of Object.keys(SHORT)) {
    const d = globalDescription({ service: svc, description: "long ".repeat(200) });
    assert.ok(d.length <= MAX_DESCRIPTION, `${svc}: ${d.length}`);
    assert.match(d, /Multilingual: /);
    assert.equal(globalDescription({ service: svc, description: d }), d);
  }
  assert.match(globalDescription({ service: "csv-to-json", engine: "data-transform", description: "x" }), /数据格式转换/);
  assert.ok(globalDescription({ service: "unknown", description: "y".repeat(900) }).length <= MAX_DESCRIPTION);
});
