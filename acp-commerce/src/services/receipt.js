// 상품군: Crypto Records Desk (docs/CRYPTO-PLAN-2026-12-20.md)
// "세로형 라벨" 발상: 연말에 거래기록을 다시 맞추는 대신, 거래하는 순간 세금용 영수증·원가 장부가 함께 만들어진다.
// 무상태(stateless) 연결 장부: 구매자가 직전 ledger를 보내면 새 거래를 반영한 영수증과 새 ledger를 돌려준다.
// 각 영수증은 직전 해시를 포함해 체인으로 이어지고(sha256), ledger의 stateHash로 변조를 탐지한다.
// 시세 조회·매매·LLM 없음: 받은 기록만 계산. 세무 자문 아님.
import { createHash } from "node:crypto";
import { ServiceError, serialize } from "./common.js";
import { normalizeTrades } from "./tradelog.js";

export const LEDGER_VERSION = "receipt-ledger/1";
const EPS = 1e-12;
const r10 = (x) => Math.round(x * 1e10) / 1e10;
const DAY = 864e5;
const DISCLAIMER = "Record-keeping output computed only from the records you sent (no market data). Not tax, legal or investment advice; verify with the official law and a tax professional.";

/** 키 정렬 JSON (해시용 정규화) */
export function canonical(v) {
  if (Array.isArray(v)) return `[${v.map(canonical).join(",")}]`;
  if (v && typeof v === "object") return `{${Object.keys(v).sort().filter((k) => v[k] !== undefined).map((k) => `${JSON.stringify(k)}:${canonical(v[k])}`).join(",")}}`;
  return JSON.stringify(v);
}
const sha = (s) => createHash("sha256").update(s).digest("hex");
export const stateHashOf = (ledger) => sha(canonical({ ...ledger, stateHash: undefined }));

function parseOffset(tz = "Z") {
  if (tz === "Z" || tz === "UTC") return 0;
  const m = String(tz).match(/^([+-])(\d{2}):?(\d{2})$/);
  if (!m) throw new ServiceError("BAD_TIMEZONE", 'options.taxYearTimezone must be "Z" or an offset like "+09:00"');
  return (m[1] === "-" ? -1 : 1) * (Number(m[2]) * 60 + Number(m[3])) * 60000;
}
const yearOf = (iso, off) => (iso ? new Date(Date.parse(iso) + off).getUTCFullYear() : null);

function emptyLedger(method, longTermDays, tz) {
  return { version: LEDGER_VERSION, method, longTermDays, taxYearTimezone: tz, seq: 0, lastHash: "0".repeat(64), lastTime: null, positions: {}, years: {} };
}

function loadLedger(req, method, longTermDays, tz, acceptUnverified) {
  const L = req.ledger;
  if (L === undefined || L === null) return { ledger: emptyLedger(method, longTermDays, tz), continued: false };
  const led = typeof L === "string" ? (() => { try { return JSON.parse(L); } catch { throw new ServiceError("BAD_LEDGER", "ledger must be the JSON object returned by the previous job"); } })() : structuredClone(L);
  if (led?.version !== LEDGER_VERSION) throw new ServiceError("BAD_LEDGER", `ledger.version must be "${LEDGER_VERSION}"`);
  if (!acceptUnverified && led.stateHash !== stateHashOf(led)) throw new ServiceError("LEDGER_TAMPERED", "ledger.stateHash does not match its contents: send the ledger exactly as returned (or options.acceptUnverified=true to continue anyway, flagged)");
  if (req.method && req.method !== led.method) throw new ServiceError("METHOD_MISMATCH", `ledger uses ${led.method}; a ledger cannot switch matching method mid-stream`);
  delete led.stateHash;
  return { ledger: led, continued: true };
}

