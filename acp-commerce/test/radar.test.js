import { test } from "node:test";
import assert from "node:assert/strict";
import { classify, inflowSummary, marketMap, scoreOpportunities, proposeActions, updateBacklog, descriptionLift, scoreDescription,
  priceLadder, benchmarkSellers, benchmarkActions, customerMap, radarReport, benchmarkReport, customerReport, unclassifiedNeeds, TAXONOMY } from "../src/growth/radar.js";

const NOW = new Date("2026-12-20T00:00:00Z");
const ME = "0xme";
const off = (name, description, priceValue, extra = {}) => ({ name, description, priceValue, slaMinutes: 5, requirements: { properties: { a: {}, b: {} } }, ...extra });
const AGENTS = [
  { name: "PriceGuy", walletAddress: "0xA1", lastActiveAt: "2026-12-19T00:00:00Z", rating: 5, offerings: [off("OHLC Check", "Input OHLC candles, returns JSON report of stale price bars in seconds. Save failed trades.", 0.01), off("Price Feed Pro", "market data oracle validation", 0.2), off("Quote Audit", "quote ticker audit", 0.1)] },
  { name: "SignalBot", walletAddress: "0xA2", lastActiveAt: "2026-12-19T00:00:00Z", offerings: [off("Alpha Signal", "trading bot entry signal", 1)] },
  { name: "Idle Feeds", walletAddress: "0xA3", lastActiveAt: "2026-06-01T00:00:00Z", offerings: [off("Candle Feed", "ohlc candle feed", 0.3)] },
  { name: "Buyer Fund", walletAddress: "0xB1", description: "autonomous portfolio agent needing market data and price feed checks", offerings: [] },
  { name: "Us", walletAddress: ME, offerings: [off("Mine", "csv data cleaning", 0.05)] },
];
const INFLOWS = {
  "0xa1": inflowSummary([{ at: "2026-12-18T00:00:00Z", usdc: 0.009, from: "0xP1" }, { at: "2026-12-17T00:00:00Z", usdc: 0.009, from: "0xP2" }, { at: "2026-10-01T00:00:00Z", usdc: 5, from: "0xP1" }], NOW),
  "0xa2": inflowSummary([{ at: "2026-12-18T00:00:00Z", usdc: 1, from: "0xP1" }], NOW),
};

test("radar: 분류·30일 입금 요약·금지 분야 식별", () => {
  assert.deepEqual(classify("ohlc stale price oracle"), ["market-data"]);
  assert.ok(classify("trading bot entry signal").includes("trading-signals"));
  assert.ok(classify("launch token presale").includes("token-launch"));
  assert.deepEqual(INFLOWS["0xa1"], { tx30: 2, usdc30: 0.02, payers: { "0xp1": 1, "0xp2": 1 } }); // 10월 입금은 30일 밖
  assert.equal(TAXONOMY.filter((t) => t.gate === "forbidden").length, 4);
});

test("radar: 시장 지도는 우리 지갑을 빼고 판매자·입금·구매자 언급·결제 지갑을 센다", () => {
  const m = marketMap(AGENTS, { inflows: INFLOWS, ours: ["csv-to-json"], me: ME, now: NOW });
  const md = m.categories["market-data"];
  assert.equal(m.agents, 4);
  assert.equal(md.sellers, 2);
  assert.equal(md.paid30, 1);
  assert.equal(md.payers, 2);
  assert.equal(md.active30, 1);
  assert.equal(md.buyerMentions, 1);
  assert.equal(md.ours, 0);
  assert.equal(m.categories["data-cleaning"].ours, 1);
});

test("radar: 금지 분야는 점수에서 제외, 신호 있는 분야는 신상품 제안·백로그 등록", () => {
  const m = marketMap(AGENTS, { inflows: INFLOWS, ours: [], me: ME, now: NOW });
  const opps = scoreOpportunities(m);
  const sig = opps.find((o) => o.id === "trading-signals");
  assert.equal(sig.score, null);
  assert.match(sig.excluded, /제외/);
  const md = opps.find((o) => o.id === "market-data");
  assert.ok(md.score > opps.find((o) => o.id === "privacy").score);
  const acts = proposeActions(opps, { catalog: [] });
  const np = acts.find((a) => a.category === "market-data");
  assert.equal(np.kind, "new-product");
  assert.equal(np.spec.service, "price-feed-check");
  assert.ok(np.spec.priceUsdc >= 0.02);
  assert.ok(!acts.some((a) => ["trading-signals", "token-launch", "gambling", "advice"].includes(a.category)));
  const tax = acts.find((a) => a.category === "tax-advice");
  if (tax) assert.equal(tax.approval, "관리자 승인 필요");
  const bl = updateBacklog([], acts, { catalog: [], now: NOW });
  const it = bl.find((x) => x.id === "price-feed-check");
  assert.equal(it.stage, "idea");
  const bl2 = updateBacklog(bl, acts, { catalog: [{ service: "price-feed-check", status: "ready" }], queue: ["price-feed-check"], now: NOW });
  assert.equal(bl2.find((x) => x.id === "price-feed-check").stage, "queued");
  const bl3 = updateBacklog(bl2, [], { catalog: [], live: ["price-feed-check"], now: NOW });
  assert.equal(bl3.find((x) => x.id === "price-feed-check").stage, "live");
});

