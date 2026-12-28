// Price Feed Check: 다른 에이전트·오라클·거래소에서 받은 시세(현재가 또는 OHLC 봉)를 쓰기 전에 점검하는 결정론적 엔진.
// 시세를 조회하지 않음(외부 호출 없음). 매매 신호·가격 예측을 하지 않으며, 데이터 품질만 판정.
//  - 현재가 모드: 종목별 여러 출처 비교(중앙값 대비 이탈, 자릿수 오류, 오래된 값, 단일 출처, 충돌 중복)
//  - OHLC 모드: 봉 일관성(고가·저가), 음수 거래량, 중복·역순 시각, 누락 봉, 급변, 멈춘 시세, 마지막 봉 지연
import { ServiceError, sha256, loadTable, parseNumber, toDelimited } from "./common.js";

const ALIASES = {
  symbol: ["symbol", "ticker", "pair", "asset", "market", "coin", "instrument", "종목", "종목명", "심볼"],
  price: ["price", "last", "lastprice", "value", "rate", "mid", "현재가", "가격", "시세"],
  source: ["source", "exchange", "provider", "venue", "feed", "oracle", "거래소", "출처"],
  time: ["time", "timestamp", "ts", "date", "datetime", "updatedat", "updated_at", "asof", "시간", "일시", "날짜", "시각"],
  open: ["open", "o", "시가"],
  high: ["high", "h", "고가"],
  low: ["low", "l", "저가"],
  close: ["close", "c", "종가"],
  volume: ["volume", "vol", "v", "거래량"],
};
const norm = (k) => String(k).toLowerCase().replace(/[\s_-]/g, "");
const NORM_ALIASES = Object.fromEntries(Object.entries(ALIASES).map(([k, list]) => [k, list.map(norm)]));

function mapColumns(columns) {
  const map = {};
  for (const [field, list] of Object.entries(NORM_ALIASES)) {
    const col = columns.find((c) => list.includes(norm(c)));
    if (col !== undefined) map[field] = col;
  }
  return map;
}

/** 시각 → epoch ms (UTC). 숫자(초·밀리초), ISO, "YYYY-MM-DD HH:MM[:SS]", "YYYY-MM-DD". 실패 시 null */
export function parseTime(v) {
  if (v === null || v === undefined || v === "") return null;
  if (typeof v === "number" || /^\d{9,13}(\.\d+)?$/.test(String(v).trim())) {
    const n = Number(v);
    if (!Number.isFinite(n)) return null;
    return n < 1e11 ? Math.round(n * 1000) : Math.round(n);
  }
  const s = String(v).trim();
  const m = s.match(/^(\d{4})[-./](\d{1,2})[-./](\d{1,2})(?:[T\s](\d{1,2}):(\d{2})(?::(\d{2})(?:\.(\d+))?)?)?\s*(Z|UTC|[+-]\d{2}:?\d{2})?$/i);
  if (!m) return null;
  const [, y, mo, d, hh = "0", mi = "0", ss = "0", , tz] = m;
  let t = Date.UTC(+y, +mo - 1, +d, +hh, +mi, +ss);
  const check = new Date(t);
  if (check.getUTCMonth() !== +mo - 1 || +hh > 23 || +mi > 59 || +ss > 59) return null;
  if (tz && /^[+-]/.test(tz)) {
    const sign = tz[0] === "-" ? -1 : 1, digits = tz.slice(1).replace(":", "");
    t -= sign * (+digits.slice(0, 2) * 60 + +digits.slice(2)) * 60e3;
  }
  return t;
}

