// 상품: Receipt & Invoice QA (영수증·청구서 추출 결과 품질 검사)
// OCR·LLM이 뽑아낸 영수증/청구서 JSON을 장부 기록·지급 전에 결정적으로 검사 → 문서별 PASS / REVIEW / FAIL + 근거
// 검사: 품목 계산(수량×단가=금액), 품목 합계=소계, 소계-할인+세금+배송·수수료·팁=합계, 세율, 날짜(형식·미래·기간·만기),
//       통화(코드·기호·소수 자릿수), 필수 항목, 중복(같은 공급자+번호 / 같은 공급자+날짜+금액, 이전 이력 포함),
//       사업자번호 검증(KR 사업자등록번호·AU ABN·JP 적격청구서 T번호 체크섬, EU VAT·IN GSTIN·US EIN 형식),
//       원문 대조(sourceText를 주면 합계·소계·세금·번호·날짜·품목 금액이 원문에 실제로 있는지 = 추출 환각 탐지)
// 외부 호출·LLM 없음. 같은 입력 → 같은 결과(기준일 asOf 고정 시)
import { ServiceError, sha256 } from "./common.js";

const MAX_DOCS = 200;
const ZERO_DEC = new Set(["JPY", "KRW", "VND", "CLP", "ISK", "PYG", "UGX", "XAF", "XOF", "RWF", "KMF", "GNF", "VUV"]);
const ISO = new Set("USD EUR GBP JPY KRW CNY HKD TWD SGD AUD NZD CAD CHF SEK NOK DKK PLN CZK HUF RON BGN TRY ILS AED SAR QAR KWD BHD OMR INR IDR MYR THB PHP VND MXN BRL ARS CLP COP PEN ZAR EGP NGN KES MAD ISK RUB UAH PKR BDT LKR PYG UGX XAF XOF RWF KMF GNF VUV USDC USDT".split(" "));
const SYMBOL = [["₩", "KRW"], ["원", "KRW"], ["€", "EUR"], ["£", "GBP"], ["₹", "INR"], ["円", "JPY"], ["₺", "TRY"], ["₪", "ILS"], ["₫", "VND"], ["฿", "THB"], ["₱", "PHP"], ["R$", "BRL"], ["zł", "PLN"], ["A$", "AUD"], ["C$", "CAD"], ["S$", "SGD"], ["HK$", "HKD"], ["NZ$", "NZD"], ["US$", "USD"], ["$", "$"], ["¥", "¥"]];

const DOC_ALIASES = {
  vendor: ["vendor", "vendorname", "seller", "sellername", "merchant", "merchantname", "supplier", "suppliername", "store", "storename", "company", "issuer", "payee", "상호", "가맹점", "가맹점명", "공급자", "판매자"],
  vendorTaxId: ["vendortaxid", "sellertaxid", "suppliertaxid", "taxid", "vatid", "vatnumber", "vatno", "vatreg", "gstin", "abn", "ein", "tin", "businessnumber", "brn", "registrationnumber", "invoiceregistrationnumber", "사업자등록번호", "사업자번호"],
  country: ["country", "countrycode", "vendorcountry", "국가"],
  buyer: ["buyer", "customer", "billto", "client", "공급받는자"],
  invoiceNumber: ["invoicenumber", "invoiceno", "invoiceid", "receiptnumber", "receiptno", "receiptid", "documentnumber", "docnumber", "billnumber", "number", "no", "영수증번호", "승인번호", "문서번호"],
  date: ["date", "invoicedate", "issuedate", "issuedat", "transactiondate", "receiptdate", "purchasedate", "datetime", "거래일", "거래일시", "발행일", "작성일자"],
  dueDate: ["duedate", "paymentdue", "paymentduedate", "지급기한"],
  currency: ["currency", "currencycode", "ccy", "통화"],
  subtotal: ["subtotal", "net", "netamount", "nettotal", "amountbeforetax", "totalbeforetax", "totalexcltax", "totalexvat", "totalexcludingtax", "공급가액"],
  tax: ["tax", "taxamount", "totaltax", "vat", "vatamount", "gst", "gstamount", "salestax", "세액", "부가세", "부가가치세"],
  discount: ["discount", "discountamount", "totaldiscount", "할인", "할인금액"],
  shipping: ["shipping", "shippingamount", "shippingcost", "delivery", "deliveryfee", "freight", "배송비"],
  fees: ["fees", "fee", "servicecharge", "servicefee", "surcharge", "봉사료"],
  tip: ["tip", "gratuity", "팁"],
  total: ["total", "totalamount", "grandtotal", "amountdue", "totaldue", "totalincltax", "totalinclvat", "totalincludingtax", "balancedue", "합계", "합계금액", "총액", "결제금액", "amount"],
  paid: ["amountpaid", "paid", "paidamount", "받은금액"],
  lineItems: ["lineitems", "items", "lines", "products", "품목", "품목내역"],
  type: ["type", "documenttype", "doctype", "kind"],
  taxInclusive: ["taxinclusive", "pricesincludetax", "vatincluded", "taxincluded", "부가세포함"],
  sourceText: ["sourcetext", "ocrtext", "rawtext", "text", "원문"],
  id: ["id", "documentid", "fileid", "ref"],
};
const LINE_ALIASES = {
  description: ["description", "name", "item", "itemname", "product", "productname", "title", "품명", "상품명"],
  quantity: ["quantity", "qty", "count", "units", "수량"],
  unitPrice: ["unitprice", "price", "rate", "unitcost", "단가"],
  amount: ["amount", "total", "linetotal", "lineamount", "subtotal", "금액"],
  taxRate: ["taxrate", "vatrate", "세율"],
  tax: ["tax", "taxamount", "vat", "vatamount", "세액"],
};
const norm = (k) => String(k).toLowerCase().replace(/[^a-z0-9가-힣]/g, "");
function pick(obj, aliases) {
  const keys = Object.keys(obj);
  const out = {}, used = {};
  for (const [field, list] of Object.entries(aliases)) {
    for (const a of list) {
      const k = keys.find((x) => norm(x) === a);
      if (k !== undefined && obj[k] !== undefined && obj[k] !== null && obj[k] !== "") { out[field] = obj[k]; used[field] = k; break; }
    }
  }
  return { out, used };
}

