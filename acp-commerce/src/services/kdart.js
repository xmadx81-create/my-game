// K-공시 데스크 (Korea Filings Desk): 금융감독원 전자공시(OpenDART)를 영어 구조화 데이터로 제공
// - 결정론적 변환만 사용(LLM·자유 문장 번역 없음): 공식 영문 회사명, XBRL 영문 계정 ID, 공시 유형 코드표
// - 모든 항목에 DART 접수번호·원문 링크. 투자 권유 아님.
// - API 키: 환경변수 OPENDART_API_KEY (서버 /etc/acp-commerce.env, 저장소·채팅에 두지 않음)
import { inflateRawSync } from "node:zlib";
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { ServiceError } from "./common.js";

export const DART_API = "https://opendart.fss.or.kr/api";
export const DART_SERVICES = ["korea-company", "korea-events", "korea-ownership", "korea-financials"];
const VIEW = (rcp) => `https://dart.fss.or.kr/dsaf001/main.do?rcpNo=${rcp}`;
const DISCLAIMER = "Data from Korea's DART (Financial Supervisory Service) public disclosures, restructured into English fields. Not investment advice. Check the original filing linked in each item.";

const MARKET = { Y: "KOSPI", K: "KOSDAQ", N: "KONEX", E: "Other (unlisted/external audit)" };
const STATUS = {
  "013": ["NO_DATA", "DART has no data for this request."],
  "010": ["DART_KEY", "Provider DART key is not registered."], "011": ["DART_KEY", "Provider DART key is not usable."],
  "012": ["DART_KEY", "Provider DART key is not allowed from this IP."], "020": ["DART_LIMIT", "DART daily request limit reached; try again later."],
  "100": ["BAD_INPUT", "DART rejected a field value."], "800": ["DART_MAINTENANCE", "DART is under maintenance."],
};
const PERIOD = { annual: "11011", h1: "11012", q1: "11013", q3: "11014" };

