#!/usr/bin/env node
// 주문 처리 도구(로컬 전용): 엑셀·CSV 파일을 정리·중복 제거·(선택)개인정보 가림 후
// 정리된 엑셀과 한국어 검수 보고서를 만든다. 화면에는 건수만 출력하고 데이터 내용은 출력하지 않는다.
//
// 사용 예:
//   node src/bin/desk.js 고객명단.xlsx
//   node src/bin/desk.js 1월.xlsx 2월.xlsx 3월.csv --keys 전화,이메일 --out 결과
//   node src/bin/desk.js 명단.xlsx --mask            (이름·전화·이메일 등 가림)
//   node src/bin/desk.js 명단.xlsx --mask --mask-mode hash --salt 사내비밀값
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { basename, extname, join, resolve } from "node:path";
import ExcelJS from "exceljs";
import { runClean } from "../services/clean.js";
import { runPiiMask } from "../services/pii.js";
import { loadTable, ServiceError } from "../services/common.js";

const LIMITS = { maxInputBytes: 200_000_000, maxRows: 1_000_000 };
const SOURCE_COL = "원본파일";

// 크몽 패키지(2026-12-31 관리자 확정): 한도 점검과 납품 안내문 작성에 사용
export const PACKAGES = {
  basic: { ko: "기본", price: 15000, files: 1, rows: 3000, keys: false, mask: false, days: 1, revisions: 1 },
  standard: { ko: "표준", price: 39000, files: 5, rows: 30000, keys: true, mask: true, days: 2, revisions: 2 },
  premium: { ko: "정기", price: 79000, files: 5, rows: 30000, keys: true, mask: true, days: 1, revisions: 1 },
};
const PKG_ALIAS = { basic: "basic", 기본: "basic", standard: "standard", 표준: "standard", premium: "premium", 정기: "premium" };

/** 패키지 한도 점검: 넘으면 경고 문장 목록(작업은 계속하고 관리자가 판단) */
export function packageWarnings(pkgId, { files, rowsIn, keys, mask }) {
  const p = PACKAGES[pkgId], w = [];
  if (files > p.files) w.push(`파일 ${files}개: ${p.ko} 패키지는 ${p.files}개까지입니다.`);
  if (rowsIn > p.rows) w.push(`행 ${rowsIn.toLocaleString("ko-KR")}개: ${p.ko} 패키지는 ${p.rows.toLocaleString("ko-KR")}행까지입니다.`);
  if (keys && !p.keys) w.push(`기준 열 지정 중복 제거는 표준 패키지부터입니다.`);
  if (mask && !p.mask) w.push(`개인정보 가림은 표준 패키지부터입니다.`);
  return w;
}

/** 크몽 메시지로 보낼 납품 안내문(값은 넣지 않고 건수만) */
export function deliveryNote(pkgId, { summary: s, masked, files, keys, warnings }) {
  const p = PACKAGES[pkgId];
  return [
    `안녕하세요. 주문하신 [${p.ko}] 엑셀 데이터 정리 작업을 완료해 결과 파일을 보내 드립니다.`,
    "",
    "■ 작업 결과",
    `- 받은 파일: ${files.length}개, 합계 ${s.rowsIn.toLocaleString("ko-KR")}행`,
    `- 중복 제거: ${s.duplicatesDropped.toLocaleString("ko-KR")}행${keys ? ` (기준: ${keys.join(", ")})` : " (모든 칸이 같은 행)"}`,
    `- 빈 행 제거: ${s.emptyRowsDropped.toLocaleString("ko-KR")}행`,
    `- 형식 통일: 날짜 ${s.datesStandardized} · 숫자 ${s.numbersStandardized} · 전화 ${s.phonesStandardized} · 이메일 ${s.emailsLowercased}칸`,
    masked !== null && masked !== undefined ? `- 개인정보 가림: ${masked}개` : null,
    `- 최종: ${s.rowsOut.toLocaleString("ko-KR")}행`,
    s.invalidEmails || s.invalidDates ? `- 확인 필요: 형식이 맞지 않는 이메일 ${s.invalidEmails}칸, 읽을 수 없는 날짜 ${s.invalidDates}칸 (검수보고서 시트에 위치 표시)` : null,
    "",
    "■ 보내 드린 파일",
    "- 정리결과.xlsx: 정리결과 / 검수보고서 / 변경예시 시트",
    "",
    `수정은 ${p.revisions}회까지 가능합니다. 확인 후 고칠 부분을 말씀해 주세요.`,
    "보내 주신 원본과 결과 파일은 납품 7일 후 삭제합니다.",
    warnings.length ? `
[관리자 확인용, 보내기 전에 지우세요] ${warnings.join(" ")}` : null,
  ].filter((x) => x !== null).join("\n");
}