/** 금액 문자열 해석: "$1,234.56" "1.234,56 €" "₩12,000" "(12.00)" → {value, decimals, symbol} */
export function parseMoney(v, ccyHint) {
  if (typeof v === "number") return Number.isFinite(v) ? { value: v, decimals: decimalsOf(String(v)), symbol: null } : null;
  if (typeof v !== "string") return null;
  let s = v.trim();
  if (!s) return null;
  let symbol = null;
  for (const [sym, code] of SYMBOL) if (s.includes(sym)) { symbol = code; break; }
  const isoInText = s.match(/\b([A-Z]{3,4})\b/);
  if (isoInText && ISO.has(isoInText[1])) symbol = isoInText[1];
  const neg = /^\s*[-−]/.test(s) || /^\(.*\)$/.test(s) || /-\s*$/.test(s);
  s = s.replace(/[^0-9.,]/g, "");
  if (!/\d/.test(s)) return null;
  const zero = ZERO_DEC.has(ccyHint || "") || symbol === "KRW" || symbol === "JPY";
  const lastDot = s.lastIndexOf("."), lastComma = s.lastIndexOf(",");
  let dec = null;
  if (lastDot >= 0 && lastComma >= 0) dec = lastDot > lastComma ? "." : ",";
  else if (lastComma >= 0) dec = /^\d{1,3}(,\d{3})+$/.test(s) ? null : /,\d{1,2}$/.test(s) ? "," : null;
  else if (lastDot >= 0) dec = (s.match(/\./g).length > 1 && /^\d{1,3}(\.\d{3})+$/.test(s)) || (zero && /^\d{1,3}(\.\d{3})+$/.test(s)) ? null : ".";
  let intPart = s, frac = "";
  if (dec) { const i = s.lastIndexOf(dec); intPart = s.slice(0, i); frac = s.slice(i + 1); }
  intPart = intPart.replace(/[.,]/g, "");
  if (!/^\d*$/.test(intPart) || !/^\d*$/.test(frac)) return null;
  const value = Number(`${intPart || "0"}${frac ? "." + frac : ""}`) * (neg ? -1 : 1);
  return Number.isFinite(value) ? { value, decimals: frac.length, symbol } : null;
}
const decimalsOf = (s) => (s.includes("e") ? 0 : (s.split(".")[1] || "").length);

