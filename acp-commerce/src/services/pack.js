// 상품: LLM Context Packer (프롬프트에 넣을 표 데이터를 토큰 절약형으로 압축)
// 빈 열·상수 열 제거, 중복 행 제거, 긴 문자열 자르기, 소수 자릿수 정리, 열 단위(columnar) JSON 등 압축 포맷
// 정보 손실 항목은 모두 보고(어떤 열을 왜 뺐는지, 상수 열의 값). 토큰 수는 문자/4 근사치
import { loadTable, serialize, isBlank, ServiceError } from "./common.js";

export const PACK_FORMATS = ["columnar", "csv", "tsv", "json", "jsonl", "markdown"];
const estTokens = (s) => Math.ceil(s.length / 4);

function toMarkdown(columns, records) {
  const esc = (v) => String(v ?? "").replace(/\|/g, "\\|").replace(/\r?\n/g, " ");
  return [`| ${columns.map(esc).join(" | ")} |`, `|${columns.map(() => "---").join("|")}|`, ...records.map((r) => `| ${columns.map((c) => esc(r[c])).join(" | ")} |`)].join("\n") + "\n";
}

export function runPack(req, limits) {
  const opts = { dropEmptyColumns: true, dropConstantColumns: true, dedupe: true, maxStringLength: 200, decimals: null, outputFormat: "columnar", keepColumns: [], ...(req.options || {}) };
  if (!PACK_FORMATS.includes(opts.outputFormat)) throw new ServiceError("BAD_OPTION", `outputFormat must be one of ${PACK_FORMATS.join(", ")}`);
  if (opts.maxStringLength !== null && (!Number.isInteger(opts.maxStringLength) || opts.maxStringLength < 10)) throw new ServiceError("BAD_OPTION", "maxStringLength must be an integer >= 10 or null");
  if (opts.decimals !== null && (!Number.isInteger(opts.decimals) || opts.decimals < 0 || opts.decimals > 10)) throw new ServiceError("BAD_OPTION", "decimals must be an integer 0-10 or null");
  const original = typeof req.data === "string" ? req.data : JSON.stringify(req.data ?? null);
  const table = loadTable(req.data, req.format, limits);
  const keep = new Set([].concat(opts.keepColumns || []));
  let { columns, records } = table;
  records = records.map((r) => {
    const o = {};
    for (const c of columns) {
      let v = r[c];
      if (v !== null && typeof v === "object") v = JSON.stringify(v);
      o[c] = v;
    }
    return o;
  });

  const dropped = [];
  const constants = {};
  columns = columns.filter((c) => {
    if (keep.has(c)) return true;
    const vals = records.map((r) => r[c]);
    if (opts.dropEmptyColumns && vals.every(isBlank)) { dropped.push({ column: c, reason: "empty" }); return false; }
    if (opts.dropConstantColumns && records.length > 1) {
      const s = new Set(vals.map((v) => String(v ?? "")));
      if (s.size === 1) { dropped.push({ column: c, reason: "constant" }); constants[c] = vals[0]; return false; }
    }
    return true;
  });

  let truncated = 0;
  let rounded = 0;
  records = records.map((r) => {
    const o = {};
    for (const c of columns) {
      let v = r[c];
      if (typeof v === "string") {
        const t = v.replace(/\s+/g, " ").trim();
        v = t;
        if (opts.maxStringLength && v.length > opts.maxStringLength) { v = v.slice(0, opts.maxStringLength - 1) + "…"; truncated++; }
        if (opts.decimals !== null && /^-?\d+\.\d+$/.test(v)) { const x = Number(Number(v).toFixed(opts.decimals)); if (String(x) !== v) rounded++; v = String(x); }
      } else if (typeof v === "number" && opts.decimals !== null && !Number.isInteger(v)) { const x = Number(v.toFixed(opts.decimals)); if (x !== v) rounded++; v = x; }
      o[c] = v ?? "";
    }
    return o;
  });

  let duplicates = 0;
  if (opts.dedupe) {
    const seen = new Set();
    records = records.filter((r) => { const k = JSON.stringify(columns.map((c) => r[c])); if (seen.has(k)) { duplicates++; return false; } seen.add(k); return true; });
  }

  let data;
  if (opts.outputFormat === "columnar") data = JSON.stringify({ columns, rows: records.map((r) => columns.map((c) => r[c])), ...(Object.keys(constants).length ? { constants } : {}) });
  else if (opts.outputFormat === "markdown") data = toMarkdown(columns, records);
  else data = serialize(columns, records, opts.outputFormat);

  const tin = estTokens(original);
  const tout = estTokens(data);
  const savedPct = tin ? Math.max(0, Math.round((1 - tout / tin) * 1000) / 10) : 0;
  return {
    notes: [
      `Packed ${table.records.length} rows × ${table.columns.length} columns into ${records.length} rows × ${columns.length} columns (${opts.outputFormat}). Estimated tokens ${tin} → ${tout} (−${savedPct}%).`,
      dropped.length ? `Dropped ${dropped.length} column(s): ${dropped.map((d) => `${d.column} (${d.reason})`).join(", ")}. Constant values are kept in 'constants' so no information is lost.` : "No columns dropped.",
      truncated || rounded || duplicates ? `Lossy steps (as requested): ${truncated} long string(s) truncated, ${rounded} number(s) rounded, ${duplicates} duplicate row(s) removed.` : "No lossy changes were needed.",
      "Token counts are an estimate (characters / 4); the exact count depends on your model's tokenizer.",
    ],
    summary: { rowsIn: table.records.length, rowsOut: records.length, columnsIn: table.columns.length, columnsOut: columns.length, charsIn: original.length, charsOut: data.length, estTokensIn: tin, estTokensOut: tout, savedPct, duplicatesRemoved: duplicates, stringsTruncated: truncated, numbersRounded: rounded, inputFormat: table.format },
    droppedColumns: dropped,
    constants,
    output: { format: opts.outputFormat, rows: records.length, columns, data },
  };
}