export function parseArgs(argv) {
  const opt = { files: [], keys: null, out: "정리결과", mask: false, maskMode: "mask", salt: undefined, sheet: null, sourceColumn: null, keepEmptyColumns: true };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const next = () => { if (i + 1 >= argv.length) throw new ServiceError("BAD_ARGS", `${a} 뒤에 값이 필요합니다.`); return argv[++i]; };
    if (a === "--keys") opt.keys = next().split(",").map((s) => s.trim()).filter(Boolean);
    else if (a === "--out") opt.out = next();
    else if (a === "--mask") opt.mask = true;
    else if (a === "--mask-mode") opt.maskMode = next();
    else if (a === "--salt") opt.salt = next();
    else if (a === "--sheet") opt.sheet = next();
    else if (a === "--source-column") opt.sourceColumn = true;
    else if (a === "--no-source-column") opt.sourceColumn = false;
    else if (a === "--drop-empty-columns") opt.keepEmptyColumns = false;
    else if (a === "--order") { const v = next(); opt.order = PKG_ALIAS[v.toLowerCase?.() ?? v] || PKG_ALIAS[v]; if (!opt.order) throw new ServiceError("BAD_ARGS", "--order 는 기본|표준|정기 (basic|standard|premium) 중 하나입니다."); }
    else if (a === "-h" || a === "--help") opt.help = true;
    else if (a.startsWith("--")) throw new ServiceError("BAD_ARGS", `알 수 없는 옵션: ${a}`);
    else opt.files.push(a);
  }
  if (!["mask", "hash", "redact"].includes(opt.maskMode)) throw new ServiceError("BAD_ARGS", "--mask-mode 는 mask, hash, redact 중 하나입니다.");
  if (opt.sourceColumn === null) opt.sourceColumn = opt.files.length > 1;
  return opt;
}

const cellValue = (v) => {
  if (v === null || v === undefined) return "";
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  if (typeof v === "object") {
    if ("result" in v) return cellValue(v.result); // 수식 → 계산값
    if ("text" in v) return String(v.text); // 하이퍼링크
    if (Array.isArray(v.richText)) return v.richText.map((t) => t.text).join("");
    if ("error" in v) return "";
  }
  return v;
};

/** 엑셀 시트 → 객체 배열. 첫 번째로 값이 있는 행을 머리글로 본다. */
export async function readXlsx(buf, sheetName = null) {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(buf);
  const ws = sheetName ? wb.getWorksheet(sheetName) : wb.worksheets.find((w) => w.actualRowCount > 0) || wb.worksheets[0];
  if (!ws) throw new ServiceError("NO_SHEET", sheetName ? `시트 '${sheetName}'를 찾을 수 없습니다.` : "시트가 없습니다.");
  let headers = null;
  const rows = [];
  ws.eachRow({ includeEmpty: false }, (row) => {
    const vals = [];
    for (let c = 1; c <= ws.columnCount; c++) vals.push(cellValue(row.getCell(c).value));
    if (!headers) {
      const seen = {};
      headers = vals.map((h, i) => {
        let name = String(h ?? "").trim() || `열${i + 1}`;
        if (seen[name]) name = `${name}_${++seen[name]}`; else seen[name] = 1;
        return name;
      });
      return;
    }
    rows.push(Object.fromEntries(headers.map((h, i) => [h, vals[i] ?? ""])));
  });
  return { rows, sheet: ws.name };
}