/** 장부 갱신 핵심: 시간순 거래 → 영수증 */
function post(ledger, trades, off, warnings) {
  const receipts = [];
  const realized = [];
  for (const t of trades) {
    const quote = t.symbol.includes("/") ? t.symbol.split("/").pop() : null;
    const base = t.symbol.includes("/") ? t.symbol.split("/")[0] : t.symbol;
    let feeQuote = t.fee;
    if (t.fee && t.feeCurrency && quote && t.feeCurrency !== quote) {
      if (t.feeCurrency === base) feeQuote = t.fee * t.price;
      else { feeQuote = 0; warnings.push(`row ${t.row}: fee in ${t.feeCurrency} not converted (no price data), excluded`); }
    }
    const p = ledger.positions[t.symbol] || (ledger.positions[t.symbol] = { lots: [], avgQty: 0, avgCost: 0 });
    const rc = { seq: ++ledger.seq, ref: t.id ?? `row ${t.row}`, time: t.time, symbol: t.symbol, side: t.side, qty: r10(t.qty), price: r10(t.price), fee: r10(feeQuote) };
    if (t.side === "buy") {
      const unit = t.price + feeQuote / t.qty;
      if (ledger.method === "fifo") p.lots.push({ qty: r10(t.qty), cost: r10(unit), time: t.time, ref: rc.ref });
      else { p.avgCost = r10((p.avgCost * p.avgQty + unit * t.qty) / (p.avgQty + t.qty)); p.avgQty = r10(p.avgQty + t.qty); }
      rc.costBasisAdded = r10(unit * t.qty);
    } else {
      const net = t.price - feeQuote / t.qty;
      let left = t.qty;
      const matched = [];
      const take = (q, cost, openedAt, ref) => {
        const days = openedAt && t.time ? Math.floor((Date.parse(t.time) - Date.parse(openedAt)) / DAY) : null;
        const term = days === null ? "unknown" : days >= ledger.longTermDays ? "long" : "short";
        const m = { qty: r10(q), unitCost: r10(cost), openedAt, holdingDays: days, term, gain: r10(q * (net - cost)), lotRef: ref ?? null };
        matched.push(m);
        realized.push({ seq: rc.seq, ref: rc.ref, symbol: t.symbol, closedAt: t.time, ...m, proceeds: r10(q * net) });
      };
      if (ledger.method === "fifo") {
        while (left > EPS && p.lots.length) {
          const lot = p.lots[0];
          const q = Math.min(left, lot.qty);
          take(q, lot.cost, lot.time, lot.ref);
          lot.qty = r10(lot.qty - q); left -= q;
          if (lot.qty <= EPS) p.lots.shift();
        }
      } else {
        const q = Math.min(left, p.avgQty);
        if (q > EPS) { take(q, p.avgCost, null, null); p.avgQty = r10(p.avgQty - q); left -= q; }
      }
      rc.matched = matched;
      rc.proceeds = r10(matched.reduce((a, m) => a + m.qty, 0) * net);
      rc.costBasis = r10(matched.reduce((a, m) => a + m.qty * m.unitCost, 0));
      rc.gain = r10(matched.reduce((a, m) => a + m.gain, 0));
      if (left > EPS) {
        rc.unmatchedQty = r10(left);
        warnings.push(`row ${t.row}: sold ${r10(left)} ${t.symbol} more than the ledger holds — earlier buys missing? (no gain computed for that part)`);
      }
      const y = String(yearOf(t.time, off) ?? "unknown");
      const Y = (ledger.years[y] ||= {});
      const S = (Y[t.symbol] ||= { proceeds: 0, costBasis: 0, gain: 0, shortGain: 0, longGain: 0, unknownTermGain: 0, sells: 0 });
      S.proceeds = r10(S.proceeds + rc.proceeds); S.costBasis = r10(S.costBasis + rc.costBasis); S.gain = r10(S.gain + rc.gain); S.sells++;
      for (const m of matched) S[`${m.term}${m.term === "unknown" ? "TermGain" : "Gain"}`] = r10(S[`${m.term}${m.term === "unknown" ? "TermGain" : "Gain"}`] + m.gain);
    }
    const openQty = ledger.method === "fifo" ? p.lots.reduce((a, l) => a + l.qty, 0) : p.avgQty;
    const openCost = ledger.method === "fifo" ? p.lots.reduce((a, l) => a + l.qty * l.cost, 0) : p.avgQty * p.avgCost;
    rc.openQtyAfter = r10(openQty);
    rc.avgCostAfter = openQty > EPS ? r10(openCost / openQty) : null;
    rc.prevHash = ledger.lastHash;
    rc.hash = sha(canonical(rc));
    ledger.lastHash = rc.hash;
    if (t.time) ledger.lastTime = t.time;
    receipts.push(rc);
  }
  return { receipts, realized };
}