// 공시 제목 → 영어 (긴 키워드 우선). [기재정정] 등 접두어는 별도 처리
const REPORT_EN = [
  ["주식등의대량보유상황보고서", "Large shareholding report (5% rule)"],
  ["임원ㆍ주요주주특정증권등소유상황보고서", "Insider ownership report (officer/major shareholder)"],
  ["최대주주등소유주식변동신고서", "Change in largest shareholder holdings"],
  ["최대주주변경", "Change of largest shareholder"],
  ["유상증자결정", "Rights offering / paid-in capital increase decision"],
  ["무상증자결정", "Bonus issue decision"],
  ["유무상증자결정", "Combined rights and bonus issue decision"],
  ["감자결정", "Capital reduction decision"],
  ["자기주식취득신탁계약체결결정", "Treasury stock trust contract decision"],
  ["자기주식취득결정", "Treasury stock acquisition decision"],
  ["자기주식처분결정", "Treasury stock disposal decision"],
  ["자기주식소각결정", "Treasury stock cancellation decision"],
  ["주식소각결정", "Share cancellation decision"],
  ["전환사채권발행결정", "Convertible bond issuance decision"],
  ["신주인수권부사채권발행결정", "Bond with warrants issuance decision"],
  ["교환사채권발행결정", "Exchangeable bond issuance decision"],
  ["회사합병결정", "Merger decision"],
  ["회사분할합병결정", "Split-merger decision"],
  ["회사분할결정", "Spin-off decision"],
  ["영업양수결정", "Business acquisition decision"],
  ["영업양도결정", "Business transfer decision"],
  ["타법인주식및출자증권양수결정", "Acquisition of shares in another company"],
  ["타법인주식및출자증권양도결정", "Disposal of shares in another company"],
  ["유형자산양수결정", "Tangible asset acquisition decision"],
  ["유형자산양도결정", "Tangible asset disposal decision"],
  ["단일판매ㆍ공급계약체결", "Single sales/supply contract"],
  ["단일판매ㆍ공급계약해지", "Termination of sales/supply contract"],
  ["현금ㆍ현물배당결정", "Cash/in-kind dividend decision"],
  ["주식배당결정", "Stock dividend decision"],
  ["소송등의제기ㆍ신청", "Lawsuit filed"],
  ["소송등의판결ㆍ결정", "Lawsuit ruling"],
  ["부도발생", "Default (dishonored bill)"],
  ["영업정지", "Business suspension"],
  ["회생절차개시신청", "Filing for rehabilitation (court receivership)"],
  ["해산사유발생", "Cause for dissolution"],
  ["채무인수결정", "Debt assumption decision"],
  ["타인에대한채무보증결정", "Debt guarantee for others"],
  ["사업보고서", "Annual report"],
  ["반기보고서", "Half-year report"],
  ["분기보고서", "Quarterly report"],
  ["감사보고서", "Audit report"],
  ["연결재무제표기준영업(잠정)실적(공정공시)", "Preliminary consolidated earnings (fair disclosure)"],
  ["영업(잠정)실적(공정공시)", "Preliminary earnings (fair disclosure)"],
  ["매출액또는손익구조30%(대규모법인은15%)이상변경", "Revenue or profit change of 30% (15% for large firms) or more"],
  ["기업설명회(IR)개최", "Investor relations (IR) event"],
  ["조회공시요구", "Exchange inquiry request"],
  ["풍문또는보도에대한해명", "Clarification of rumor or news report"],
  ["증권신고서(지분증권)", "Registration statement (equity)"],
  ["증권신고서(채무증권)", "Registration statement (debt)"],
  ["투자설명서", "Prospectus"],
  ["증권발행실적보고서", "Securities issuance results report"],
  ["주주총회소집결의", "Shareholders' meeting resolution"],
  ["주주총회소집공고", "Notice of shareholders' meeting"],
  ["정기주주총회결과", "Annual shareholders' meeting results"],
  ["대표이사변경", "Change of CEO"],
  ["상장폐지", "Delisting"],
  ["투자주의환기종목지정", "Designated as investment caution issue"],
  ["관리종목지정", "Designated as administrative issue"],
  ["매매거래정지", "Trading suspension"],
  ["기업가치제고계획", "Corporate value-up plan"],
].sort((a, b) => b[0].length - a[0].length);
const PREFIX_EN = { "기재정정": "Amended", "첨부정정": "Attachment amended", "첨부추가": "Attachment added", "변경등록": "Registration changed", "연장결정": "Extension", "발행조건확정": "Terms finalized", "정정명령부과": "Correction ordered", "정정제출요구": "Correction requested" };

export function reportNameEn(nm = "") {
  let s = String(nm).replace(/\s+/g, "");
  const pre = [];
  s = s.replace(/^\[([^\]]+)\]/g, (m, p) => (pre.push(PREFIX_EN[p] || p), ""));
  while (/^\[([^\]]+)\]/.test(s)) s = s.replace(/^\[([^\]]+)\]/, (m, p) => (pre.push(PREFIX_EN[p] || p), ""));
  const base = s.replace(/^주요사항보고서\(/, "").replace(/\)$/, "");
  const hit = REPORT_EN.find(([k]) => base.includes(k));
  const period = (s.match(/\((\d{4})\.(\d{2})\)/) || []).slice(1);
  const en = hit ? hit[1] + (period.length ? ` (${period[0]}-${period[1]})` : "") : null;
  return { en: en ? (pre.length ? `[${pre.join(", ")}] ` : "") + en : null, translated: !!en };
}

