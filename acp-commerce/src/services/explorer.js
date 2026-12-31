// 상품: Explorer Export (블록 탐색기 CSV → 깨끗한 지갑 장부)
// Etherscan·Basescan·Solscan 같은 탐색기에서 내려받은 거래내역(일반 거래·토큰 전송)을 한 형식의 장부로 정리한다.
//  - 입금·출금·자기 이체·실패 거래·가스비를 구분하고, 한 거래 안에서 서로 다른 자산이 들어오고 나가면 스왑으로 묶는다.
//  - 스왑은 Trade Log & PnL 엔진에 그대로 넣을 수 있는 거래 행(tradeLog)으로도 내보낸다.
// 체인 데이터를 조회하지 않는다(받은 파일만 정리). 세금 계산·투자 조언 아님. LLM 호출 없음: 같은 입력 → 같은 결과
import { ServiceError, sha256, loadTable, parseNumber, toDelimited } from "./common.js";
import { parseTime } from "./tradelog.js";

const n = (s) => String(s).toLowerCase().replace(/[^a-z0-9]/g, "");
const FIELDS = {
  hash: ["txhash", "transactionhash", "hash", "txid", "signature", "txsignature", "transactionid"],
  time: ["unixtimestamp", "timestamp", "datetimeutc", "datetime", "blocktime", "time", "date", "humantime"],
  from: ["from", "fromaddress", "sender"],
  to: ["to", "toaddress", "recipient", "receiver"],
  value: ["value", "tokenvalue", "amount", "quantity", "changeamount", "valuetoken"],
  symbol: ["tokensymbol", "symbol", "token", "asset", "currency", "coin"],
  contract: ["contractaddress", "tokenaddress", "tokencontract", "mint", "tokenmint"],
  status: ["status", "iserror", "txreceiptstatus", "result"],
  method: ["method", "function", "functionname", "action", "type"],
  block: ["blockno", "blocknumber", "block", "slot"],
};

/** 탐색기 열 이름 → 표준 필드. valueIn/valueOut/fee는 접두어로 찾고 USD 열은 제외 */
export function mapExplorerColumns(columns) {
  const map = {};
  for (const [k, names] of Object.entries(FIELDS)) {
    const hit = names.map((x) => columns.find((c) => n(c) === x)).find(Boolean);
    if (hit) map[k] = hit;
  }
  const pref = (p) => columns.find((c) => n(c).startsWith(p) && !n(c).includes("usd"));
  if (pref("valuein")) map.valueIn = pref("valuein");
  if (pref("valueout")) map.valueOut = pref("valueout");
  const fee = pref("txnfee") || pref("transactionfee") || pref("gasfee") || columns.find((c) => n(c) === "fee");
  if (fee) map.fee = fee;
  // "Value_IN(ETH)" → ETH
  const unit = /\(([A-Za-z0-9]{2,10})\)/.exec(map.valueIn || map.fee || "")?.[1];
  if (unit) map.nativeUnit = unit.toUpperCase();
  if (!map.hash) throw new ServiceError("MISSING_COLUMNS", `Could not find a transaction hash column (Txhash, Transaction Hash, Signature). Columns: ${columns.join(", ")}`);
  if (!map.value && !map.valueIn && !map.valueOut) throw new ServiceError("MISSING_COLUMNS", `Could not find an amount column (Value, TokenValue, Value_IN/Value_OUT, Amount). Columns: ${columns.join(", ")}`);
  return map;
}

const lc = (v) => (v === undefined || v === null ? "" : String(v).trim().toLowerCase());
const r12 = (x) => Math.round(x * 1e12) / 1e12;
const failedStatus = (v) => { const s = lc(v); return s === "1" ? false : /fail|error|revert|drop|0x0/.test(s) || s === "true"; };