/** 의제취득가액 평가표: 기준일 보유분의 실제 취득가 vs 기준일 시가(구매자 제공) */
function deemedCost(ledger, snapshot) {
  if (!snapshot) return null;
  if (!snapshot.date || typeof snapshot.prices !== "object") throw new ServiceError("BAD_SNAPSHOT", "options.snapshot needs {date:'YYYY-MM-DD', prices:{SYMBOL: price}} (prices you supply)");
  const rows = Object.entries(ledger.positions).map(([symbol, p]) => {
    const qty = ledger.method === "fifo" ? p.lots.reduce((a, l) => a + l.qty, 0) : p.avgQty;
    if (qty <= EPS) return null;
    const actual = ledger.method === "fifo" ? p.lots.reduce((a, l) => a + l.qty * l.cost, 0) : p.avgQty * p.avgCost;
    const price = snapshot.prices[symbol] ?? snapshot.prices[symbol.split("/")[0]];
    const snapValue = typeof price === "number" ? qty * price : null;
    const applied = snapValue === null ? null : Math.max(actual, snapValue);
    return { symbol, qty: r10(qty), actualCost: r10(actual), snapshotPrice: price ?? null, snapshotValue: snapValue === null ? null : r10(snapValue),
      higherOf: snapValue === null ? "missing price" : snapValue > actual ? "snapshot value" : "actual cost", appliedCost: applied === null ? null : r10(applied),
      difference: applied === null ? null : r10(applied - actual) };
  }).filter(Boolean).sort((a, b) => a.symbol.localeCompare(b.symbol));
  return {
    date: snapshot.date, rule: "higher of actual acquisition cost and the value at the snapshot date (asset-level comparison)",
    note: "Korea (reported, Dec 2026): crypto held at the start of taxation may use the higher of actual cost and the 2028-12-31 market value. Confirm the promulgated law before relying on it.",
    rows, missingPrices: rows.filter((r) => r.snapshotPrice === null).map((r) => r.symbol),
  };
}

/**
 * kind: "receipt" (매 거래 영수증 + 장부 이어쓰기) | "schedule" (전체 기록 → 연도별 실현손익 명세) | "snapshot" (의제취득가액 평가표)
 */