// XBRL 계정 ID → 영어 라벨 (자주 쓰는 계정은 표준 표기, 나머지는 ID를 단어로 분리)
const ACCOUNT_EN = {
  "ifrs-full_Revenue": "Revenue", "ifrs-full_CostOfSales": "Cost of sales", "ifrs-full_GrossProfit": "Gross profit",
  "dart_OperatingIncomeLoss": "Operating income (loss)", "ifrs-full_ProfitLoss": "Net income (loss)",
  "ifrs-full_ProfitLossAttributableToOwnersOfParent": "Net income attributable to owners of parent",
  "ifrs-full_ProfitLossBeforeTax": "Income (loss) before tax", "ifrs-full_IncomeTaxExpenseContinuingOperations": "Income tax expense",
  "ifrs-full_Assets": "Total assets", "ifrs-full_Liabilities": "Total liabilities", "ifrs-full_Equity": "Total equity",
  "ifrs-full_CurrentAssets": "Current assets", "ifrs-full_NoncurrentAssets": "Non-current assets",
  "ifrs-full_CurrentLiabilities": "Current liabilities", "ifrs-full_NoncurrentLiabilities": "Non-current liabilities",
  "ifrs-full_CashAndCashEquivalents": "Cash and cash equivalents", "ifrs-full_Inventories": "Inventories",
  "ifrs-full_IssuedCapital": "Issued capital", "ifrs-full_RetainedEarnings": "Retained earnings",
  "ifrs-full_CashFlowsFromUsedInOperatingActivities": "Net cash from operating activities",
  "ifrs-full_CashFlowsFromUsedInInvestingActivities": "Net cash from investing activities",
  "ifrs-full_CashFlowsFromUsedInFinancingActivities": "Net cash from financing activities",
  "ifrs-full_BasicEarningsLossPerShare": "Basic EPS", "ifrs-full_DilutedEarningsLossPerShare": "Diluted EPS",
  "ifrs-full_ComprehensiveIncome": "Total comprehensive income",
};
export function accountEn(id = "", nameKo = "") {
  if (ACCOUNT_EN[id]) return { en: ACCOUNT_EN[id], translated: true };
  const m = String(id).match(/^(?:ifrs-full|ifrs|dart|entity\d*)_(.+)$/);
  if (!m || /표준계정코드/.test(id)) return { en: null, translated: false, ko: nameKo };
  const words = m[1].replace(/([a-z0-9])([A-Z])/g, "$1 $2").replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2").toLowerCase();
  return { en: words.charAt(0).toUpperCase() + words.slice(1).replace(/\bloss\b$/, "(loss)").replace(/ from used in /, " from (used in) "), translated: true };
}
const SJ = { BS: "balance_sheet", IS: "income_statement", CIS: "comprehensive_income", CF: "cash_flow", SCE: "equity_changes" };

const num = (v) => {
  if (v === undefined || v === null) return null;
  const s = String(v).replace(/,/g, "").trim();
  if (!s || s === "-") return null;
  const neg = /^\(.*\)$/.test(s);
  const n = Number(s.replace(/[()]/g, ""));
  return Number.isFinite(n) ? (neg ? -n : n) : null;
};
const ymd = (s) => (/^\d{8}$/.test(s || "") ? `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}` : s || null);
const compact = (d) => d.toISOString().slice(0, 10).replace(/-/g, "");

// ---- 입력 검증 ----
function parseInput(kind, req) {
  if (!req || typeof req !== "object") throw new ServiceError("BAD_INPUT", "Send a JSON object, e.g. {\"company\": \"005930\"}.");
  const company = String(req.company ?? req.stock_code ?? req.corp_code ?? req.name ?? "").trim();
  if (!company) throw new ServiceError("MISSING_COMPANY", "Provide 'company': a 6-digit KRX stock code (e.g. 005930), an 8-digit DART corp_code, or the Korean/English company name.");
  if (company.length > 80) throw new ServiceError("BAD_INPUT", "company is too long.");
  const out = { company };
  if (kind === "korea-events" || kind === "korea-ownership") {
    const days = req.days === undefined ? (kind === "korea-events" ? 30 : 90) : Number(req.days);
    if (!Number.isInteger(days) || days < 1 || days > 365) throw new ServiceError("BAD_DAYS", "days must be an integer 1-365.");
    out.days = days;
  }
  if (kind === "korea-financials") {
    const year = req.year === undefined ? null : Number(req.year);
    if (year !== null && (!Number.isInteger(year) || year < 2015 || year > 2100)) throw new ServiceError("BAD_YEAR", "year must be 2015 or later (DART XBRL data starts in 2015).");
    const period = req.period === undefined ? "annual" : String(req.period).toLowerCase();
    if (!PERIOD[period]) throw new ServiceError("BAD_PERIOD", "period must be annual, h1, q1 or q3.");
    const basis = req.basis === undefined ? "consolidated" : String(req.basis).toLowerCase();
    if (!["consolidated", "separate"].includes(basis)) throw new ServiceError("BAD_BASIS", "basis must be consolidated or separate.");
    Object.assign(out, { year, period, basis, full: req.full === true });
  }
  return out;
}
export const prevalidateKdart = (kind) => (req) => parseInput(kind, req);