function inferAddress(recs, map) {
  const count = new Map();
  for (const r of recs) for (const k of ["from", "to"]) { const a = lc(r[map[k]]); if (a) count.set(a, (count.get(a) || 0) + 1); }
  const top = [...count.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  if (!top.length) return null;
  // 모든 행에 등장하는 주소가 하나뿐이어야 확신(동률이면 null)
  if (top[1] && top[1][1] === top[0][1]) return null;
  return top[0][0];
}

export function runExplorerExport(req, limits = {}) {
  const data = req.explorer ?? req.data ?? req.transactions;
  const { columns, records } = loadTable(data, "auto", limits);
  if (!records.length) throw new ServiceError("EMPTY", "No rows in explorer export");
  const map = mapExplorerColumns(columns);
  const opts = req.options || {};
  const native = String(opts.nativeSymbol || map.nativeUnit || "NATIVE").toUpperCase();
  const issues = [];
  const issue = (row, severity, check, message) => issues.push({ row, severity, check, message });

  let address = lc(req.address ?? opts.address);
  let addressSource = address ? "request" : "inferred";
  if (!address && map.from && map.to) address = inferAddress(records, map);
  if (!address) { addressSource = "none"; if (!(map.valueIn || map.valueOut)) issue(0, "warn", "address_unknown", "Wallet address not given and not inferable; send address to tell incoming from outgoing."); }

  // 1) 행 → 이동(movement)
  const seen = new Set();
  let duplicates = 0;
  const moves = [];
  const feeByTx = new Map();
  records.forEach((r, i) => {
    const row = i + 1;
    const hash = lc(r[map.hash]);
    if (!hash) { issue(row, "error", "missing_hash", "Row has no transaction hash; skipped."); return; }
    const key = JSON.stringify(columns.map((c) => r[c] ?? ""));
    if (seen.has(key)) { duplicates++; issue(row, "info", "duplicate_row", "Exact duplicate row removed."); return; }
    seen.add(key);
    const time = map.time ? parseTime(r[map.time]) : null;
    if (map.time && !time) issue(row, "warn", "bad_time", `Could not read time "${r[map.time]}".`);
    const from = lc(r[map.from]), to = lc(r[map.to]);
    const symbol = String(r[map.symbol] ?? "").trim().toUpperCase() || (map.contract && lc(r[map.contract]) ? "" : native);
    const contract = map.contract ? lc(r[map.contract]) : "";
    const asset = symbol || `UNKNOWN:${contract.slice(0, 10)}`;
    if (!symbol) issue(row, "warn", "unknown_token", "Token contract has no symbol; check it is not a spoofed token.");
    const failed = !map.status ? false : n(map.status) === "iserror" ? ["1", "true"].includes(lc(r[map.status])) : failedStatus(r[map.status]);
    const method = map.method ? String(r[map.method] ?? "").trim() : "";
    const fee = map.fee ? parseNumber(r[map.fee]) : null;
    if (fee !== null && fee > 0 && (!address || from === address || addressSource === "none")) {
      if (!feeByTx.has(hash)) feeByTx.set(hash, { row, time, fee });
    }
    let amount, dir;
    if (map.valueIn || map.valueOut) {
      const vin = parseNumber(r[map.valueIn]) || 0, vout = parseNumber(r[map.valueOut]) || 0;
      if (vin > 0 && vout > 0) { amount = vin - vout; dir = amount >= 0 ? "in" : "out"; amount = Math.abs(amount); }
      else if (vin > 0) { amount = vin; dir = "in"; } else if (vout > 0) { amount = vout; dir = "out"; } else { amount = 0; dir = "none"; }
    } else {
      const v = parseNumber(r[map.value]);
      if (v === null) { issue(row, "error", "bad_amount", `Could not read amount "${r[map.value]}"; skipped.`); return; }
      amount = Math.abs(v);
      if (address) dir = from === address && to === address ? "self" : from === address ? "out" : to === address ? "in" : "unrelated";
      else dir = v < 0 ? "out" : "in";
      if (dir === "unrelated") { issue(row, "warn", "unrelated_row", "Neither from nor to is the wallet address; skipped."); return; }
    }
    if (failed) { issue(row, "info", "failed_tx", "Failed transaction: no value moved, gas fee still counted."); moves.push({ row, time, hash, kind: "failed", asset, amount: 0, counterparty: dir === "out" ? to : from, contract, method }); return; }
    if (amount === 0 || dir === "none") { issue(row, "info", "zero_value", "Zero-value row (contract call or dust/spam transfer)."); return; }
    moves.push({ row, time, hash, kind: dir, asset, amount, counterparty: dir === "out" ? to : dir === "in" ? from : to, contract, method });
  });

  // 2) 같은 거래 안 서로 다른 자산 입출금 → 스왑
  const byTx = new Map();
  for (const m of moves) { if (!byTx.has(m.hash)) byTx.set(m.hash, []); byTx.get(m.hash).push(m); }
  const swaps = [];
  for (const [hash, ms] of byTx) {
    const ins = ms.filter((m) => m.kind === "in"), outs = ms.filter((m) => m.kind === "out");
    if (!ins.length || !outs.length) continue;
    const inAssets = new Set(ins.map((m) => m.asset)), outAssets = new Set(outs.map((m) => m.asset));
    if ([...inAssets].every((a) => outAssets.has(a))) continue;
    ins.forEach((m) => (m.kind = "swap_in")); outs.forEach((m) => (m.kind = "swap_out"));
    const sum = (list) => Object.entries(list.reduce((o, m) => ((o[m.asset] = (o[m.asset] || 0) + m.amount), o), {})).map(([asset, amount]) => ({ asset, amount: r12(amount) })).sort((a, b) => a.asset.localeCompare(b.asset));
    swaps.push({ txHash: hash, time: ms.map((m) => m.time).filter(Boolean).sort()[0] ?? null, sold: sum(outs), bought: sum(ins), fee: feeByTx.get(hash)?.fee ?? 0, feeAsset: native });
  }
  swaps.sort((a, b) => String(a.time).localeCompare(String(b.time)) || a.txHash.localeCompare(b.txHash));

  // 3) 장부(가스비는 거래당 1행)
  const ledger = moves.map((m) => ({ ...m, amount: ["out", "swap_out"].includes(m.kind) ? -m.amount : m.kind === "self" || m.kind === "failed" ? 0 : m.amount }));
  for (const [hash, f] of feeByTx) ledger.push({ row: f.row, time: f.time, hash, kind: "fee", asset: native, amount: -f.fee, counterparty: "", contract: "", method: "" });
  ledger.sort((a, b) => String(a.time).localeCompare(String(b.time)) || a.hash.localeCompare(b.hash) || a.row - b.row || a.kind.localeCompare(b.kind));
  for (const l of ledger) l.amount = r12(l.amount);

  const assets = {};
  for (const l of ledger) {
    const a = (assets[l.asset] ??= { asset: l.asset, in: 0, out: 0, fees: 0, net: 0 });
    if (l.kind === "fee") a.fees += -l.amount; else if (l.amount > 0) a.in += l.amount; else a.out += -l.amount;
    a.net += l.amount;
  }
  const perAsset = Object.values(assets).map((a) => ({ asset: a.asset, in: r12(a.in), out: r12(a.out), fees: r12(a.fees), net: r12(a.net) })).sort((a, b) => a.asset.localeCompare(b.asset));

  // Trade Log & PnL 입력용: 자산 1개 ↔ 1개 스왑만
  const tradeLog = swaps.filter((s) => s.sold.length === 1 && s.bought.length === 1 && s.bought[0].amount > 0).map((s) => ({
    time: s.time, symbol: `${s.bought[0].asset}/${s.sold[0].asset}`, side: "buy", qty: s.bought[0].amount, price: r12(s.sold[0].amount / s.bought[0].amount), fee: s.fee, feeCurrency: s.feeAsset, id: s.txHash,
  }));

  issues.sort((a, b) => a.row - b.row || a.check.localeCompare(b.check));
  const count = (s) => issues.filter((x) => x.severity === s).length;
  const summary = {
    rows: records.length, ledgerRows: ledger.length, transactions: byTx.size, swaps: swaps.length, failed: ledger.filter((l) => l.kind === "failed").length,
    feeTransactions: feeByTx.size, duplicatesRemoved: duplicates, address: address || null, addressSource, nativeSymbol: native,
    errors: count("error"), warnings: count("warn"), info: count("info"), columns: map,
  };
  const cols = ["time", "hash", "kind", "asset", "amount", "counterparty", "contract", "method", "row"];
  const output = { format: "csv", rows: ledger.length, data: toDelimited(cols, ledger.map((l) => ({ ...l, time: l.time ?? "" }))) };
  const notes = [
    `${summary.rows} explorer row(s) -> ${summary.ledgerRows} ledger row(s): ${swaps.length} swap(s), ${summary.failed} failed, ${feeByTx.size} gas fee row(s), ${duplicates} duplicate(s) removed.`,
    addressSource === "inferred" ? `Wallet address inferred as the address present in most rows (${address}). Send address to be sure.` : null,
    tradeLog.length ? `tradeLog has ${tradeLog.length} swap(s) as trade rows; send them to Trade Log & PnL for FIFO PnL.` : null,
    "Formatting only: no chain data was fetched and no prices were looked up. Not tax or investment advice.",
  ].filter(Boolean);
  const body = { notes, summary, perAsset, swaps, tradeLog, ledger, issues, output };
  return { ...body, sha256: sha256(JSON.stringify(body)) };
}