export async function readInput(path, sheet) {
  const ext = extname(path).toLowerCase();
  const buf = await readFile(path);
  if (ext === ".xlsx" || ext === ".xlsm") return readXlsx(buf, sheet);
  if (ext === ".xls") throw new ServiceError("OLD_EXCEL", "옛 엑셀 형식(.xls)은 지원하지 않습니다. 엑셀에서 .xlsx로 다시 저장해 주세요.");
  const text = buf.toString("utf8").replace(/^\uFEFF/, "");
  const { records } = loadTable(text, "auto", LIMITS);
  return { rows: records, sheet: null };
}

/** 정리(+선택 가림) 실행. 결과 행과 보고서를 돌려준다. */
export function processRows(rows, opt) {
  const clean = runClean({ data: rows, outputFormat: "json", options: { dedupeKeys: opt.keys, dropEmptyColumns: !opt.keepEmptyColumns } }, LIMITS);
  const { output, ...cleanReport } = clean;
  let items = JSON.parse(output.data);
  let maskReport = null;
  if (opt.mask && items.length) {
    const exclude = new Set([SOURCE_COL]);
    const m = runPiiMask({ data: items, outputFormat: "json", options: { mode: opt.maskMode, ...(opt.salt ? { salt: opt.salt } : {}) } }, LIMITS);
    const { output: mo, ...rest } = m;
    const masked = JSON.parse(mo.data);
    // 가림은 문자열만 바꾼다: 숫자·출처 열은 정리 결과 값을 유지
    items = masked.map((r, i) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, exclude.has(k) || (typeof items[i][k] === "number" && String(items[i][k]) === String(v)) ? items[i][k] : v])));
    maskReport = rest;
  }
  return { items, cleanReport, maskReport };
}

const RULE_KO = { phone: "전화", email: "이메일", date: "날짜", number: "숫자", boolean: "참/거짓", trim: "공백", null: "빈 값", unicode: "문자 정리" };
const PROBLEM_KO = {
  "invalid email format": "이메일 형식 오류(원본 유지)",
  "invalid or ambiguous date (kept as-is)": "날짜를 읽을 수 없음(원본 유지)",
  "non-numeric value in numeric column (kept as-is)": "숫자 열에 숫자가 아닌 값(원본 유지)",
  "unrecognized phone number (kept as-is)": "전화번호 형식을 알 수 없음(원본 유지)",
};
const TYPE_KO = { name: "이름", phone: "전화", email: "이메일", rrn: "주민등록번호", kr_rrn: "주민등록번호", card: "카드번호", ipv4: "IP", address: "주소", iban: "계좌(IBAN)", ssn: "SSN" };