// ---- DART 호출 ----
function client(limits) {
  const key = limits.dartKey ?? process.env.OPENDART_API_KEY;
  if (!key) throw new ServiceError("DART_NOT_CONFIGURED", "Korea Filings Desk is not configured on this provider yet.");
  const fetcher = limits.fetch || globalThis.fetch;
  const url = (path, params) => `${DART_API}/${path}?${new URLSearchParams({ crtfc_key: key, ...params })}`;
  return {
    async json(path, params, { allowEmpty = false } = {}) {
      let res;
      try { res = await fetcher(url(path, params), { signal: AbortSignal.timeout(20000) }); } catch (e) { throw new ServiceError("DART_UNREACHABLE", `DART did not respond (${e.name}).`); }
      if (!res.ok) throw new ServiceError("DART_UNREACHABLE", `DART returned HTTP ${res.status}.`);
      const d = await res.json();
      if (d.status === "000") return d;
      if (d.status === "013" && allowEmpty) return { ...d, list: [] };
      const [code, msg] = STATUS[d.status] || ["DART_ERROR", `DART error ${d.status}`];
      throw new ServiceError(code, msg);
    },
    async bytes(path) {
      const res = await fetcher(url(path, {}), { signal: AbortSignal.timeout(60000) });
      if (!res.ok) throw new ServiceError("DART_UNREACHABLE", `DART returned HTTP ${res.status}.`);
      return Buffer.from(await res.arrayBuffer());
    },
  };
}

// ---- 회사 코드표 (corpCode.xml: zip) ----
export function unzipFirst(buf) {
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i--) if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  if (eocd < 0) throw new ServiceError("DART_ERROR", "DART corp code file is not a zip (check the provider key).");
  const cd = buf.readUInt32LE(eocd + 16);
  if (buf.readUInt32LE(cd) !== 0x02014b50) throw new ServiceError("DART_ERROR", "Corrupt zip directory.");
  const method = buf.readUInt16LE(cd + 10), csize = buf.readUInt32LE(cd + 20), lho = buf.readUInt32LE(cd + 42);
  const start = lho + 30 + buf.readUInt16LE(lho + 26) + buf.readUInt16LE(lho + 28);
  const data = buf.subarray(start, start + csize);
  return method === 8 ? inflateRawSync(data) : data;
}
export function parseCorpCodes(xml) {
  const out = [];
  const tag = (s, t) => (s.match(new RegExp(`<${t}>([^<]*)</${t}>`)) || [])[1]?.trim() ?? "";
  for (const m of xml.matchAll(/<list>([\s\S]*?)<\/list>/g)) out.push({ corp_code: tag(m[1], "corp_code"), corp_name: tag(m[1], "corp_name"), corp_eng_name: tag(m[1], "corp_eng_name"), stock_code: tag(m[1], "stock_code") });
  return out;
}
const memo = { at: 0, list: null };
async function corpCodes(dart, limits) {
  const now = Date.now();
  if (memo.list && now - memo.at < 86400e3) return memo.list;
  const dir = limits.cacheDir ?? (process.env.ACP_DATA_DIR ? join(process.env.ACP_DATA_DIR, "cache") : null);
  const file = dir ? join(dir, "dart-corpcodes.json") : null;
  if (file && existsSync(file)) {
    const c = JSON.parse(readFileSync(file, "utf8"));
    if (now - c.at < 7 * 86400e3) return Object.assign(memo, { at: now, list: c.list }).list;
  }
  const list = parseCorpCodes(unzipFirst(await dart.bytes("corpCode.xml")).toString("utf8"));
  if (!list.length) throw new ServiceError("DART_ERROR", "Empty corp code list from DART.");
  if (file) { mkdirSync(dir, { recursive: true }); writeFileSync(file, JSON.stringify({ at: now, list })); }
  return Object.assign(memo, { at: now, list }).list;
}
export function _resetCorpMemo() { memo.at = 0; memo.list = null; }

