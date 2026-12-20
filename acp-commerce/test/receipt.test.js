// Crypto Records Desk 시험: 거래 영수증·해시 체인 장부·과세연도 명세·의제취득가액 (가상 거래, 실제 시세 없음)
import { test } from "node:test";
import assert from "node:assert/strict";
import { runCryptoRecords, verifyReceiptChain, stateHashOf } from "../src/services/receipt.js";
import { fulfil, resolveService } from "../src/services/index.js";

const LIMITS = { maxInputBytes: 1_000_000, maxRows: 20_000, maxDeliverableBytes: 500_000 };
const T1 = [
  { time: "2026-01-10T00:00:00Z", symbol: "BTC/KRW", side: "buy", qty: 1, price: 100, fee: 1 },
  { time: "2026-03-01T00:00:00Z", symbol: "BTC/KRW", side: "buy", qty: 1, price: 200, fee: 0 },
];
const T2 = [
  { time: "2027-02-01T00:00:00Z", symbol: "BTC/KRW", side: "sell", qty: 1.5, price: 300, fee: 3 },
];

test("receipt: 첫 거래로 새 장부 시작, 매수 원가에 수수료 포함, 체인 연결", () => {
  const r = runCryptoRecords("receipt", { data: T1 }, LIMITS);
  assert.equal(r.summary.posted, 2);
  assert.equal(r.receipts[0].costBasisAdded, 101);
  assert.equal(r.receipts[0].prevHash, "0".repeat(64));
  assert.equal(r.receipts[1].prevHash, r.receipts[0].hash);
  assert.ok(verifyReceiptChain(r.receipts).ok);
  assert.equal(r.ledger.stateHash, stateHashOf(r.ledger));
  assert.match(r.disclaimer, /Not tax, legal or investment advice/);
});

test("receipt: 이전 장부를 이어 매도 → FIFO 매칭, 보유기간·장단기, 과세연도", () => {
  const a = runCryptoRecords("receipt", { data: T1 }, LIMITS);
  const b = runCryptoRecords("receipt", { data: T2, ledger: a.ledger }, LIMITS);
  const rc = b.receipts[0];
  assert.equal(rc.seq, 3);
  assert.equal(rc.prevHash, a.summary.lastHash);
  assert.deepEqual(rc.matched.map((m) => [m.qty, m.unitCost, m.term]), [[1, 101, "long"], [0.5, 200, "short"]]);
  // 순매도단가 (300*1.5-3)/1.5 = 298 → 1*(298-101) + 0.5*(298-200) = 197 + 49 = 246
  assert.equal(rc.gain, 246);
  assert.equal(rc.openQtyAfter, 0.5);
  assert.equal(b.taxYears.find((y) => y.year === "2027").gain, 246);
  assert.ok(verifyReceiptChain([...a.receipts, ...b.receipts]).ok);
});

test("receipt: 변조된 장부·방식 변경·과거 거래는 거부 또는 제외", () => {
  const a = runCryptoRecords("receipt", { data: T1 }, LIMITS);
  const bad = structuredClone(a.ledger);
  bad.positions["BTC/KRW"].lots[0].cost = 1;
  assert.throws(() => runCryptoRecords("receipt", { data: T2, ledger: bad }, LIMITS), /LEDGER_TAMPERED|stateHash/);
  assert.throws(() => runCryptoRecords("receipt", { data: T2, ledger: a.ledger, method: "average" }, LIMITS), /cannot switch/);
  const old = [{ time: "2025-12-31T00:00:00Z", symbol: "BTC/KRW", side: "buy", qty: 1, price: 50 }, ...T2];
  const c = runCryptoRecords("receipt", { data: old, ledger: a.ledger }, LIMITS);
  assert.equal(c.summary.backdatedSkipped, 1);
  assert.equal(c.summary.posted, 1);
});

test("schedule: 과세연도 시간대(+09:00) 반영, CSV 명세, 초과 매도 경고", () => {
  const trades = [
    { time: "2026-06-01T00:00:00Z", symbol: "ETH/KRW", side: "buy", qty: 2, price: 10 },
    { time: "2026-12-31T16:00:00Z", symbol: "ETH/KRW", side: "sell", qty: 3, price: 20 }, // KST 2027-01-01 01:00
  ];
  const utc = runCryptoRecords("schedule", { data: trades }, LIMITS);
  const kst = runCryptoRecords("schedule", { data: trades, options: { taxYearTimezone: "+09:00" } }, LIMITS);
  assert.equal(utc.taxYears[0].year, "2026");
  assert.equal(kst.taxYears[0].year, "2027");
  assert.equal(kst.taxYears[0].gain, 20);
  assert.equal(kst.receipts[1].unmatchedQty, 1);
  assert.ok(kst.warnings.some((w) => /more than the ledger holds/.test(w)));
  assert.match(kst.output.data.split("\n")[0], /taxYear/);
});

test("snapshot: 기준일 보유분의 실제 취득가와 기준일 가치 중 큰 금액, 시세 누락 표시", () => {
  const a = runCryptoRecords("receipt", { data: [...T1, { time: "2026-04-01T00:00:00Z", symbol: "SOL/KRW", side: "buy", qty: 10, price: 5 }] }, LIMITS);
  const s = runCryptoRecords("snapshot", { ledger: a.ledger, snapshot: { date: "2028-12-31", prices: { "BTC/KRW": 120 } } }, LIMITS);
  const btc = s.deemedCost.rows.find((r) => r.symbol === "BTC/KRW");
  assert.equal(btc.actualCost, 301);
  assert.equal(btc.snapshotValue, 240);
  assert.equal(btc.higherOf, "actual cost");
  assert.equal(btc.appliedCost, 301);
  assert.deepEqual(s.deemedCost.missingPrices, ["SOL/KRW"]);
});

test("crypto records: 납품 QA 통과, 요구사항 구조로 상품 식별", async () => {
  const a = await fulfil("job-r1", "crypto-trade-receipt", { data: T1 }, LIMITS);
  assert.ok(a.ok, JSON.stringify(a.qa || a));
  const b = await fulfil("job-r2", "crypto-gains-schedule", { data: [...T1, ...T2], taxYears: true }, LIMITS);
  assert.ok(b.ok, JSON.stringify(b.qa || b));
  assert.equal(resolveService({ data: T2, ledger: {} }, null, []), "crypto-trade-receipt");
  assert.equal(resolveService({ ledger: {}, snapshot: {} }, null, []), "crypto-trade-receipt");
  assert.equal(resolveService({ data: T1, snapshot: { date: "2028-12-31", prices: {} } }, null, []), "deemed-cost-snapshot");
  assert.equal(resolveService({ data: T1, taxYears: true }, null, []), "crypto-gains-schedule");
});