const iso = (t) => (t === null || t === undefined ? null : new Date(t).toISOString().replace(".000Z", "Z"));
const r4 = (n) => Math.round(n * 1e4) / 1e4;
const median = (arr) => { const s = [...arr].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
/** 비율이 10^k(k=1..6)에 가까우면 자릿수·단위 오류로 판단 */
function decimalShift(ratio) {
  if (!(ratio > 0)) return 0;
  const k = Math.round(Math.log10(ratio));
  if (k === 0 || Math.abs(k) > 6) return 0;
  return Math.abs(ratio / 10 ** k - 1) <= 0.02 ? k : 0;
}

/** 붙여 넣기용 한 줄: 기준값·출처·기준 시각·판정 (예: "KODEX200 35010 - median of 2 sources (krx, naver), as of 2026-12-28T00:54:45Z, PASS") */
export function citationOf(info) {
  const names = info.sourceNames?.length ? ` (${info.sourceNames.join(", ")})` : "";
  const basis = info.sources > 1 ? `median of ${info.sources} sources${names}` : `single source${names}`;
  const when = info.latest ? `, as of ${info.latest}` : ", time not given";
  return `${info.symbol} ${info.reference} - ${basis}${when}, ${info.verdict}`;
}

export function runPriceFeedCheck(req = {}, limits = {}) {
  let data = req.prices ?? req.quotes ?? req.candles ?? req.ohlc ?? req.data;
  if (data === undefined || data === null || data === "") throw new ServiceError("MISSING_DATA", "Missing required field: prices (quotes or OHLC bars as JSON array, CSV or JSON string)");
  if (data && typeof data === "object" && !Array.isArray(data)) data = [data];
  const { columns, records } = loadTable(data, "auto", limits);
  if (!records.length) throw new ServiceError("EMPTY", "No price rows found");
  const o = { ...(req.options || {}), ...req };
  const maxAgeMin = Number(o.maxAgeMinutes ?? 15);
  const maxDev = Number(o.maxDeviationPct ?? 2);
  const maxJump = Number(o.maxJumpPct ?? 20);
  const frozenBars = Math.max(3, Number(o.frozenBars ?? 5));
  const gapFactor = Math.max(1.1, Number(o.gapFactor ?? 1.5));
  const col = mapColumns(columns);
  const mode = col.open !== undefined || col.high !== undefined || col.low !== undefined ? "ohlc" : "quotes";
  if (mode === "quotes" && col.price === undefined && col.close !== undefined) col.price = col.close;
  if (mode === "quotes" && col.price === undefined) throw new ServiceError("NO_PRICE_COLUMN", `No price column found. Use one of: ${ALIASES.price.slice(0, 6).join(", ")} (or open/high/low/close for bars). Columns seen: ${columns.slice(0, 12).join(", ")}`);
  if (mode === "ohlc" && ["open", "high", "low", "close"].some((f) => col[f] === undefined)) throw new ServiceError("INCOMPLETE_OHLC", "OHLC bars need open, high, low and close columns");

  const issues = [];
  const add = (symbol, row, severity, check, message, extra = {}) => issues.push({ symbol, row, severity, check, message, ...extra });
  const rows = records.map((r, i) => ({
    row: i + 1,
    symbol: col.symbol !== undefined && String(r[col.symbol] ?? "").trim() ? String(r[col.symbol]).trim().toUpperCase() : null,
    source: col.source !== undefined && String(r[col.source] ?? "").trim() ? String(r[col.source]).trim() : null,
    rawTime: col.time !== undefined ? r[col.time] : undefined,
    t: col.time !== undefined ? parseTime(r[col.time]) : null,
    price: mode === "quotes" ? parseNumber(r[col.price]) : null,
    open: mode === "ohlc" ? parseNumber(r[col.open]) : null,
    high: mode === "ohlc" ? parseNumber(r[col.high]) : null,
    low: mode === "ohlc" ? parseNumber(r[col.low]) : null,
    close: mode === "ohlc" ? parseNumber(r[col.close]) : null,
    volume: col.volume !== undefined ? parseNumber(r[col.volume]) : null,
  }));
  const defaultSymbol = col.symbol === undefined ? String(o.symbol || "SERIES").toUpperCase() : "(none)";
  for (const r of rows) {
    if (!r.symbol) {
      if (col.symbol !== undefined) add(defaultSymbol, r.row, "error", "missing_symbol", "Row has no symbol");
      r.symbol = defaultSymbol;
    }
    if (r.rawTime !== undefined && r.rawTime !== null && r.rawTime !== "" && r.t === null) add(r.symbol, r.row, "warn", "bad_timestamp", `Unrecognised timestamp "${String(r.rawTime).slice(0, 40)}"`);
  }

  const times = rows.map((r) => r.t).filter((t) => t !== null);
  const asOfGiven = o.asOf !== undefined && o.asOf !== null && o.asOf !== "";
  const asOf = asOfGiven ? parseTime(o.asOf) : times.length ? Math.max(...times) : null;
  if (asOfGiven && asOf === null) throw new ServiceError("BAD_ASOF", `Unrecognised asOf "${o.asOf}" (use ISO time, e.g. 2026-12-24T05:00:00Z)`);
  const maxAgeMs = maxAgeMin * 60e3;

  const groups = new Map();
  for (const r of rows) (groups.get(r.symbol) || groups.set(r.symbol, []).get(r.symbol)).push(r);
  const symbols = [];

  for (const [symbol, list] of groups) {
    const info = { symbol, rows: list.length };
    if (mode === "quotes") {
      const valid = [];
      for (const r of list) {
        if (r.price === null || !(r.price > 0)) { add(symbol, r.row, "error", "invalid_price", `Price is ${r.price === null ? "not a number" : r.price} (must be > 0)`, { source: r.source }); continue; }
        valid.push(r);
      }
      // 같은 출처·같은 시각 중복
      const seen = new Map();
      for (const r of valid) {
        const k = `${r.source ?? ""}|${r.t ?? r.rawTime ?? ""}`;
        if (!seen.has(k)) { seen.set(k, r); continue; }
        const first = seen.get(k);
        if (first.price !== r.price) add(symbol, r.row, "error", "conflicting_duplicate", `Same source and time as row ${first.row} but price ${r.price} vs ${first.price}`, { source: r.source });
        else add(symbol, r.row, "info", "duplicate_quote", `Duplicate of row ${first.row}`, { source: r.source });
        r.dup = true;
      }
      const uniq = valid.filter((r) => !r.dup);
      const sources = new Set(uniq.map((r) => r.source ?? `row${r.row}`));
      info.sources = sources.size;
      // 출처 이름(표기용): 출처 열이 없는 행은 이름 없이 건수만
      info.sourceNames = [...new Set(uniq.map((r) => r.source).filter((x) => x !== null && x !== undefined && String(x).trim() !== "").map(String))].sort();
      if (uniq.length) {
        const ref = median(uniq.map((r) => r.price));
        info.reference = r4(ref);
        info.spreadPct = uniq.length > 1 ? r4(((Math.max(...uniq.map((r) => r.price)) - Math.min(...uniq.map((r) => r.price))) / ref) * 100) : 0;
        if (uniq.length === 1) add(symbol, uniq[0].row, "info", "single_source", "Only one quote: cannot cross-check against another source", { source: uniq[0].source });
        for (const r of uniq) {
          if (uniq.length < 2) break;
          const others = uniq.filter((x) => x !== r).map((x) => x.price);
          const base = uniq.length >= 3 ? median(others) : others[0];
          const dev = ((r.price - base) / base) * 100;
          r.devPct = r4(dev);
          const k = decimalShift(r.price / base);
          if (k) add(symbol, r.row, "error", "decimal_shift", `Price ${r.price} is about 10^${k} x the other sources (${r4(base)}): unit or decimal error`, { source: r.source, deviationPct: r4(dev) });
          else if (Math.abs(dev) > maxDev) {
            if (uniq.length >= 3) add(symbol, r.row, Math.abs(dev) > 2 * maxDev ? "error" : "warn", "outlier", `Deviates ${r4(dev)}% from the median of other sources (${r4(base)}), limit ${maxDev}%`, { source: r.source, deviationPct: r4(dev) });
            else if (r === uniq[0]) add(symbol, r.row, "warn", "sources_disagree", `Two sources differ by ${r4(Math.abs(dev))}% (limit ${maxDev}%): add a third source to tell which is wrong`, { source: r.source, deviationPct: r4(dev) });
          }
        }
      }
      for (const r of uniq) {
        if (r.t === null) { if (col.time === undefined || r.rawTime === undefined || r.rawTime === "" || r.rawTime === null) add(symbol, r.row, "info", "no_timestamp", "No timestamp: freshness not checked", { source: r.source }); continue; }
        if (asOf !== null && asOf - r.t > maxAgeMs) add(symbol, r.row, "warn", "stale", `Quote is ${Math.round((asOf - r.t) / 60e3)} min old (limit ${maxAgeMin} min)`, { source: r.source, time: iso(r.t) });
        if (asOfGiven && r.t - asOf > 5 * 60e3) add(symbol, r.row, "warn", "future_time", `Timestamp ${iso(r.t)} is after asOf`, { source: r.source });
      }
      info.latest = uniq.some((r) => r.t !== null) ? iso(Math.max(...uniq.filter((r) => r.t !== null).map((r) => r.t))) : null;
    } else {
      const bars = [];
      for (const r of list) {
        const f = ["open", "high", "low", "close"].filter((k) => r[k] === null || !(r[k] > 0));
        if (f.length) { add(symbol, r.row, "error", "invalid_ohlc", `${f.join(", ")} not a positive number`); continue; }
        if (r.high < Math.max(r.open, r.close) || r.low > Math.min(r.open, r.close) || r.low > r.high)
          add(symbol, r.row, "error", "ohlc_inconsistent", `high ${r.high} / low ${r.low} do not contain open ${r.open} and close ${r.close}`);
        if (r.volume !== null && r.volume < 0) add(symbol, r.row, "error", "negative_volume", `Volume ${r.volume} is negative`);
        if (r.t === null) { add(symbol, r.row, "error", "no_timestamp", "Bar has no usable timestamp: cannot order the series"); continue; }
        bars.push(r);
      }
      // 역순·중복 시각
      for (let i = 1; i < bars.length; i++) if (bars[i].t < bars[i - 1].t) { add(symbol, bars[i].row, "warn", "out_of_order", "Bars are not in time order (sorted before checking)"); break; }
      bars.sort((a, b) => a.t - b.t || a.row - b.row);
      const series = [];
      for (const b of bars) {
        const prev = series[series.length - 1];
        if (prev && prev.t === b.t) {
          const same = ["open", "high", "low", "close", "volume"].every((k) => prev[k] === b[k]);
          add(symbol, b.row, same ? "info" : "error", same ? "duplicate_bar" : "conflicting_duplicate", same ? `Duplicate of row ${prev.row}` : `Same time as row ${prev.row} with different values`);
          continue;
        }
        series.push(b);
      }
      info.bars = series.length;
      const diffs = series.slice(1).map((b, i) => b.t - series[i].t).filter((d) => d > 0);
      const interval = diffs.length ? median(diffs) : null;
      info.intervalSec = interval ? interval / 1000 : null;
      let frozen = 0;
      for (let i = 1; i < series.length; i++) {
        const a = series[i - 1], b = series[i];
        if (interval && b.t - a.t > gapFactor * interval) {
          const missing = Math.round((b.t - a.t) / interval) - 1;
          add(symbol, b.row, "warn", "gap", `${missing} bar(s) missing between ${iso(a.t)} and ${iso(b.t)}`, { missingBars: missing });
        }
        const ratio = b.close / a.close, k = decimalShift(ratio), chg = (ratio - 1) * 100;
        if (k) add(symbol, b.row, "error", "decimal_shift", `Close ${b.close} is about 10^${k} x previous close ${a.close}: unit or decimal error`);
        else if (Math.abs(chg) > maxJump) add(symbol, b.row, "warn", "jump", `Close moved ${r4(chg)}% from the previous bar (limit ${maxJump}%): confirm with a second source`, { changePct: r4(chg) });
        const flat = b.open === b.high && b.high === b.low && b.low === b.close && b.close === a.close;
        frozen = flat ? frozen + 1 : 0;
        if (frozen === frozenBars - 1) add(symbol, b.row, "warn", "frozen", `${frozenBars} bars in a row with the same price ${b.close}: feed may be stuck`);
      }
      if (series.length) {
        const last = series[series.length - 1];
        info.lastClose = last.close;
        info.latest = iso(last.t);
        const allowed = Math.max(maxAgeMs, interval ? 2 * interval : 0);
        if (asOfGiven && asOf - last.t > allowed) add(symbol, last.row, "warn", "stale", `Last bar is ${Math.round((asOf - last.t) / 60e3)} min old (limit ${Math.round(allowed / 60e3)} min)`, { time: iso(last.t) });
      }
    }
    const mine = issues.filter((x) => x.symbol === symbol);
    const errors = mine.filter((x) => x.severity === "error").length, warns = mine.filter((x) => x.severity === "warn").length;
    info.verdict = errors ? "FAIL" : warns ? "REVIEW" : "PASS";
    info.score = Math.max(0, 100 - 25 * errors - 8 * warns);
    info.issues = mine.length;
    if (mode === "quotes" && info.reference !== undefined) info.citation = citationOf(info);
    symbols.push(info);
  }

  issues.sort((a, b) => a.row - b.row || a.check.localeCompare(b.check));
  const count = (s) => issues.filter((x) => x.severity === s).length;
  const summary = {
    mode,
    rows: rows.length,
    symbols: symbols.length,
    pass: symbols.filter((s) => s.verdict === "PASS").length,
    review: symbols.filter((s) => s.verdict === "REVIEW").length,
    fail: symbols.filter((s) => s.verdict === "FAIL").length,
    errors: count("error"),
    warnings: count("warn"),
    info: count("info"),
    asOf: iso(asOf),
    asOfSource: asOfGiven ? "request" : asOf !== null ? "latest timestamp in data" : "none",
    thresholds: { maxAgeMinutes: maxAgeMin, maxDeviationPct: maxDev, maxJumpPct: maxJump, frozenBars, gapFactor },
    columns: col,
  };
  const csvCols = ["row", "symbol", "source", "severity", "check", "message"];
  const output = { format: "csv", rows: issues.length, data: toDelimited(csvCols, issues.map((x) => ({ ...x, source: x.source ?? "" }))) };
  const notes = [
    `${summary.symbols} symbol(s): ${summary.pass} PASS, ${summary.review} REVIEW, ${summary.fail} FAIL (${mode === "quotes" ? "cross-source quote check" : "OHLC bar check"}).`,
    asOfGiven ? null : "Freshness was measured against the latest timestamp in your data. Send asOf (current time) to catch a feed that stopped updating.",
    "Data-quality check only: no market data was fetched. This is not a trading signal or a price forecast.",
  ].filter(Boolean);
  const body = { notes, summary, symbols, issues, output };
  return { ...body, sha256: sha256(JSON.stringify(body)) };
}
