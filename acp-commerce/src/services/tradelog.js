// 상품: Trade Log & PnL (거래내역 정리 + 선입선출 실현손익)
// 거래소·지갑마다 다른 내보내기 형식(CSV/JSON)을 표준 거래내역으로 정리하고, 종목별 FIFO(또는 평균단가) 실현손익·수수료·잔량을 계산한다.
// 매매·주문·시세 조회를 하지 않는다 (받은 기록만 계산). LLM 호출 없음: 같은 입력 → 같은 결과
import { ServiceError, loadTable, serialize, parseNumber, isBlank } from "./common.js";

const ALIASES = {
  time: ["time", "timestamp", "date", "datetime", "executed_at", "executedat", "trade_time", "filled_at", "created_at", "date(utc)", "time(utc)", "일시", "체결시간", "거래일시"],
  symbol: ["symbol", "pair", "market", "instrument", "ticker", "asset", "coin", "token", "종목", "마켓", "코인"],
  side: ["side", "type", "direction", "action", "trade_type", "buy/sell", "구분", "매매구분", "거래구분"],
  qty: ["qty", "quantity", "amount", "size", "filled", "executed", "volume", "base_amount", "수량", "체결수량", "거래수량"],
  price: ["price", "avg_price", "fill_price", "execution_price", "rate", "단가", "체결가격", "가격"],
  fee: ["fee", "fees", "commission", "trading_fee", "수수료"],
  feeCurrency: ["fee_currency", "fee_asset", "commission_asset", "feecoin", "fee_coin", "수수료통화"],
  id: ["id", "trade_id", "tradeid", "tx", "txid", "tx_hash", "txhash", "hash", "order_id", "fill_id", "체결번호"],
};
const BUY = new Set(["buy", "b", "bid", "long", "매수", "purchase", "in"]);
const SELL = new Set(["sell", "s", "ask", "short", "매도", "sale", "out"]);
const EPS = 1e-12;
const r10 = (x) => Math.round(x * 1e10) / 1e10;

const norm = (s) => String(s).trim().toLowerCase().replace(/[\s-]+/g, "_");

export function mapColumns(columns, given = {}) {
  const map = {};
  for (const [k, names] of Object.entries(ALIASES)) {
    if (given[k]) {
      if (!columns.includes(given[k])) throw new ServiceError("BAD_MAPPING", `columns.${k}="${given[k]}" not found. Columns: ${columns.join(", ")}`);
      map[k] = given[k];
      continue;
    }
    const hit = columns.find((c) => names.includes(norm(c)));
    if (hit) map[k] = hit;
  }
  const missing = ["symbol", "qty", "price"].filter((k) => !map[k]); // side 열이 없으면 수량 부호로 방향 판단
  if (missing.length) throw new ServiceError("MISSING_COLUMNS", `Could not find column(s) for: ${missing.join(", ")}. Columns: ${columns.join(", ")}. Send options.columns, e.g. {"qty":"Executed"}`);
  return map;
}