test("radar: 우리 상품이 있고 경쟁자만 입금되면 재포지셔닝, 투기성 키워드는 추천하지 않음", () => {
  const agents = [{ name: "X", walletAddress: "0xA9", offerings: [off("Token Safe Diff Scanner", "dataset diff compare csv", 0.02), off("Crypto Diff", "csv diff", 0.02)] }];
  const m = marketMap(agents, { inflows: { "0xa9": inflowSummary([{ at: "2026-12-19T00:00:00Z", usdc: 0.02, from: "0xP" }], NOW) }, ours: ["data-diff"], now: NOW });
  const acts = proposeActions(scoreOpportunities(m));
  const rp = acts.find((a) => a.kind === "reposition" && a.category === "data-cleaning");
  assert.ok(rp);
  assert.ok(rp.suggest.keywords.includes("diff"));
  for (const w of ["token", "safe", "scanner", "crypto"]) assert.ok(!rp.suggest.keywords.includes(w), w);
});

test("radar: 벤치마크 — 미끼상품(입문가) 탐지, 설명 패턴 배수, 우리 설명 점수, 결제 지갑 지도", () => {
  assert.deepEqual(priceLadder([{ priceValue: 0.01 }, { priceValue: 0.2 }, { priceValue: 0.1 }]), { count: 3, min: 0.01, median: 0.1, max: 0.2, entryRatio: 0.1, hasLeader: true });
  const bench = benchmarkSellers(AGENTS, INFLOWS, { me: ME });
  assert.equal(bench.paid.n, 2);
  assert.equal(bench.top[0].name, "PriceGuy"); // 결제 지갑 2곳 > 1곳
  assert.equal(bench.top[0].payers, 2);
  assert.equal(bench.paid.entryPrice, 0.505);
  const lift = descriptionLift(AGENTS, INFLOWS, { me: ME });
  assert.equal(lift.paidSellers, 2);
  assert.equal(lift.reliable, false);
  const io = lift.rows.find((r) => r.id === "io_spec");
  assert.ok(io.paid > io.other);
  const good = scoreDescription("Use it before trading: input a CSV, returns JSON with sha256. e.g. 3 rows → report", lift);
  const bad = scoreDescription("cleans stuff", lift);
  assert.ok(good.score > bad.score);
  assert.ok(bad.missing.length > 0);
  const bacts = benchmarkActions(bench, lift, [{ priceUsdc: 2, slaMinutes: 30, requirements: { properties: { a: 1, b: 1, c: 1, d: 1 } } }]);
  assert.ok(bacts.acts.some((a) => a.kind === "entry-product"));
  assert.ok(bacts.acts.some((a) => a.kind === "sla"));
  assert.ok(bacts.acts.some((a) => a.kind === "simpler-input"));
  const cm = customerMap(INFLOWS, { "0xa1": { name: "PriceGuy" }, "0xa2": { name: "SignalBot" } });
  assert.deepEqual(cm[0], { payer: "0xp1", tx30: 2, sellersPaid: 2, sellers: ["PriceGuy", "SignalBot"] });
});

test("radar: 보고서에 결론·기회표·백로그·고객·벤치마크·한계가 들어간다", () => {
  const map = marketMap(AGENTS, { inflows: INFLOWS, me: ME, now: NOW });
  const opps = scoreOpportunities(map);
  const actions = proposeActions(opps, { catalog: [] });
  const backlog = updateBacklog([], actions, { catalog: [], now: NOW });
  const md = radarReport({ at: NOW.toISOString(), map, opps, actions, backlog, needs: unclassifiedNeeds(AGENTS), revenue: { inbound: { totalUsdc: 0 } } });
  for (const h of ["## 결론", "## 분야별 기회 점수", "## 실행안", "## 상품 백로그", "## 기준과 한계", "이번 주 개발 1순위"]) assert.ok(md.includes(h), h);
  const bench = benchmarkSellers(AGENTS, INFLOWS, { me: ME });
  const lift = descriptionLift(AGENTS, INFLOWS, { me: ME });
  const b = benchmarkReport({ bench, lift, bacts: benchmarkActions(bench, lift, []), descScores: [] });
  assert.ok(b.includes("미끼상품 보유 비율") && b.includes("설명 패턴"));
  assert.ok(customerReport(customerMap(INFLOWS)).includes("결제 지갑"));
});