export function reportRows({ files, cleanReport: c, maskReport: m, opt }) {
  const s = c.summary;
  const rows = [
    ["구분", "항목", "값"],
    ["입력", "파일", files.map((f) => `${f.name}${f.sheet ? ` (${f.sheet})` : ""}: ${f.rows}행`).join(", ")],
    ["입력", "합계 행 수", s.rowsIn],
    ["정리", "중복 제거", `${s.duplicatesDropped}행${opt.keys ? ` (기준 열: ${opt.keys.join(", ")})` : " (모든 열이 같은 행)"}`],
    ["정리", "빈 행 제거", `${s.emptyRowsDropped}행`],
    ["정리", "앞뒤 공백 정리", `${s.cellsTrimmed}칸`],
    ["정리", "날짜 통일(YYYY-MM-DD)", `${s.datesStandardized}칸`],
    ["정리", "숫자·금액 통일", `${s.numbersStandardized}칸`],
    ["정리", "전화번호 통일", `${s.phonesStandardized}칸`],
    ["정리", "이메일 소문자 통일", `${s.emailsLowercased}칸`],
    ["정리", "빈 값 표기 통일(N/A 등)", `${s.nullsStandardized}칸`],
    ["점검", "형식이 잘못된 이메일", `${s.invalidEmails}칸`],
    ["점검", "읽을 수 없는 날짜", `${s.invalidDates}칸`],
    ["결과", "최종 행 수", s.rowsOut],
  ];
  if (m) {
    const byType = Object.entries(m.findingsByType || {}).map(([t, n]) => `${TYPE_KO[t] || t} ${n}`).join(", ") || "없음";
    rows.push(["개인정보", "가림 방식", { mask: "일부 가림(****)", hash: "고유값 치환(해시)", redact: "전부 삭제" }[opt.maskMode]]);
    rows.push(["개인정보", "가린 값", `${m.summary.piiFound}개 (${byType})`]);
  }
  // 확인 필요 항목: 행 번호와 사유만 적고 값(개인정보일 수 있음)은 적지 않는다
  for (const i of c.issues || []) rows.push(["확인 필요", `${i.column ?? "?"} 열 ${i.row ?? "?"}행`, PROBLEM_KO[i.problem] || i.problem || "확인 필요"]);
  return rows;
}

export async function writeOutputs({ items, columns, report, samples, outDir }) {
  await mkdir(outDir, { recursive: true });
  const wb = new ExcelJS.Workbook();
  const data = wb.addWorksheet("정리결과", { views: [{ state: "frozen", ySplit: 1 }] });
  data.columns = columns.map((h) => ({ header: h, key: h, width: Math.min(40, Math.max(10, String(h).length * 2 + 4)) }));
  for (const it of items) data.addRow(Object.fromEntries(columns.map((h) => [h, it[h] ?? ""])));
  data.getRow(1).font = { bold: true };
  data.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: Math.max(1, columns.length) } };
  const rep = wb.addWorksheet("검수보고서");
  rep.columns = [{ width: 12 }, { width: 26 }, { width: 60 }];
  report.forEach((r) => rep.addRow(r));
  rep.getRow(1).font = { bold: true };
  if (samples.length) {
    const sm = wb.addWorksheet("변경예시");
    sm.columns = [{ header: "행", width: 6 }, { header: "열", width: 16 }, { header: "규칙", width: 10 }, { header: "변경 전", width: 30 }, { header: "변경 후", width: 30 }];
    for (const x of samples) sm.addRow([x.row, x.column, RULE_KO[x.rule] || x.rule, String(x.before ?? ""), String(x.after ?? "")]);
    sm.getRow(1).font = { bold: true };
  }
  const xlsx = join(outDir, "정리결과.xlsx");
  await wb.xlsx.writeFile(xlsx);
  const md = ["# 검수 보고서", "", "| 구분 | 항목 | 값 |", "|---|---|---|", ...report.slice(1).map((r) => `| ${r.map((v) => String(v).replace(/\|/g, "/")).join(" | ")} |`), ""].join("\n");
  const mdPath = join(outDir, "검수보고서.md");
  await writeFile(mdPath, md, "utf8");
  return { xlsx, mdPath };
}

