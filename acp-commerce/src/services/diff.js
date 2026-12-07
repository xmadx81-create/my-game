// 상품: 데이터셋 비교 (Dataset Diff)
// 두 표(CSV/TSV/JSON/JSONL)를 키 기준으로 비교 → 추가·삭제·변경 행과 셀 단위 변경 내역, 열 구성 변화
// 키가 없으면 전체 행 기준(중복 수 포함) 비교. 결정적 처리 (LLM 없음)
import { loadTable, isBlank, parseNumber, ServiceError } from "./common.js";

const KEY_HINT = /^(id|key|code|uuid|sku|no|number|email)$|(_id|_key|_code)$/i;
const MAX_LIST = 500; // 납품물 크기 보호: 목록별 최대 행 수 (전체 건수는 summary에 정확히 표기)

function norm(v, o) {
  if (isBlank(v)) return null;
  let s = typeof v === "object" ? JSON.stringify(v) : String(v);
  if (o.trim) s = s.trim();
  if (o.ignoreCase) s = s.toLowerCase();
  return s;
}

function same(a, b, o) {
  const x = norm(a, o), y = norm(b, o);
  if (x === y) return true;
  if (x === null || y === null) return false;
  const nx = parseNumber(x), ny = parseNumber(y);
  return nx !== null && ny !== null && Math.abs(nx - ny) <= o.numericTolerance;
}

function detectKey(base, cmp) {
  const shared = base.columns.filter((c) => cmp.columns.includes(c));
  const uniqueIn = (t, c) => { const vals = t.records.map((r) => r[c]); return vals.every((v) => !isBlank(v)) && new Set(vals.map(String)).size === vals.length; };
  return shared.find((c) => KEY_HINT.test(c) && uniqueIn(base, c) && uniqueIn(cmp, c)) || null;
}

export function runDiff(req, limits) {
  const o = { trim: true, ignoreCase: false, numericTolerance: 0, ...(req.options || {}) };
  if (typeof o.numericTolerance !== "number" || o.numericTolerance < 0) throw new ServiceError("BAD_OPTION", "numericTolerance must be a non-negative number");
  if (req.base === undefined || req.compare === undefined) throw new ServiceError("MISSING_DATA", "Both 'base' and 'compare' datasets are required");
  const base = loadTable(req.base, req.format, limits);
  const cmp = loadTable(req.compare, req.format, limits);

  const columnsAdded = cmp.columns.filter((c) => !base.columns.includes(c));
  const columnsRemoved = base.columns.filter((c) => !cmp.columns.includes(c));
  const shared = base.columns.filter((c) => cmp.columns.includes(c));

  let keys = req.key === undefined ? null : Array.isArray(req.key) ? req.key : [req.key];
  if (keys) {
    const missing = keys.filter((k) => !shared.includes(k));
    if (missing.length) throw new ServiceError("BAD_KEY", `Key column(s) not found in both datasets: ${missing.join(", ")}`);
  } else {
    const k = detectKey(base, cmp);
    keys = k ? [k] : null;
  }

  const added = [], removed = [], changed = [];
  let unchanged = 0, addedCount = 0, removedCount = 0, changedCount = 0;

  if (keys) {
    const keyOf = (r) => JSON.stringify(keys.map((k) => norm(r[k], o)));
    const index = (t, label) => {
      const m = new Map();
      t.records.forEach((r, i) => {
        const k = keyOf(r);
        if (m.has(k)) throw new ServiceError("DUPLICATE_KEY", `Duplicate key ${k} in ${label} (rows ${m.get(k).row} and ${i + 1}); choose a unique 'key'`);
        m.set(k, { r, row: i + 1 });
      });
      return m;
    };
    const bi = index(base, "base"), ci = index(cmp, "compare");
    for (const [k, { r, row }] of ci) {
      const b = bi.get(k);
      if (!b) { addedCount++; if (added.length < MAX_LIST) added.push({ row, record: r }); continue; }
      const changes = {};
      for (const c of shared) if (!same(b.r[c], r[c], o)) changes[c] = { from: b.r[c] ?? null, to: r[c] ?? null };
      if (Object.keys(changes).length) { changedCount++; if (changed.length < MAX_LIST) changed.push({ key: Object.fromEntries(keys.map((x) => [x, r[x]])), baseRow: b.row, compareRow: row, changes }); }
      else unchanged++;
    }
    for (const [k, { r, row }] of bi) if (!ci.has(k)) { removedCount++; if (removed.length < MAX_LIST) removed.push({ row, record: r }); }
  } else {
    // 키 없음: 공통 열 기준 전체 행 비교 (같은 행이 여러 번 있으면 개수까지 비교)
    const sig = (r) => JSON.stringify(shared.map((c) => norm(r[c], o)));
    const bag = new Map();
    base.records.forEach((r, i) => { const s = sig(r); if (!bag.has(s)) bag.set(s, []); bag.get(s).push({ r, row: i + 1 }); });
    cmp.records.forEach((r, i) => {
      const list = bag.get(sig(r));
      if (list && list.length) { list.shift(); unchanged++; }
      else { addedCount++; if (added.length < MAX_LIST) added.push({ row: i + 1, record: r }); }
    });
    for (const list of bag.values()) for (const { r, row } of list) { removedCount++; if (removed.length < MAX_LIST) removed.push({ row, record: r }); }
  }

  const changedByColumn = {};
  for (const ch of changed) for (const c of Object.keys(ch.changes)) changedByColumn[c] = (changedByColumn[c] || 0) + 1;
  return {
    notes: [
      keys ? `Compared by key ${keys.join("+")}${req.key === undefined ? " (auto-detected)" : ""}.` : "No unique key found or given; compared whole rows (duplicates counted). Pass 'key' to get cell-level changes.",
      `${addedCount} added, ${removedCount} removed, ${changedCount} changed, ${unchanged} unchanged rows.`,
      columnsAdded.length || columnsRemoved.length ? `Columns added: ${columnsAdded.join(", ") || "none"}; removed: ${columnsRemoved.join(", ") || "none"}.` : "Column set is identical.",
    ],
    summary: { mode: keys ? "key" : "row", key: keys, rowsBase: base.records.length, rowsCompare: cmp.records.length, added: addedCount, removed: removedCount, changed: changedCount, unchanged, truncated: addedCount > added.length || removedCount > removed.length || changedCount > changed.length },
    columns: { added: columnsAdded, removed: columnsRemoved, shared },
    changedByColumn,
    added,
    removed,
    changed,
  };
}
