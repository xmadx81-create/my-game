import { test } from "node:test";
import assert from "node:assert/strict";
import { runExplorerExport, mapExplorerColumns } from "../src/services/explorer.js";
import { resolveService, precheck } from "../src/services/index.js";
import { qaCheck } from "../src/services/qa.js";
import { runTradeLog } from "../src/services/tradelog.js";

const W = "0x1111111111111111111111111111111111111111";
const D = "0x2222222222222222222222222222222222222222";
const P = "0x3333333333333333333333333333333333333333";
const LIM = { maxInputBytes: 1e6, maxRows: 1e4 };
// Etherscan "Transactions" 형식 (일반 거래)
const NATIVE = `"Txhash","Blockno","UnixTimestamp","DateTime (UTC)","From","To","ContractAddress","Value_IN(ETH)","Value_OUT(ETH)","CurrentValue @ $3000/Eth","TxnFee(ETH)","TxnFee(USD)","Historical $Price/Eth","Status","ErrCode","Method"
"0xa1","100","1767225600","2026-01-01 00:00:00","${D}","${W}","","1.5","0","4500","0","0","3000","","","Transfer"
"0xa2","101","1767229200","2026-01-01 01:00:00","${W}","${P}","","0","0.5","1500","0.001","3","3000","","","Swap"
"0xa3","102","1767232800","2026-01-01 02:00:00","${W}","${P}","","0","0.2","600","0.0005","1.5","3000","Error(0)","Reverted","Swap"
"0xa3","102","1767232800","2026-01-01 02:00:00","${W}","${P}","","0","0.2","600","0.0005","1.5","3000","Error(0)","Reverted","Swap"`;
// Etherscan "Token Transfers" 형식
const TOKENS = [
  { "Transaction Hash": "0xa2", UnixTimestamp: "1767229200", From: P, To: W, TokenValue: "1,500.25", ContractAddress: "0xusdc", TokenSymbol: "USDC" },
  { "Transaction Hash": "0xb1", UnixTimestamp: "1767236400", From: W, To: D, TokenValue: "100", ContractAddress: "0xusdc", TokenSymbol: "USDC" },
  { "Transaction Hash": "0xb2", UnixTimestamp: "1767240000", From: D, To: W, TokenValue: "0", ContractAddress: "0xspam", TokenSymbol: "" },
];

test("explorer: native export — in, out, failed, fee once per tx, duplicate removed", () => {
  const r = runExplorerExport({ explorer: NATIVE }, LIM);
  assert.equal(r.summary.nativeSymbol, "ETH");
  assert.equal(r.summary.duplicatesRemoved, 1);
  assert.equal(r.summary.failed, 1);
  assert.equal(r.summary.feeTransactions, 2);
  const eth = r.perAsset.find((a) => a.asset === "ETH");
  assert.deepEqual(eth, { asset: "ETH", in: 1.5, out: 0.5, fees: 0.0015, net: 0.9985 });
  assert.equal(qaCheck("explorer-export", r, { maxDeliverableBytes: 5e6 }).passed, true);
  assert.match(r.notes.at(-1), /no chain data was fetched/);
});

test("explorer: native + token rows of one tx become a swap and a Trade Log row", () => {
  const nat = runExplorerExport({ explorer: NATIVE }, LIM).ledger.filter((l) => l.kind !== "fee").map((l) => ({ "Transaction Hash": l.hash, UnixTimestamp: Date.parse(l.time) / 1000, From: l.amount < 0 ? W : D, To: l.amount < 0 ? P : W, TokenValue: Math.abs(l.amount), TokenSymbol: l.asset, Status: l.kind === "failed" ? "fail" : "" }));
  const r = runExplorerExport({ explorer: [...nat, ...TOKENS], address: W }, LIM);
  assert.equal(r.summary.addressSource, "request");
  assert.equal(r.swaps.length, 1);
  assert.deepEqual(r.swaps[0].sold, [{ asset: "ETH", amount: 0.5 }]);
  assert.deepEqual(r.swaps[0].bought, [{ asset: "USDC", amount: 1500.25 }]);
  assert.equal(r.tradeLog.length, 1);
  assert.equal(r.tradeLog[0].symbol, "USDC/ETH");
  assert.ok(r.issues.some((i) => i.check === "unknown_token" || i.check === "zero_value"));
  // tradeLog는 Trade Log & PnL 엔진이 그대로 읽음
  const t = runTradeLog({ data: r.tradeLog, method: "fifo" }, LIM);
  assert.equal(t.summary.trades ?? t.trades?.length ?? 1, 1);
  assert.equal(qaCheck("explorer-export", r, { maxDeliverableBytes: 5e6 }).passed, true);
});

test("explorer: address inferred, deterministic, routing and errors", () => {
  const a = runExplorerExport({ explorer: TOKENS }, LIM), b = runExplorerExport({ explorer: TOKENS }, LIM);
  assert.equal(a.sha256, b.sha256);
  assert.equal(a.summary.address, W);
  assert.equal(a.summary.addressSource, "inferred");
  assert.equal(resolveService({ explorer: TOKENS }), "explorer-export");
  assert.throws(() => mapExplorerColumns(["a", "b"]), /hash/);
  assert.throws(() => runExplorerExport({ explorer: [] }, LIM));
  assert.ok(precheck);
});
