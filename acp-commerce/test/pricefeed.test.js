import { test } from "node:test";
import assert from "node:assert/strict";
import { runPriceFeedCheck, parseTime } from "../src/services/pricefeed.js";
import { resolveService, precheck } from "../src/services/index.js";
import { qaCheck } from "../src/services/qa.js";

const T = "2026-12-24T05:00:00Z";
const quotes = [
  { symbol: "BTC-USD", source: "a", price: 97000, time: T },
  { symbol: "BTC-USD", source: "b", price: 97100, time: "2026-12-24T05:00:10Z" },
  { symbol: "BTC-USD", source: "c", price: 9710, time: "2026-12-24T05:00:05Z" },
  { symbol: "BTC-USD", source: "d", price: 99500, time: "2026-12-24T04:20:00Z" },
  { symbol: "ETH-USD", source: "a", price: 3400, time: T },
  { symbol: "ETH-USD", source: "b", price: 3401, time: T },
  { symbol: "SOL-USD", source: "a", price: "abc" },
];
const has = (r, check, row) => r.issues.some((i) => i.check === check && (row === undefined || i.row === row));

test("quotes: decimal shift, outlier, stale, invalid price, clean pair passes", () => {
  const r = runPriceFeedCheck({ prices: quotes });
  assert.equal(r.summary.mode, "quotes");
  assert.ok(has(r, "decimal_shift", 3));
  assert.ok(has(r, "outlier", 4));
  assert.ok(has(r, "stale", 4));
  assert.ok(has(r, "invalid_price", 7));
  const by = Object.fromEntries(r.symbols.map((s) => [s.symbol, s.verdict]));
  assert.deepEqual(by, { "BTC-USD": "FAIL", "ETH-USD": "PASS", "SOL-USD": "FAIL" });
  assert.match(r.sha256, /^[0-9a-f]{64}$/);
  assert.ok(r.notes.some((n) => /not a trading signal/i.test(n)));
});

test("quotes: deterministic, aliases, CSV input, two-source disagreement, conflicting duplicate", () => {
  assert.equal(runPriceFeedCheck({ prices: quotes }).sha256, runPriceFeedCheck({ prices: quotes }).sha256);
  const csv = "Ticker,Exchange,Last,Timestamp\nXAU,x,2650,2026-12-24 05:00\nXAU,y,2720,2026-12-24 05:00\nXAU,x,2651,2026-12-24 05:00";
  const r = runPriceFeedCheck({ prices: csv });
  assert.equal(r.summary.columns.price, "Last");
  assert.ok(has(r, "sources_disagree"));
  assert.ok(has(r, "conflicting_duplicate", 3));
  assert.equal(r.symbols[0].verdict, "FAIL");
});

test("quotes: asOf catches a feed that stopped; single source is info only", () => {
  const r = runPriceFeedCheck({ prices: [{ symbol: "A", price: 10, time: T }], asOf: "2026-12-24T06:00:00Z" });
  assert.ok(has(r, "stale"));
  assert.ok(has(r, "single_source"));
  assert.equal(r.symbols[0].verdict, "REVIEW");
  assert.throws(() => runPriceFeedCheck({ prices: [{ symbol: "A", price: 1 }], asOf: "yesterday" }), /asOf/);
});

test("ohlc: inconsistent bar, gap, jump vs decimal, frozen, duplicate, stale last bar", () => {
  const bars = [];
  const t0 = Date.UTC(2026, 11, 24, 0);
  const push = (h, o, hi, lo, c, v = 1) => bars.push({ time: new Date(t0 + h * 3600e3).toISOString(), open: o, high: hi, low: lo, close: c, volume: v });
  push(0, 100, 101, 99, 100);
  push(1, 100, 102, 99, 101);
  push(3, 101, 101, 100, 100.5); // 1 bar missing
  push(4, 100.5, 100.6, 100.4, 130); // jump 29% + inconsistent
  for (let h = 5; h <= 9; h++) push(h, 130, 130, 130, 130); // frozen
  push(9, 130, 130, 130, 130); // duplicate
  push(10, 130, 131, 129, 1300, -5); // decimal + negative volume + inconsistent
  const r = runPriceFeedCheck({ candles: bars, asOf: "2026-12-24T16:00:00Z" });
  assert.equal(r.summary.mode, "ohlc");
  assert.equal(r.symbols[0].intervalSec, 3600);
  for (const c of ["gap", "jump", "ohlc_inconsistent", "frozen", "duplicate_bar", "decimal_shift", "negative_volume", "stale"]) assert.ok(has(r, c), c);
  assert.equal(r.symbols[0].verdict, "FAIL");
});

test("errors and helpers", () => {
  assert.throws(() => runPriceFeedCheck({}), /prices/);
  assert.throws(() => runPriceFeedCheck({ prices: [{ foo: 1 }] }), /price column/);
  assert.throws(() => runPriceFeedCheck({ prices: [{ time: T, open: 1, high: 2 }] }), /open, high, low and close/);
  assert.equal(parseTime("2026-12-24T14:00:00+09:00"), Date.parse(T));
  assert.equal(parseTime(1798088400), 1798088400000);
  assert.equal(parseTime("2026-02-30"), null);
});

test("routing, precheck and self-QA", () => {
  assert.equal(resolveService({ prices: quotes }, null, []), "price-feed-check");
  assert.equal(resolveService({ candles: [] }, null, []), "price-feed-check");
  const pre = precheck("price-feed-check", { prices: quotes }, {}, { full: true });
  assert.equal(pre.ok, true);
  const qa = qaCheck("price-feed-check", pre.result, { maxDeliverableBytes: 1_000_000 });
  assert.equal(qa.passed, true, JSON.stringify(qa));
});

test("quotes: per-symbol source names and a citation line with as-of time", async () => {
  const { runPriceFeedCheck } = await import("../src/services/pricefeed.js");
  const r = runPriceFeedCheck({ quotes: [
    { symbol: "ETF1", source: "naver", price: 100.2, time: "2026-12-24T05:00:00Z" },
    { symbol: "ETF1", source: "krx", price: 100, time: "2026-12-24T05:01:00Z" },
    { symbol: "ETF2", price: 50, time: "2026-12-24T05:00:00Z" },
  ] }, { maxInputBytes: 1e6, maxRows: 1e4 });
  const [a, b] = r.symbols;
  assert.deepEqual(a.sourceNames, ["krx", "naver"]);
  assert.equal(a.citation, "ETF1 100.1 - median of 2 sources (krx, naver), as of 2026-12-24T05:01:00Z, PASS");
  assert.deepEqual(b.sourceNames, []);
  assert.match(b.citation, /^ETF2 50 - single source, as of 2026-12-24T05:00:00Z, (PASS|REVIEW)$/);
});