export async function runDesk(argv) {
  const opt = parseArgs(argv);
  if (opt.help || !opt.files.length) {
    return { help: true };
  }
  const all = [];
  const files = [];
  let blank = 0;
  for (const f of opt.files) {
    const { rows, sheet } = await readInput(f, opt.sheet);
    const name = basename(f);
    files.push({ name, sheet, rows: rows.length });
    for (const r of rows) {
      // 완전히 빈 행은 여기서 뺀다('원본파일' 열이 붙으면 빈 행으로 인식되지 않으므로)
      if (Object.values(r).every((v) => v === null || v === undefined || String(v).trim() === "")) { blank++; continue; }
      all.push(opt.sourceColumn ? { ...r, [SOURCE_COL]: name } : r);
    }
  }
  if (!all.length) throw new ServiceError("EMPTY", "읽은 데이터가 없습니다. 첫 행에 머리글이 있는지 확인해 주세요.");
  // 원본파일 열은 중복 판단에서 뺀다(같은 고객이 다른 파일에 있어도 중복으로 본다)
  const keys = opt.keys || (opt.sourceColumn ? [...new Set(all.flatMap((r) => Object.keys(r)))].filter((k) => k !== SOURCE_COL) : null);
  const { items, cleanReport, maskReport } = processRows(all, { ...opt, keys });
  cleanReport.summary = { ...cleanReport.summary, rowsIn: cleanReport.summary.rowsIn + blank, emptyRowsDropped: cleanReport.summary.emptyRowsDropped + blank };
  const columns = cleanReport.columns || Object.keys(items[0] || {});
  const report = reportRows({ files, cleanReport, maskReport, opt });
  // 가림을 쓴 경우 변경예시에는 원문이 들어가지 않도록 가림 예시만 남긴다
  const samples = maskReport ? (maskReport.maskedSamples || []).map((x) => ({ row: x.row, column: x.column, rule: TYPE_KO[x.type] || x.type, before: "(원문 미기재)", after: x.masked })) : cleanReport.changeSamples || [];
  const out = await writeOutputs({ items, columns, report, samples, outDir: resolve(opt.out) });
  const masked = maskReport?.summary?.piiFound ?? null;
  let order = null;
  if (opt.order) {
    const warnings = packageWarnings(opt.order, { files: files.length, rowsIn: cleanReport.summary.rowsIn, keys: opt.keys, mask: opt.mask });
    const notePath = join(resolve(opt.out), "납품안내.txt");
    await writeFile(notePath, deliveryNote(opt.order, { summary: cleanReport.summary, masked, files, keys: opt.keys, warnings }), "utf8");
    order = { package: opt.order, warnings, notePath };
  }
  return { ...out, summary: cleanReport.summary, masked, files, order };
}

const HELP = `주문 처리 도구 (로컬 전용, 데이터는 이 PC 밖으로 나가지 않음)

사용법: node src/bin/desk.js <파일...> [옵션]
  파일          .xlsx / .csv / .tsv / .json / .jsonl (여러 개면 하나로 합침)
  --keys 열,열  이 열들이 같으면 중복으로 봄 (예: --keys 전화,이메일)
  --out 폴더    결과 폴더 (기본: 정리결과)
  --mask        이름·전화·이메일·주민번호·카드·주소 등 개인정보 가림
  --mask-mode   mask(일부 가림, 기본) | hash(고유값 치환) | redact(삭제)
  --salt 값     hash 방식에서 쓰는 비밀값
  --sheet 이름  읽을 엑셀 시트 (기본: 첫 시트)
  --drop-empty-columns  값이 하나도 없는 열 삭제
  --no-source-column    여러 파일을 합칠 때 '원본파일' 열을 넣지 않음
  --order 패키지 크몽 패키지(기본|표준|정기): 한도 점검 + 납품안내.txt 작성`;

if (import.meta.url === `file://${process.argv[1]}`) {
  runDesk(process.argv.slice(2)).then((r) => {
    if (r.help) { console.log(HELP); return; }
    const s = r.summary;
    console.log(`완료: ${s.rowsIn}행 → ${s.rowsOut}행 (중복 ${s.duplicatesDropped}, 빈 행 ${s.emptyRowsDropped} 제거)${r.masked !== null ? `, 개인정보 ${r.masked}개 가림` : ""}`);
    console.log(`결과: ${r.xlsx}`);
    console.log(`보고서: ${r.mdPath}`);
    if (r.order) { console.log(`납품 안내문: ${r.order.notePath}`); for (const w of r.order.warnings) console.log(`주의: ${w}`); }
  }).catch((e) => { console.error(`오류: ${e.message}`); process.exit(1); });
}