export function matchCompany(list, q) {
  if (/^\d{8}$/.test(q)) { const c = list.find((x) => x.corp_code === q); if (c) return c; }
  if (/^\d{6}$/.test(q)) { const c = list.find((x) => x.stock_code === q); if (c) return c; throw new ServiceError("COMPANY_NOT_FOUND", `No listed company with stock code ${q}.`); }
  const norm = (s) => s.toLowerCase().replace(/[\s.,()㈜]|주식회사|co\.?,?\s*ltd\.?|corporation|corp\.?|inc\.?/g, "");
  const n = norm(q);
  const listed = list.filter((x) => x.stock_code);
  const exact = listed.filter((x) => norm(x.corp_name) === n || (x.corp_eng_name && norm(x.corp_eng_name) === n));
  if (exact.length === 1) return exact[0];
  const pool = exact.length ? exact : listed.filter((x) => norm(x.corp_name).includes(n) || (x.corp_eng_name && norm(x.corp_eng_name).includes(n)));
  if (pool.length === 1) return pool[0];
  if (!pool.length) throw new ServiceError("COMPANY_NOT_FOUND", `No listed company matches "${q}". Use the 6-digit stock code.`);
  throw new ServiceError("AMBIGUOUS_COMPANY", `"${q}" matches ${pool.length} companies: ${pool.slice(0, 8).map((x) => `${x.corp_name}${x.corp_eng_name ? ` / ${x.corp_eng_name}` : ""} (${x.stock_code})`).join("; ")}. Send the stock code.`);
}

async function resolve(dart, limits, q) {
  if (/^\d{8}$/.test(q) && !limits.forceCorpList) return { corp_code: q };
  return matchCompany(await corpCodes(dart, limits), q);
}

const filingItem = (x) => {
  const t = reportNameEn(x.report_nm);
  return { date: ymd(x.rcept_dt), type: t.en, titleKo: x.report_nm.trim(), translated: t.translated, filer: x.flr_nm, receiptNo: x.rcept_no, url: VIEW(x.rcept_no), ...(x.rm ? { remark: x.rm } : {}) };
};

