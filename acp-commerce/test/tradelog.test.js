// Trade Log & PnL 엔진 시험 (가상 거래내역, 실제 계정·시세 없음)
import { test } from "node:test";
import assert from "node:assert/strict";
import { runTradeLog, parseTime, mapColumns } from "../src/services/tradelog.js";
import { fulfil, resolveService } from "../src/services/index.js";

const LIMITS = { maxInputBytes: 1_000_000, maxRows: 20_000, maxDeliverableBytes: 500_000 };

const CSV = `Date(UTC),Pair,Side,Executed,Price,Fee,Fee Coin,Trade ID
2026-11-02 10:00:00,ETH/USDC,BUY,2,2000,4,USDC,t2
2026-11-01 09:00:00,ETH/USDC,BUY,1,1800,1.8,USDC,t1
2026-11-03 12:00:00,ETH/USDC,SELL,2.5,2200,0.001,ETH,t3
2026-11-03 12:00:00,ETH/USDC,SELL,2.5,2200,0.001,ETH,t3
2026-11-04 08:00:00,BTC/USDC,SELL,0.1,60000,6,USDC,t4
2026-11-05 08:00:00,SOL/USDC,HODL,1,150,0,USDC,t5`;

test("tradelog: FIFO realized PnL with fees, sorting, duplicates, oversell, invalid rows", () => {
  const r = runTradeLog({ data: CSV }, LIMITS);
  assert.equal(r.summary.rowsIn, 6);
  assert.equal(r.summary.duplicatesRemoved, 1);
  assert.equal(r.summary.invalidRows, 1);
  assert.equal(r.summary.tradesOut, 4);
  const eth = r.positions.find((p) => p.symbol === "ETH/USDC");
  // 매수 원가(수수료 포함): 1@1801.8, 2@2002 / 매도 2.5@2200, 수수료 0.001 ETH = 2.2 USDC → 순단가 2199.12
  // FIFO: 1*(2199.12-1801.8) + 1.5*(2199.12-2002) = 397.32 + 295.68 = 693
  assert.equal(eth.realizedPnl, 693);
  assert.equal(eth.openQty, 0.5);
  assert.equal(eth.openAvgCost, 2002);
  assert.equal(eth.fees, 8);
  const btc = r.positions.find((p) => p.symbol === "BTC/USDC");
  assert.equal(btc.unmatchedSellQty, 0.1);
  assert.equal(btc.realizedPnl, 0);
  assert.ok(r.warnings.some((w) => w.includes("more than held")));
  assert.ok(r.warnings.some((w) => w.includes("not in time order")));
  assert.equal(r.summary.realizedPnl, 693);
  assert.equal(r.output.format, "csv");
  assert.match(r.output.data.split("\n")[1], /^2026-11-01T09:00:00.000Z,ETH\/USDC,buy,1,1800/);
});

test("tradelog: no side column -> direction from signed quantity (unix timestamps, dash pairs)", () => {
  const data = [
    { timestamp: 1767225600, market: "ABC-USDC", amount: 10, price: 1 },
    { timestamp: 1767312000, market: "ABC-USDC", amount: 10, price: 2 },
    { timestamp: 1767398400, market: "ABC-USDC", amount: -5, price: 3 },
  ];
  const r = runTradeLog({ data, method: "average" }, LIMITS);
  assert.equal(r.summary.tradesOut, 3);
  assert.equal(r.positions[0].symbol, "ABC/USDC");
  assert.equal(r.positions[0].realizedPnl, 7.5);
  assert.equal(r.output.format, "json");
});

test("tradelog: average cost when side derived from sign", () => {
  const data = "time,symbol,side,qty,price\n2026-01-01,ABC/USDC,,10,1\n2026-01-02,ABC/USDC,,10,2\n2026-01-03,ABC/USDC,,-5,3";
  const r = runTradeLog({ data, method: "average" }, LIMITS);
  assert.equal(r.summary.tradesOut, 3);
  assert.equal(r.positions[0].realizedPnl, 7.5); // 5*(3-1.5)
  assert.equal(r.positions[0].openQty, 15);
  const f = runTradeLog({ data }, LIMITS);
  assert.equal(f.positions[0].realizedPnl, 10); // FIFO 5*(3-1)
});

test("tradelog: helpers and clean errors", () => {
  assert.equal(parseTime("2026-11-01 09:00"), "2026-11-01T09:00:00.000Z");
  assert.equal(parseTime("2026-11-01T09:00:00+09:00"), "2026-11-01T00:00:00.000Z");
  assert.equal(parseTime(1767225600000), "2026-01-01T00:00:00.000Z");
  assert.equal(parseTime("yesterday"), null);
  assert.deepEqual(Object.keys(mapColumns(["일시", "종목", "구분", "수량", "단가", "수수료"])).sort(), ["fee", "price", "qty", "side", "symbol", "time"]);
  assert.throws(() => runTradeLog({ data: "a,b\n1,2" }, LIMITS), (e) => e.code === "MISSING_COLUMNS");
  assert.throws(() => runTradeLog({ data: CSV, method: "lifo" }, LIMITS), (e) => e.code === "BAD_METHOD");
  assert.throws(() => runTradeLog({ data: "symbol,side,qty,price\nX,buy,0,1" }, LIMITS), (e) => e.code === "NO_VALID_TRADES");
});

test("tradelog: fulfil passes self-QA and resolves from requirement shape", async () => {
  const out = await fulfil("job-test", "trade-log-normalize", { data: CSV }, LIMITS);
  assert.equal(out.ok, true, JSON.stringify(out.qa));
  assert.ok(out.qa.checks.every((c) => c.passed));
  assert.equal(resolveService({ data: CSV, method: "fifo" }, null, []), "trade-log-normalize");
});