export function runCryptoRecords(kind, req, limits) {
  const opts = req.options || {};
  const tz = opts.taxYearTimezone || "Z";
  const off = parseOffset(tz);
  const longTermDays = Number.isInteger(opts.longTermDays) && opts.longTermDays > 0 ? opts.longTermDays : 365;
  const method = (req.method || opts.method || req.ledger?.method || "fifo").toLowerCase();
  if (!["fifo", "average"].includes(method)) throw new ServiceError("BAD_METHOD", 'method must be "fifo" or "average"');
  if (kind === "schedule" && req.ledger) throw new ServiceError("BAD_REQUEST", "schedule takes the full trade history in data (no ledger); use the receipt service to continue a ledger");
  if (kind === "snapshot" && !opts.snapshot && !req.snapshot) throw new ServiceError("BAD_SNAPSHOT", "snapshot needs options.snapshot {date, prices}");

  const { ledger, continued } = loadLedger(req, method, longTermDays, tz, opts.acceptUnverified === true);
  let n = { trades: [], sorted: [], invalid: [], warnings: [], duplicates: 0, records: [] };
  if (req.data !== undefined) n = normalizeTrades(req, limits);
  else if (kind !== "snapshot" || !continued) throw new ServiceError("NO_DATA", "send trades in data (CSV/JSON)");
  const warnings = [...n.warnings];
  let trades = n.sorted;
  const backdated = ledger.lastTime ? trades.filter((t) => t.time && t.time < ledger.lastTime) : [];
  if (backdated.length) {
    trades = trades.filter((t) => !backdated.includes(t));
    for (const t of backdated) warnings.push(`row ${t.row}: time ${t.time} is before the ledger's last entry (${ledger.lastTime}) — not posted; rebuild with the schedule service to include it`);
  }
  if (!trades.length && kind !== "snapshot") throw new ServiceError("NO_VALID_TRADES", "no postable trades");

  const { receipts, realized } = post(ledger, trades, off, warnings);
  const snap = deemedCost(ledger, opts.snapshot || req.snapshot);
  ledger.stateHash = stateHashOf(ledger);

  const years = Object.entries(ledger.years).sort().map(([year, syms]) => {
    const list = Object.entries(syms).map(([symbol, v]) => ({ symbol, ...v })).sort((a, b) => a.symbol.localeCompare(b.symbol));
    const sum = (k) => r10(list.reduce((a, v) => a + v[k], 0));
    const quotes = [...new Set(list.map((v) => (v.symbol.includes("/") ? v.symbol.split("/").pop() : "?")))];
    return { year, quoteCurrencies: quotes, proceeds: sum("proceeds"), costBasis: sum("costBasis"), gain: sum("gain"), shortGain: sum("shortGain"), longGain: sum("longGain"), unknownTermGain: sum("unknownTermGain"), bySymbol: list };
  });
  if (years.some((y) => y.quoteCurrencies.length > 1)) warnings.push("a tax year mixes quote currencies: year totals add them without conversion — use bySymbol figures or send trades in one currency");

  const cols = ["seq", "ref", "symbol", "closedAt", "taxYear", "qty", "openedAt", "holdingDays", "term", "unitCost", "proceeds", "gain"];
  const recs = realized.map((m) => ({ ...m, taxYear: yearOf(m.closedAt, off) ?? "", openedAt: m.openedAt ?? "", holdingDays: m.holdingDays ?? "" }));
  const totalGain = r10(receipts.reduce((a, r) => a + (r.gain || 0), 0));
  const title = { receipt: "Trade receipts", schedule: "Gains schedule", snapshot: "Deemed cost snapshot" }[kind];
  return {
    notes: [
      `${title}: posted ${receipts.length} trade(s) (${method.toUpperCase()}, fees in cost/proceeds, tax year by ${tz}), realized gain this job ${totalGain}.`,
      continued ? `Continued the ledger from seq ${ledger.seq - receipts.length}; send the returned ledger with your next trades.` : "New ledger started; send the returned ledger with your next trades to keep one continuous, hash-chained record.",
      DISCLAIMER,
    ],
    summary: { kind, method, rowsIn: n.records.length, posted: receipts.length, duplicatesRemoved: n.duplicates, invalidRows: n.invalid.length, backdatedSkipped: backdated.length,
      realizedGain: totalGain, ledgerSeq: ledger.seq, lastHash: ledger.lastHash, stateHash: ledger.stateHash, continued, warnings: warnings.length },
    receipts: kind === "schedule" ? receipts.slice(-50) : receipts.slice(0, 1000),
    receiptsTruncated: kind === "schedule" ? receipts.length > 50 : receipts.length > 1000,
    taxYears: years,
    deemedCost: snap,
    ledger,
    invalidRows: n.invalid.slice(0, 200),
    warnings: warnings.slice(0, 200),
    output: { format: "csv", rows: recs.length, columns: cols, data: serialize(cols, recs, "csv") },
    disclaimer: DISCLAIMER,
  };
}

/** 영수증 체인 검증(구매자·감사인용 보조 함수) */
export function verifyReceiptChain(receipts, startHash = "0".repeat(64)) {
  let prev = startHash;
  for (const r of receipts) {
    if (r.prevHash !== prev) return { ok: false, at: r.seq, reason: "prevHash break" };
    if (sha(canonical({ ...r, hash: undefined })) !== r.hash) return { ok: false, at: r.seq, reason: "hash mismatch" };
    prev = r.hash;
  }
  return { ok: true, lastHash: prev };
}

export const CRYPTO_SERVICES = { "crypto-trade-receipt": "receipt", "crypto-gains-schedule": "schedule", "deemed-cost-snapshot": "snapshot" };