// ---- 상품별 처리 ----
async function company(dart, inp, limits, now) {
  const c = await resolve(dart, limits, inp.company);
  const d = await dart.json("company.json", { corp_code: c.corp_code });
  const recent = await dart.json("list.json", { corp_code: c.corp_code, bgn_de: compact(new Date(+now - 90 * 86400e3)), end_de: compact(now), page_count: "5" }, { allowEmpty: true });
  return {
    company: {
      corpCode: d.corp_code, nameEn: d.corp_name_eng || null, nameKo: d.corp_name, stockName: d.stock_name, stockCode: d.stock_code || null,
      market: MARKET[d.corp_cls] || d.corp_cls, ceo: d.ceo_nm, industryCodeKsic: d.induty_code, established: ymd(d.est_dt), fiscalYearEndMonth: d.acc_mt ? Number(d.acc_mt) : null,
      website: d.hm_url || null, irUrl: d.ir_url || null, phone: d.phn_no || null, addressKo: d.adres || null, businessRegNo: d.bizr_no || null,
    },
    recentFilings: (recent.list || []).slice(0, 5).map(filingItem),
  };
}
async function events(dart, inp, limits, now) {
  const c = await resolve(dart, limits, inp.company);
  const params = { corp_code: c.corp_code, bgn_de: compact(new Date(+now - inp.days * 86400e3)), end_de: compact(now), page_count: "100" };
  const [b, i] = await Promise.all([dart.json("list.json", { ...params, pblntf_ty: "B" }, { allowEmpty: true }), dart.json("list.json", { ...params, pblntf_ty: "I" }, { allowEmpty: true })]);
  const items = [...(b.list || []).map((x) => ({ ...filingItem(x), category: "material_event" })), ...(i.list || []).map((x) => ({ ...filingItem(x), category: "exchange_disclosure" }))]
    .sort((x, y) => (y.date || "").localeCompare(x.date || "") || y.receiptNo.localeCompare(x.receiptNo));
  return { company: { corpCode: c.corp_code, nameKo: c.corp_name ?? (b.list?.[0] || i.list?.[0])?.corp_name ?? null, nameEn: c.corp_eng_name || null, stockCode: c.stock_code || null }, days: inp.days, events: items };
}
async function ownership(dart, inp, limits, now) {
  const c = await resolve(dart, limits, inp.company);
  const since = compact(new Date(+now - inp.days * 86400e3));
  const [maj, ele] = await Promise.all([dart.json("majorstock.json", { corp_code: c.corp_code }, { allowEmpty: true }), dart.json("elestock.json", { corp_code: c.corp_code }, { allowEmpty: true })]);
  const recent = (x) => (x.rcept_dt || "").replace(/-/g, "") >= since;
  const large = (maj.list || []).filter(recent).map((x) => ({ date: ymd(x.rcept_dt.replace(/-/g, "")), holder: x.repror, reportType: x.report_tp, shares: num(x.stkqy), sharesChange: num(x.stkqy_irds), pct: num(x.stkrt), pctChange: num(x.stkrt_irds), reasonKo: x.report_resn || null, receiptNo: x.rcept_no, url: VIEW(x.rcept_no) }));
  const insiders = (ele.list || []).filter(recent).map((x) => ({ date: ymd(x.rcept_dt.replace(/-/g, "")), person: x.repror, registeredOfficer: x.isu_exctv_rgist_at || null, positionKo: x.isu_exctv_ofcps || null, majorShareholder: x.isu_main_shrholdr || null, shares: num(x.sp_stock_lmp_cnt), sharesChange: num(x.sp_stock_lmp_irds_cnt), pct: num(x.sp_stock_lmp_rate), pctChange: num(x.sp_stock_lmp_irds_rate), receiptNo: x.rcept_no, url: VIEW(x.rcept_no) }));
  const sort = (a) => a.sort((x, y) => (y.date || "").localeCompare(x.date || ""));
  return { company: { corpCode: c.corp_code, nameKo: c.corp_name ?? maj.list?.[0]?.corp_name ?? ele.list?.[0]?.corp_name ?? null, nameEn: c.corp_eng_name || null, stockCode: c.stock_code || null }, days: inp.days, largeShareholdings: sort(large), insiderOwnership: sort(insiders) };
}
const KEY_METRICS = {
  revenue: ["ifrs-full_Revenue"], operatingIncome: ["dart_OperatingIncomeLoss"], netIncome: ["ifrs-full_ProfitLoss"],
  totalAssets: ["ifrs-full_Assets"], totalLiabilities: ["ifrs-full_Liabilities"], totalEquity: ["ifrs-full_Equity"],
  operatingCashFlow: ["ifrs-full_CashFlowsFromUsedInOperatingActivities"],
};
async function financials(dart, inp, limits, now) {
  const c = await resolve(dart, limits, inp.company);
  const year = inp.year ?? now.getUTCFullYear() - 1;
  const base = { corp_code: c.corp_code, bsns_year: String(year), reprt_code: PERIOD[inp.period] };
  let basis = inp.basis, d = await dart.json("fnlttSinglAcntAll.json", { ...base, fs_div: basis === "separate" ? "OFS" : "CFS" }, { allowEmpty: true });
  if (!d.list.length && basis === "consolidated") { basis = "separate"; d = await dart.json("fnlttSinglAcntAll.json", { ...base, fs_div: "OFS" }, { allowEmpty: true }); }
  if (!d.list.length) throw new ServiceError("NO_DATA", `No ${inp.period} XBRL statements for ${year} (DART covers listed companies from 2015; reports appear after filing).`);
  const statements = {};
  let untranslated = 0;
  for (const x of d.list) {
    const sec = SJ[x.sj_div] || x.sj_div;
    const a = accountEn(x.account_id, x.account_nm);
    if (!a.translated) untranslated++;
    (statements[sec] ??= []).push({ account: a.en ?? x.account_nm, accountKo: x.account_nm, accountId: x.account_id, current: num(x.thstrm_amount), prior: num(x.frmtrm_amount), ...(x.bfefrmtrm_amount !== undefined ? { twoYearsAgo: num(x.bfefrmtrm_amount) } : {}), ...(a.translated ? {} : { translated: false }) });
  }
  const pick = (ids) => { for (const s of ["income_statement", "comprehensive_income", "balance_sheet", "cash_flow"]) { const r = (statements[s] || []).find((x) => ids.includes(x.accountId)); if (r) return { current: r.current, prior: r.prior }; } return null; };
  const keyMetrics = Object.fromEntries(Object.entries(KEY_METRICS).map(([k, ids]) => [k, pick(ids)]));
  const lines = d.list.length;
  if (!inp.full) for (const s of Object.keys(statements)) if (s === "equity_changes") delete statements[s];
  return {
    company: { corpCode: c.corp_code, nameKo: c.corp_name ?? null, nameEn: c.corp_eng_name || null, stockCode: c.stock_code || null },
    fiscalYear: year, period: inp.period, basis, currency: d.list[0]?.currency || "KRW", receiptNo: d.list[0]?.rcept_no ?? null, url: d.list[0]?.rcept_no ? VIEW(d.list[0].rcept_no) : null,
    keyMetrics, statements, lineItems: lines, untranslatedLines: untranslated,
  };
}
const RUN = { "korea-company": company, "korea-events": events, "korea-ownership": ownership, "korea-financials": financials };