/** ISO, "YYYY-MM-DD HH:MM[:SS]", 유닉스 초/밀리초 → ISO 문자열. 실패 시 null */
export function parseTime(v) {
  if (isBlank(v)) return null;
  if (typeof v === "number" || /^\d{9,13}(\.\d+)?$/.test(String(v).trim())) {
    const n = Number(v);
    const ms = n < 1e11 ? n * 1000 : n;
    const d = new Date(ms);
    return Number.isNaN(d.getTime()) ? null : d.toISOString();
  }
  const s = String(v).trim().replace(/^(\d{4})[./](\d{1,2})[./](\d{1,2})/, (_, y, m, d) => `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`);
  const m = s.match(/^(\d{4}-\d{2}-\d{2})(?:[T\s](\d{1,2}):(\d{2})(?::(\d{2})(\.\d+)?)?)?\s*(Z|UTC|[+-]\d{2}:?\d{2})?$/i);
  if (!m) return null;
  const [, day, hh = "0", mm = "00", ss = "00", frac = "", tz] = m;
  const zone = !tz || /^(z|utc)$/i.test(tz) ? "Z" : tz.length === 5 ? `${tz.slice(0, 3)}:${tz.slice(3)}` : tz;
  const d = new Date(`${day}T${hh.padStart(2, "0")}:${mm}:${ss}${frac}${zone}`);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

function parseSide(v, qty) {
  const s = norm(v ?? "");
  if (BUY.has(s)) return "buy";
  if (SELL.has(s)) return "sell";
  if (isBlank(v) && qty !== null) return qty < 0 ? "sell" : "buy"; // 부호로 방향 표시하는 형식
  return null;
}

/** 거래기록 정규화(열 자동 인식·방향·중복 제거·시간순 정렬). Trade Log·Crypto Records Desk 공용 */
export function normalizeTrades(req, limits) {
  const opts = req.options || {};
  const { columns, records, format } = loadTable(req.data, req.format, limits);
  const map = mapColumns(columns, opts.columns || req.columns || {});

  const warnings = [];
  const invalid = [];
  const seen = new Map();
  const trades = [];
  let duplicates = 0;
  records.forEach((r, i) => {
    const row = i + 1;
    const rawQty = parseNumber(r[map.qty]);
    const price = parseNumber(r[map.price]);
    const side = parseSide(map.side ? r[map.side] : null, rawQty);
    const symbol = isBlank(r[map.symbol]) ? null : String(r[map.symbol]).trim().toUpperCase().replace(/[\s_/-]+/g, "/");
    const time = map.time ? parseTime(r[map.time]) : null;
    const problems = [];
    if (!symbol) problems.push("symbol");
    if (!side) problems.push(map.side ? `side "${r[map.side]}"` : "side (no side column and qty has no sign)");
    if (rawQty === null || rawQty === 0) problems.push("qty");
    if (price === null || price < 0) problems.push("price");
    if (map.time && !time) problems.push(`time "${r[map.time]}"`);
    if (problems.length) { invalid.push({ row, reason: `unparseable ${problems.join(", ")}` }); return; }
    const qty = Math.abs(rawQty);
    const fee = map.fee ? Math.abs(parseNumber(r[map.fee]) ?? 0) : 0;
    const feeCurrency = map.feeCurrency && !isBlank(r[map.feeCurrency]) ? String(r[map.feeCurrency]).trim().toUpperCase() : null;
    const id = map.id && !isBlank(r[map.id]) ? String(r[map.id]).trim() : null;
    const key = id ? `id:${id}` : JSON.stringify([time, symbol, side, qty, price, fee]);
    if (seen.has(key)) { duplicates++; warnings.push(`row ${row}: duplicate of row ${seen.get(key)} removed`); return; }
    seen.set(key, row);
    trades.push({ row, time, symbol, side, qty, price, fee, feeCurrency, id });
  });
  if (!trades.length) throw new ServiceError("NO_VALID_TRADES", `No valid trades. First problems: ${invalid.slice(0, 5).map((x) => `row ${x.row} ${x.reason}`).join("; ")}`);

  // 시간순 정렬 (시간이 없으면 입력 순서 유지)
  const sorted = map.time ? [...trades].sort((a, b) => (a.time < b.time ? -1 : a.time > b.time ? 1 : a.row - b.row)) : trades;
  const outOfOrder = map.time && sorted.some((t, i) => t !== trades[i]);

  return { columns, records, format, map, trades, sorted, invalid, warnings, duplicates, outOfOrder };
}

export function runTradeLog(req, limits) {
  const opts = req.options || {};
  const method = (req.method || opts.method || "fifo").toLowerCase();
  if (!["fifo", "average"].includes(method)) throw new ServiceError("BAD_METHOD", 'method must be "fifo" or "average"');
  const { records, format, map, trades, sorted, invalid, warnings, duplicates, outOfOrder } = normalizeTrades(req, limits);
  const outFormat = req.outputFormat || (format === "json" || format === "jsonl" ? "json" : "csv");

  const book = new Map();
  const realizedLots = [];
  const feeOtherCcy = new Set();
  for (const t of sorted) {
    const quote = t.symbol.includes("/") ? t.symbol.split("/").pop() : null;
    const base = t.symbol.includes("/") ? t.symbol.split("/")[0] : t.symbol;
    let feeQuote = t.fee;
    if (t.fee && t.feeCurrency && quote && t.feeCurrency !== quote) {
      if (t.feeCurrency === base) feeQuote = t.fee * t.price; // 기초자산으로 낸 수수료는 체결가로 환산
      else { feeQuote = 0; feeOtherCcy.add(t.feeCurrency); }
    }
    const s = book.get(t.symbol) || { symbol: t.symbol, trades: 0, buyQty: 0, sellQty: 0, buyValue: 0, sellValue: 0, fees: 0, realized: 0, lots: [], avgQty: 0, avgCost: 0, unmatchedSellQty: 0 };
    s.trades++;
    s.fees += feeQuote;
    if (t.side === "buy") {
      s.buyQty += t.qty;
      s.buyValue += t.qty * t.price;
      const unitCost = t.price + feeQuote / t.qty; // 매수 수수료는 취득원가에 포함
      if (method === "fifo") s.lots.push({ qty: t.qty, cost: unitCost, time: t.time, row: t.row });
      else { s.avgCost = (s.avgCost * s.avgQty + unitCost * t.qty) / (s.avgQty + t.qty); s.avgQty += t.qty; }
    } else {
      s.sellQty += t.qty;
      s.sellValue += t.qty * t.price;
      let left = t.qty;
      const netUnit = t.price - feeQuote / t.qty; // 매도 수수료는 처분가에서 차감
      if (method === "fifo") {
        while (left > EPS && s.lots.length) {
          const lot = s.lots[0];
          const q = Math.min(left, lot.qty);
          const pnl = q * (netUnit - lot.cost);
          s.realized += pnl;
          realizedLots.push({ symbol: t.symbol, buyRow: lot.row, sellRow: t.row, qty: r10(q), buyCost: r10(lot.cost), sellPrice: r10(netUnit), pnl: r10(pnl), openedAt: lot.time, closedAt: t.time });
          lot.qty -= q; left -= q;
          if (lot.qty <= EPS) s.lots.shift();
        }
      } else {
        const q = Math.min(left, s.avgQty);
        if (q > EPS) {
          const pnl = q * (netUnit - s.avgCost);
          s.realized += pnl;
          realizedLots.push({ symbol: t.symbol, buyRow: null, sellRow: t.row, qty: r10(q), buyCost: r10(s.avgCost), sellPrice: r10(netUnit), pnl: r10(pnl), openedAt: null, closedAt: t.time });
          s.avgQty -= q; left -= q;
        }
      }
      if (left > EPS) {
        s.unmatchedSellQty += left;
        warnings.push(`row ${t.row}: sold ${r10(left)} ${t.symbol} more than held — buy history missing? (no PnL computed for that part)`);
      }
    }
    book.set(t.symbol, s);
  }
  if (outOfOrder) warnings.push("input was not in time order: trades were sorted by time before matching");
  if (feeOtherCcy.size) warnings.push(`fees in ${[...feeOtherCcy].join(", ")} were not converted (no price data) and are excluded from PnL`);
  if (!map.time) warnings.push("no time column: trades matched in input order");

  const positions = [...book.values()].map((s) => {
    const openQty = method === "fifo" ? s.lots.reduce((a, l) => a + l.qty, 0) : s.avgQty;
    const openCost = method === "fifo" ? s.lots.reduce((a, l) => a + l.qty * l.cost, 0) : s.avgQty * s.avgCost;
    return {
      symbol: s.symbol, trades: s.trades, buyQty: r10(s.buyQty), sellQty: r10(s.sellQty),
      avgBuyPrice: s.buyQty ? r10(s.buyValue / s.buyQty) : null, avgSellPrice: s.sellQty ? r10(s.sellValue / s.sellQty) : null,
      fees: r10(s.fees), realizedPnl: r10(s.realized), openQty: r10(openQty), openAvgCost: openQty > EPS ? r10(openCost / openQty) : null,
      unmatchedSellQty: r10(s.unmatchedSellQty),
    };
  }).sort((a, b) => a.symbol.localeCompare(b.symbol));

  const outCols = ["time", "symbol", "side", "qty", "price", "fee", "feeCurrency", "id", "sourceRow"];
  const outRecs = sorted.map((t) => ({ time: t.time ?? "", symbol: t.symbol, side: t.side, qty: t.qty, price: t.price, fee: t.fee, feeCurrency: t.feeCurrency ?? "", id: t.id ?? "", sourceRow: t.row }));
  const totalRealized = r10(positions.reduce((a, p) => a + p.realizedPnl, 0));
  const totalFees = r10(positions.reduce((a, p) => a + p.fees, 0));
  const quotes = [...new Set(positions.map((p) => (p.symbol.includes("/") ? p.symbol.split("/").pop() : "?")))];
  if (quotes.length > 1) warnings.push(`multiple quote currencies (${quotes.join(", ")}): totals add them without conversion — use per-symbol figures`);

  return {
    notes: [
      `Normalized ${trades.length} trade(s) across ${positions.length} symbol(s); ${duplicates} duplicate(s) removed, ${invalid.length} invalid row(s) skipped.`,
      `Realized PnL (${method.toUpperCase()}, fees included): ${totalRealized} ${quotes.length === 1 ? quotes[0] : "(mixed quote currencies)"}.`,
      "Computed only from the records you sent: no market prices, so open positions are reported at cost (no unrealized PnL). Not tax or investment advice.",
    ],
    summary: { rowsIn: records.length, tradesOut: trades.length, duplicatesRemoved: duplicates, invalidRows: invalid.length, symbols: positions.length, method, realizedPnl: totalRealized, fees: totalFees, quoteCurrencies: quotes, warnings: warnings.length },
    columnsDetected: map,
    positions,
    realizedLots: realizedLots.slice(0, 500),
    realizedLotsTruncated: realizedLots.length > 500,
    invalidRows: invalid.slice(0, 200),
    warnings: warnings.slice(0, 200),
    output: { format: outFormat, rows: outRecs.length, columns: outCols, data: serialize(outCols, outRecs, outFormat) },
  };
}