const MONTHS = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, sept: 9, oct: 10, nov: 11, dec: 12 };
const validYmd = (y, m, d) => { const t = new Date(Date.UTC(y, m - 1, d)); return t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === d; };
const ymd = (y, m, d) => `${String(y).padStart(4, "0")}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
/** 날짜 해석 → {iso, ambiguous} 또는 null. order: 'dmy' | 'mdy' (dd/mm 와 mm/dd 모호할 때) */
export function parseDate(v, order = "dmy") {
  if (v === undefined || v === null) return null;
  const s = String(v).trim();
  let m;
  if ((m = s.match(/^(\d{4})[-/.년 ]\s*(\d{1,2})[-/.월 ]\s*(\d{1,2})/))) { const [y, mo, d] = [+m[1], +m[2], +m[3]]; return validYmd(y, mo, d) ? { iso: ymd(y, mo, d), ambiguous: false } : null; }
  if ((m = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})/))) {
    let [a, b, y] = [+m[1], +m[2], +m[3]];
    if (y < 100) y += 2000;
    let d, mo, ambiguous = false;
    if (a > 12) [d, mo] = [a, b];
    else if (b > 12) [mo, d] = [a, b];
    else { ambiguous = a !== b; [d, mo] = order === "mdy" ? [b, a] : [a, b]; }
    return validYmd(y, mo, d) ? { iso: ymd(y, mo, d), ambiguous } : null;
  }
  if ((m = s.match(/^([A-Za-z]{3,9})\.?\s+(\d{1,2}),?\s+(\d{4})/))) { const mo = MONTHS[m[1].toLowerCase().slice(0, m[1].toLowerCase().startsWith("sept") ? 4 : 3)]; const [d, y] = [+m[2], +m[3]]; return mo && validYmd(y, mo, d) ? { iso: ymd(y, mo, d), ambiguous: false } : null; }
  if ((m = s.match(/^(\d{1,2})\s+([A-Za-z]{3,9})\.?,?\s+(\d{4})/))) { const mo = MONTHS[m[2].toLowerCase().slice(0, 3)]; const [d, y] = [+m[1], +m[3]]; return mo && validYmd(y, mo, d) ? { iso: ymd(y, mo, d), ambiguous: false } : null; }
  if (/^\d{8}$/.test(s)) { const [y, mo, d] = [+s.slice(0, 4), +s.slice(4, 6), +s.slice(6, 8)]; return validYmd(y, mo, d) ? { iso: ymd(y, mo, d), ambiguous: false } : null; }
  return null;
}

/** 사업자·세금 번호 검증 → {scheme, valid: true|false|null, note} */
export function checkTaxId(raw, country) {
  const s = String(raw).toUpperCase().replace(/[\s.\-/]/g, "");
  const c = String(country || "").toUpperCase();
  const digits = s.replace(/\D/g, "");
  if (/^T\d{13}$/.test(s) || (c === "JP" && /^\d{13}$/.test(digits))) {
    const d = (s.startsWith("T") ? s.slice(1) : digits).split("").map(Number);
    const body = d.slice(1).reverse();
    const sum = body.reduce((a, x, i) => a + x * (i % 2 === 0 ? 1 : 2), 0);
    return { scheme: "JP qualified invoice number (T + corporate number)", valid: 9 - (sum % 9) === d[0] };
  }
  if ((c === "KR" || (!c && /^\d{3}-?\d{2}-?\d{5}$/.test(String(raw).trim()))) && digits.length === 10) {
    const d = digits.split("").map(Number), w = [1, 3, 7, 1, 3, 7, 1, 3, 5];
    let sum = w.reduce((a, x, i) => a + x * d[i], 0);
    sum += Math.floor((d[8] * 5) / 10);
    return { scheme: "KR business registration number", valid: (10 - (sum % 10)) % 10 === d[9] };
  }
  if ((c === "AU" || (!c && /^\d{2}\s?\d{3}\s?\d{3}\s?\d{3}$/.test(String(raw).trim()))) && digits.length === 11) {
    const d = digits.split("").map(Number); d[0] -= 1;
    const w = [10, 1, 3, 5, 7, 9, 11, 13, 15, 17, 19];
    return { scheme: "AU ABN", valid: w.reduce((a, x, i) => a + x * d[i], 0) % 89 === 0 };
  }
  if (/^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(s)) return { scheme: "IN GSTIN", valid: true, note: "format only" };
  const EU = { AT: /^ATU\d{8}$/, BE: /^BE[01]\d{9}$/, BG: /^BG\d{9,10}$/, CY: /^CY\d{8}[A-Z]$/, CZ: /^CZ\d{8,10}$/, DE: /^DE\d{9}$/, DK: /^DK\d{8}$/, EE: /^EE\d{9}$/, EL: /^EL\d{9}$/, ES: /^ES[0-9A-Z]\d{7}[0-9A-Z]$/, FI: /^FI\d{8}$/, FR: /^FR[0-9A-Z]{2}\d{9}$/, HR: /^HR\d{11}$/, HU: /^HU\d{8}$/, IE: /^IE\d{7}[A-Z]{1,2}$|^IE\d[A-Z0-9+*]\d{5}[A-Z]$/, IT: /^IT\d{11}$/, LT: /^LT(\d{9}|\d{12})$/, LU: /^LU\d{8}$/, LV: /^LV\d{11}$/, MT: /^MT\d{8}$/, NL: /^NL\d{9}B\d{2}$/, PL: /^PL\d{10}$/, PT: /^PT\d{9}$/, RO: /^RO\d{2,10}$/, SE: /^SE\d{12}$/, SI: /^SI\d{8}$/, SK: /^SK\d{10}$/, GB: /^GB(\d{9}|\d{12}|GD\d{3}|HA\d{3})$/, XI: /^XI\d{9}$/, CHE: /^CHE\d{9}(MWST|TVA|IVA)?$/ };
  const pre = s.startsWith("CHE") ? "CHE" : s.slice(0, 2);
  if (EU[pre]) return { scheme: `${pre} VAT number`, valid: EU[pre].test(s), note: "format only" };
  if (c === "US" || /^\d{2}-\d{7}$/.test(String(raw).trim())) return { scheme: "US EIN", valid: /^\d{9}$/.test(digits) && !/^(00|07|08|09|17|18|19|28|29|49|69|70|78|79|89|96|97)/.test(digits), note: "format only" };
  return { scheme: "unknown", valid: null };
}

const MONEY_TOKEN = /[-−(]?\s?(?:[A-Z]{3}\s?|[$€£₩₹¥₺₪₫฿₱])?\s?\d[\d.,' ]*\d(?:\s?(?:원|円))?\)?|[-−]?\d/g;
function textNumbers(text, ccy) {
  const out = [];
  for (const t of String(text).match(MONEY_TOKEN) || []) {
    // 공백이 섞인 토큰은 통째로(천 단위 공백 "1 234,50")와 조각별("x2 9.00" → 2, 9.00) 모두 후보로 둔다 (존재 여부만 확인하므로 안전)
    for (const piece of [t.replace(/(\d)[' ](?=\d{3}(?!\d))/g, "$1"), ...t.split(/\s+/)]) {
      const p = parseMoney(piece, ccy);
      if (p) out.push(Math.abs(p.value));
    }
  }
  return out;
}
function textDates(text, order) {
  const out = new Set();
  const re = /\d{4}[-/.년]\s*\d{1,2}[-/.월]\s*\d{1,2}|\d{1,2}[-/.]\d{1,2}[-/.]\d{2,4}|[A-Za-z]{3,9}\.?\s+\d{1,2},?\s+\d{4}|\d{1,2}\s+[A-Za-z]{3,9}\.?,?\s+\d{4}|\b\d{8}\b/g;
  for (const t of String(text).match(re) || []) for (const o of [order, order === "dmy" ? "mdy" : "dmy"]) { const p = parseDate(t, o); if (p) out.add(p.iso); }
  return out;
}
const r6 = (n) => Math.round(n * 1e6) / 1e6;
const vkey = (s) => String(s || "").toLowerCase().normalize("NFKC").replace(/\b(inc|llc|ltd|limited|corp|co|gmbh|sa|sas|bv|kk|주식회사|㈜)\b\.?/g, "").replace(/[^a-z0-9가-힣ぁ-んァ-ン一-龥]/g, "");
const nkey = (s) => String(s || "").toUpperCase().replace(/[^A-Z0-9]/g, "").replace(/(^|[A-Z])0+(?=\d)/g, "$1"); // INV-0042 = INV42

function toDocs(req) {
  let d = req.documents ?? req.receipts ?? req.invoices ?? req.receipt ?? req.invoice ?? req.document ?? req.data;
  if (typeof d === "string") { try { d = JSON.parse(d); } catch { throw new ServiceError("BAD_INPUT", "documents must be JSON (array of extracted receipts/invoices, or one object)"); } }
  if (d && !Array.isArray(d) && typeof d === "object") d = Array.isArray(d.documents) ? d.documents : [d];
  if (!Array.isArray(d) || !d.length) throw new ServiceError("MISSING_DATA", "Missing required field: documents (array of extracted receipts/invoices as JSON objects)");
  if (d.length > MAX_DOCS) throw new ServiceError("TOO_MANY_DOCS", `Up to ${MAX_DOCS} documents per job (got ${d.length}); split into several jobs`);
  d.forEach((x, i) => { if (!x || typeof x !== "object" || Array.isArray(x)) throw new ServiceError("BAD_INPUT", `documents[${i}] must be an object`); });
  return d;
}

export function runReceiptQa(req, limits) {
  const size = Buffer.byteLength(JSON.stringify(req ?? {}));
  if (size > limits.maxInputBytes) throw new ServiceError("TOO_LARGE", `Input size ${size}B exceeds the limit of ${limits.maxInputBytes}B`);
  const docs = toDocs(req ?? {});
  const rules = req.rules && typeof req.rules === "object" ? req.rules : {};
  const asOf = parseDate(rules.asOf)?.iso ?? new Date().toISOString().slice(0, 10);
  const allowFutureDays = Number.isFinite(rules.allowFutureDays) ? rules.allowFutureDays : 1;
  const taxRates = Array.isArray(rules.taxRates) ? rules.taxRates.map(Number).filter(Number.isFinite) : null;
  const expectCcy = typeof rules.currency === "string" ? rules.currency.toUpperCase() : null;
  const seenNum = new Map(), seenSoft = new Map();
  for (const [i, h] of (Array.isArray(req.history) ? req.history : []).entries()) {
    if (!h || typeof h !== "object") continue;
    const { out } = pick(h, DOC_ALIASES);
    const t = parseMoney(out.total)?.value, dt = parseDate(out.date)?.iso;
    if (out.vendor && out.invoiceNumber) seenNum.set(`${vkey(out.vendor)}|${nkey(out.invoiceNumber)}`, `history[${i}]`);
    if (out.vendor && dt && t !== undefined) seenSoft.set(`${vkey(out.vendor)}|${dt}|${r6(t)}`, `history[${i}]`);
  }

  const results = [];
  const totals = {};
  let groundingChecked = 0, duplicates = 0;
  docs.forEach((raw, index) => {
    const { out: f, used } = pick(raw, DOC_ALIASES);
    const id = f.id !== undefined ? String(f.id) : `doc-${index + 1}`;
    const issues = [], passed = [];
    const issue = (check, severity, message, extra = {}) => issues.push({ check, severity, message, ...extra });
    const ok = (check) => passed.push(check);
    const type = /invoice|청구|세금계산서|bill/i.test(String(f.type || "")) ? "invoice" : /credit/i.test(String(f.type || "")) ? "credit-note" : /receipt|영수/i.test(String(f.type || "")) ? "receipt" : f.invoiceNumber && f.dueDate ? "invoice" : "receipt";

    // 통화
    let ccy = typeof f.currency === "string" ? f.currency.trim().toUpperCase() : null;
    const symCcy = [];
    const money = (field, v) => {
      if (v === undefined) return undefined;
      const p = parseMoney(v, ccy);
      if (!p) { issue("number_format", "error", `${field}: not a number (${JSON.stringify(v).slice(0, 40)})`, { field }); return undefined; }
      if (p.symbol) symCcy.push(p.symbol);
      return p;
    };
    const P = {};
    for (const k of ["subtotal", "tax", "discount", "shipping", "fees", "tip", "total", "paid"]) P[k] = money(k, f[k]);
    if (!ccy) { const s = symCcy.find((x) => x.length === 3 && x !== "$"); if (s) ccy = s; }
    if (!ccy && expectCcy) ccy = expectCcy;
    if (!ccy) issue("currency", "warn", "currency missing (set rules.currency or include a currency code)", { field: "currency" });
    else if (!ISO.has(ccy)) issue("currency", "warn", `unknown currency code ${ccy}`, { field: "currency" });
    else if (expectCcy && ccy !== expectCcy) issue("currency", "error", `currency ${ccy} differs from expected ${expectCcy}`, { field: "currency", expected: expectCcy, actual: ccy });
    else ok("currency");
    const symMismatch = ccy && symCcy.find((x) => x.length === 3 && x !== ccy && !(x === "USDC" || x === "USDT"));
    if (symMismatch) issue("currency_symbol", "warn", `amount written in ${symMismatch} but currency is ${ccy}`);
    const unit = ccy && ZERO_DEC.has(ccy) ? 1 : 0.01;
    const tol = Number.isFinite(rules.tolerance) ? Math.max(rules.tolerance, 0) : unit;
    const maxDec = unit === 1 ? 0 : 2;

    // 품목
    const rawLines = Array.isArray(f.lineItems) ? f.lineItems : [];
    const lines = [];
    rawLines.forEach((l, li) => {
      if (!l || typeof l !== "object") { issue("line_format", "error", `lineItems[${li}] is not an object`); return; }
      const { out: L } = pick(l, LINE_ALIASES);
      const q = L.quantity !== undefined ? parseMoney(L.quantity) : null;
      const up = L.unitPrice !== undefined ? parseMoney(L.unitPrice, ccy) : null;
      const am = L.amount !== undefined ? parseMoney(L.amount, ccy) : null;
      const rate = L.taxRate !== undefined ? parseMoney(String(L.taxRate).replace("%", "")) : null;
      let amount = am?.value;
      if (am && am.decimals > maxDec) issue("precision", "warn", `lineItems[${li}].amount has ${am.decimals} decimals (${ccy} uses ${maxDec})`);
      if (q && up && am) {
        const exp = q.value * up.value;
        if (Math.abs(exp - am.value) > tol + 1e-9) issue("line_math", "error", `lineItems[${li}] ${L.description ? `"${String(L.description).slice(0, 40)}" ` : ""}quantity × unitPrice = ${r6(exp)} but amount is ${am.value}`, { field: `lineItems[${li}].amount`, expected: r6(exp), actual: am.value });
      } else if (q && up && amount === undefined) amount = q.value * up.value;
      if (amount === undefined) issue("line_amount", "warn", `lineItems[${li}] has no amount (and no quantity × unitPrice)`);
      lines.push({ amount, rate: rate ? (rate.value > 1 ? rate.value / 100 : rate.value) : null, tax: L.tax !== undefined ? parseMoney(L.tax, ccy)?.value : undefined });
    });
    if (rawLines.length && !issues.some((x) => x.check === "line_math")) ok("line_math");

    const v = (k) => P[k]?.value;
    const lineSum = lines.length && lines.every((l) => l.amount !== undefined) ? r6(lines.reduce((a, l) => a + l.amount, 0)) : null;
    const sumTol = tol * Math.max(1, Math.ceil(lines.length / 2));
    for (const k of Object.keys(P)) if (P[k] && P[k].decimals > maxDec) issue("precision", "warn", `${k} has ${P[k].decimals} decimals (${ccy || "currency"} uses ${maxDec})`, { field: k });

    // 필수 항목
    const required = Array.isArray(rules.requiredFields) ? rules.requiredFields : type === "invoice" ? ["vendor", "date", "total", "invoiceNumber"] : ["vendor", "date", "total"];
    const missing = required.filter((k) => f[k] === undefined || (k in P && P[k] === undefined));
    if (missing.length) issue("required_fields", "error", `missing: ${missing.join(", ")}`, { field: missing.join(",") });
    else ok("required_fields");

    // 소계·세금·합계
    let taxMode = f.taxInclusive === true || /^(true|yes|y|1)$/i.test(String(f.taxInclusive ?? "")) ? "inclusive" : "exclusive";
    const tax = v("tax") ?? 0, disc = Math.abs(v("discount") ?? 0), extra = (v("shipping") ?? 0) + (v("fees") ?? 0) + (v("tip") ?? 0);
    const total = v("total");
    if (lineSum !== null && v("subtotal") !== undefined) {
      if (Math.abs(lineSum - v("subtotal")) <= sumTol + 1e-9) ok("lines_sum_subtotal");
      else if (v("tax") !== undefined && Math.abs(lineSum - (v("subtotal") + tax)) <= sumTol + 1e-9) { taxMode = "inclusive-lines"; ok("lines_sum_subtotal"); }
      else issue("lines_sum_subtotal", "error", `line items sum to ${lineSum} but subtotal is ${v("subtotal")}`, { field: "subtotal", expected: lineSum, actual: v("subtotal") });
    }
    let expectedTotal = null;
    if (total !== undefined) {
      const base = v("subtotal") ?? lineSum;
      if (base !== null && base !== undefined) {
        const excl = r6(base - disc + tax + extra), incl = r6(base - disc + extra);
        if (taxMode === "inclusive" || (v("subtotal") === undefined && v("tax") !== undefined && Math.abs(incl - total) <= sumTol + 1e-9 && Math.abs(excl - total) > sumTol + 1e-9)) { taxMode = taxMode === "exclusive" ? "inclusive" : taxMode; expectedTotal = incl; }
        else expectedTotal = taxMode === "inclusive-lines" ? r6(v("subtotal") - disc + tax + extra) : excl;
        if (Math.abs(expectedTotal - total) <= sumTol + 1e-9) ok("total_math");
        else issue("total_math", "error", `${v("subtotal") !== undefined ? "subtotal" : "line items"}${disc ? " - discount" : ""}${taxMode === "inclusive" ? "" : " + tax"}${extra ? " + shipping/fees/tip" : ""} = ${expectedTotal} but total is ${total}`, { field: "total", expected: expectedTotal, actual: total });
      }
      if (total < 0 && type !== "credit-note") issue("negative_total", "warn", "total is negative (refund or credit note?)", { field: "total" });
      if (total === 0) issue("zero_total", "warn", "total is 0", { field: "total" });
      if (Number.isFinite(rules.maxTotal) && total > rules.maxTotal) issue("approval_limit", "warn", `total ${total} above limit ${rules.maxTotal}: needs human approval`, { field: "total" });
      if (v("paid") !== undefined && v("paid") + tol < total) issue("balance_due", "info", `paid ${v("paid")} < total ${total}: balance due ${r6(total - v("paid"))}`);
    }

    // 세율
    let impliedTaxRate = null;
    if (v("tax") !== undefined && tax !== 0) {
      const base = taxMode === "inclusive" ? (total ?? 0) - tax - extra : (v("subtotal") ?? lineSum ?? 0) - disc;
      if (base > 0) impliedTaxRate = Math.round((tax / base) * 1e4) / 1e4;
      if (impliedTaxRate !== null) {
        if (taxRates && taxRates.length) {
          const hit = taxRates.some((r) => { const rr = r > 1 ? r / 100 : r; return Math.abs(rr - impliedTaxRate) <= Math.max(0.005, (unit * 2) / base); });
          if (hit) ok("tax_rate"); else issue("tax_rate", "warn", `implied tax rate ${(impliedTaxRate * 100).toFixed(2)}% not in allowed rates ${taxRates.join(", ")}`, { field: "tax", actual: impliedTaxRate });
        } else if (impliedTaxRate < 0 || impliedTaxRate > 0.3) issue("tax_rate", "warn", `implied tax rate ${(impliedTaxRate * 100).toFixed(2)}% looks implausible`, { field: "tax", actual: impliedTaxRate });
        else ok("tax_rate");
      }
      const lineTax = lines.filter((l) => l.rate !== null && l.amount !== undefined);
      if (lineTax.length === lines.length && lines.length && taxMode === "exclusive") {
        const exp = r6(lines.reduce((a, l) => a + l.amount * l.rate, 0));
        if (Math.abs(exp - tax) > sumTol + 1e-9) issue("line_tax", "warn", `line tax rates give ${exp} but tax is ${tax}`, { field: "tax", expected: exp, actual: tax });
      }
    }

    // 날짜
    const order = rules.dateOrder === "mdy" || rules.dateOrder === "dmy" ? rules.dateOrder : ccy === "USD" ? "mdy" : "dmy";
    const dt = f.date !== undefined ? parseDate(f.date, order) : null;
    if (f.date !== undefined && !dt) issue("date", "error", `date not recognised: ${JSON.stringify(f.date).slice(0, 30)}`, { field: "date" });
    if (dt) {
      const ahead = (Date.parse(dt.iso) - Date.parse(asOf)) / 86400e3;
      if (ahead > allowFutureDays) issue("date", "error", `date ${dt.iso} is in the future (as of ${asOf})`, { field: "date" });
      else if (rules.dateFrom && dt.iso < (parseDate(rules.dateFrom)?.iso ?? "")) issue("date_range", "warn", `date ${dt.iso} before ${rules.dateFrom}`, { field: "date" });
      else if (rules.dateTo && dt.iso > (parseDate(rules.dateTo)?.iso ?? "9999")) issue("date_range", "warn", `date ${dt.iso} after ${rules.dateTo}`, { field: "date" });
      else ok("date");
      if (dt.ambiguous) issue("date_ambiguous", "info", `date ${f.date} read as ${dt.iso} (${order}); set rules.dateOrder if wrong`, { field: "date" });
    }
    if (f.dueDate !== undefined && dt) {
      const due = parseDate(f.dueDate, order);
      if (!due) issue("due_date", "warn", "dueDate not recognised", { field: "dueDate" });
      else if (due.iso < dt.iso) issue("due_date", "error", `dueDate ${due.iso} is before date ${dt.iso}`, { field: "dueDate" });
      else ok("due_date");
    }

    // 사업자번호
    let taxId = null;
    if (f.vendorTaxId !== undefined) {
      taxId = checkTaxId(f.vendorTaxId, f.country);
      if (taxId.valid === false) issue("tax_id", taxId.note ? "warn" : "error", `${taxId.scheme} ${f.vendorTaxId} fails ${taxId.note ? "format" : "checksum"} (likely misread)`, { field: "vendorTaxId" });
      else if (taxId.valid === true) ok("tax_id");
    }

    // 중복
    const vk = vkey(f.vendor);
    if (vk && f.invoiceNumber !== undefined) {
      const k = `${vk}|${nkey(f.invoiceNumber)}`;
      if (seenNum.has(k)) { issue("duplicate", "error", `same vendor + number as ${seenNum.get(k)}`, { field: "invoiceNumber" }); duplicates++; }
      else seenNum.set(k, id);
    }
    if (vk && dt && total !== undefined && !issues.some((x) => x.check === "duplicate")) {
      const k = `${vk}|${dt.iso}|${r6(total)}`;
      if (seenSoft.has(k)) { issue("possible_duplicate", "warn", `same vendor, date and total as ${seenSoft.get(k)}`); duplicates++; }
      else seenSoft.set(k, id);
    }
    if (!issues.some((x) => x.check === "duplicate" || x.check === "possible_duplicate")) ok("duplicate");

    // 원문 대조 (추출 환각 탐지)
    let grounding = null;
    if (typeof f.sourceText === "string" && f.sourceText.trim() && used.sourceText !== undefined) {
      groundingChecked++;
      const nums = textNumbers(f.sourceText, ccy);
      const has = (x) => nums.some((n) => Math.abs(n - Math.abs(x)) < (unit === 1 ? 0.5 : 0.005));
      const checked = [], missingF = [];
      const probe = (name, cond, sev) => { checked.push(name); if (!cond) { missingF.push(name); issue("grounding", sev, `${name} not found in source text (possible extraction error)`, { field: name }); } };
      if (total !== undefined) probe("total", has(total), "error");
      for (const k of ["subtotal", "tax", "discount", "shipping", "tip"]) if (v(k) !== undefined && v(k) !== 0) probe(k, has(v(k)), "warn");
      lines.forEach((l, li) => { if (l.amount !== undefined && rawLines[li] && pick(rawLines[li], LINE_ALIASES).out.amount !== undefined) probe(`lineItems[${li}].amount`, has(l.amount), "warn"); });
      if (f.invoiceNumber !== undefined) probe("invoiceNumber", nkey(f.sourceText).includes(nkey(f.invoiceNumber)), "warn");
      if (dt) probe("date", textDates(f.sourceText, order).has(dt.iso), "warn");
      if (f.vendor) { const words = String(f.vendor).toLowerCase().split(/\s+/).filter((w) => w.length >= 3); probe("vendor", !words.length || words.some((w) => f.sourceText.toLowerCase().includes(w)), "warn"); }
      grounding = { checked: checked.length, found: checked.length - missingF.length, missing: missingF };
      if (!missingF.length) ok("grounding");
    }

    const errors = issues.filter((x) => x.severity === "error").length, warns = issues.filter((x) => x.severity === "warn").length;
    const verdict = errors ? "FAIL" : warns ? "REVIEW" : "PASS";
    const score = Math.max(0, 100 - 25 * errors - 8 * warns);
    if (ccy && total !== undefined) { const t = (totals[ccy] ??= { documents: 0, total: 0, tax: 0 }); t.documents++; t.total = r6(t.total + total); t.tax = r6(t.tax + tax); }
    results.push({
      id, index, verdict, score, type,
      vendor: f.vendor ?? null, invoiceNumber: f.invoiceNumber ?? null, date: dt?.iso ?? null, currency: ccy, total: total ?? null,
      computed: { lineSum, expectedTotal, impliedTaxRate, taxMode },
      issues, passed,
      ...(grounding ? { grounding } : {}),
      ...(taxId ? { taxId } : {}),
      fieldsMapped: used,
    });
  });

  const count = (v) => results.filter((r) => r.verdict === v).length;
  const summary = { documents: results.length, pass: count("PASS"), review: count("REVIEW"), fail: count("FAIL"), passRate: Math.round((count("PASS") / results.length) * 1000) / 1000, duplicates, groundingChecked, totalsByCurrency: totals, asOf };
  const reviewQueue = results.filter((r) => r.verdict !== "PASS").map((r) => ({ id: r.id, verdict: r.verdict, reasons: r.issues.filter((x) => x.severity !== "info").slice(0, 3).map((x) => x.message) }));
  const esc = (s) => { const t = String(s ?? ""); return /[",\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; };
  const csv = ["id,verdict,score,vendor,invoiceNumber,date,currency,total,issues", ...results.map((r) => [r.id, r.verdict, r.score, r.vendor, r.invoiceNumber, r.date, r.currency, r.total, r.issues.filter((x) => x.severity !== "info").map((x) => x.check).join("|")].map(esc).join(","))].join("\n");
  const notes = [
    "Verdict: FAIL = at least one error (math, required field, future date, duplicate number, checksum, total not in source). REVIEW = warnings only. PASS = all checks passed.",
    "Send sourceText (the OCR or raw text) with each document to catch values the extractor invented.",
    "Checks are deterministic arithmetic and format rules; this is data QA, not accounting or tax advice.",
  ];
  return { summary, reviewQueue, results, output: { format: "csv", rows: results.length, data: csv }, notes, sha256: sha256(JSON.stringify({ summary, results })) };
}