export async function runKdart(kind, req, limits = {}) {
  const inp = parseInput(kind, req);
  const dart = client(limits);
  const now = limits.now ? new Date(limits.now) : new Date();
  const data = await RUN[kind](dart, inp, limits, now);
  const items = (data.recentFilings || data.events || []).length + (data.largeShareholdings || []).length + (data.insiderOwnership || []).length + (data.lineItems || 0);
  const notes = [DISCLAIMER];
  if (kind === "korea-financials" && data.untranslatedLines) notes.push(`${data.untranslatedLines} company-specific line items have no standard English label; Korean name kept (accountKo).`);
  if (kind === "korea-financials" && data.basis !== inp.basis) notes.push("Consolidated statements not filed for this period; separate statements returned.");
  if ((data.events || data.recentFilings || []).some((x) => !x.translated)) notes.push("Some filing titles have no mapped English type; Korean title kept (titleKo).");
  return { notes, summary: { service: kind, company: data.company.nameEn || data.company.nameKo || data.company.corpCode, corpCode: data.company.corpCode, items, source: "OpenDART", retrievedAt: now.toISOString() }, ...data };
}

/** 서버 준비 확인: 키가 있고 실제 호출이 되는지 (출시 전 1회, 결과 캐시) */
let ready = null;
export async function kdartReady(limits = {}) {
  if (ready !== null) return ready;
  try { await client(limits).json("company.json", { corp_code: "00126380" }); ready = true; } catch { ready = false; }
  return ready;
}
