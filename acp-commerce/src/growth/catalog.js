// 신규 상품 카탈로그
// status "ready": 기존 엔진 + 프리셋만으로 동작하며 테스트가 끝나 자동 출시 가능 (AI 비용 0)
// status "needs-engine": 새 엔진 개발이 필요 → 주간 개선 작업(코드 변경) 백로그로 넘김
// keywords: 시장조사·수요신호와 매칭할 키워드

import { OL_CATALOG } from "./catalog-originallock.js";

const DATA = { type: ["string", "array"], description: "CSV/TSV/JSON/JSONL text, or an array of objects" };

export const CATALOG = [
  {
    service: "email-list-clean",
    name: "Email List Cleaner",
    engine: "data-clean",
    preset: { options: { dedupeOnType: "email" } },
    status: "ready",
    priceUsdc: 0.15,
    slaMinutes: 10,
    keywords: ["email list", "mailing list", "email cleaning", "dedupe email", "newsletter", "lead list"],
    description: "Cleans a contact/lead list: lowercases and trims emails, removes duplicates by email address, normalizes names (unicode, spacing), phone numbers and dates, and lists invalid emails in 'issues' instead of guessing. Deterministic, self-QA + sha256. CSV/TSV/JSON/JSONL up to 1MB / 20,000 rows.",
    requirements: { type: "object", properties: { data: DATA, outputFormat: { type: "string", enum: ["csv", "tsv", "json", "jsonl"] } }, required: ["data"] },
    deliverable: "JSON: {notes, summary, changeSamples, issues (invalid emails), output:{format,rows,data}, qa, sha256}",
  },
  {
    service: "csv-to-json",
    name: "CSV to JSON",
    engine: "data-transform",
    preset: { outputFormat: "json" },
    status: "ready",
    priceUsdc: 0.1,
    slaMinutes: 5,
    keywords: ["csv to json", "convert csv", "csv json", "format conversion", "spreadsheet to json"],
    description: "Fast, exact CSV/TSV to JSON conversion (RFC 4180 quotes, multiline cells, BOM). Optional operations (rename, select, cast, filter, sort). Deterministic, self-QA + sha256. Up to 1MB / 20,000 rows.",
    requirements: { type: "object", properties: { data: DATA, operations: { type: "array", maxItems: 50, items: { type: "object", required: ["op"] } } }, required: ["data"] },
    deliverable: "JSON: {summary, operationsLog, output:{format:'json',rows,data}, qa, sha256}",
  },
  {
    service: "json-flatten",
    name: "JSON Flattener",
    engine: "data-transform",
    preset: { outputFormat: "csv", operations: [{ op: "flatten", separator: "." }] },
    status: "ready",
    priceUsdc: 0.15,
    slaMinutes: 5,
    keywords: ["flatten json", "nested json", "json to csv", "api response to csv", "json csv"],
    description: "Flattens nested JSON/JSONL (API responses, exports) into a clean CSV table with dot-path columns (user.address.city); arrays of scalars are joined with '|'. Deterministic, self-QA + sha256. Up to 1MB / 20,000 rows.",
    requirements: { type: "object", properties: { data: DATA, operations: { type: "array", maxItems: 50, items: { type: "object", required: ["op"] } } }, required: ["data"] },
    deliverable: "JSON: {summary, operationsLog, columns, output:{format:'csv',rows,data}, qa, sha256}",
  },
  // ---- 새 엔진이 필요한 후보 (주간 개선 작업에서 개발 → 테스트 후 status를 ready로 변경) ----
  {
    service: "schema-infer",
    name: "JSON Schema Builder",
    status: "ready", // 2026-11-30 주간 점검에서 엔진 구현·테스트 완료
    priceUsdc: 0.2,
    slaMinutes: 5,
    keywords: ["json schema", "infer schema", "schema generation", "data contract"],
    description: "Infers a JSON Schema (draft 2020-12) from CSV/TSV/JSON/JSONL data: field types (integer/number/boolean/date/email/uri/string), nullable and required fields, numeric ranges, max lengths, small enums and nested objects/arrays. Also returns a ready-to-use validation schema for our Data Validation offering. Deterministic, self-QA + sha256. Up to 1MB / 20,000 rows.",
    requirements: { type: "object", properties: { data: DATA, format: { type: "string", enum: ["auto", "csv", "tsv", "json", "jsonl"] }, options: { type: "object" } }, required: ["data"] },
    deliverable: "JSON: {notes, summary, jsonSchema (draft 2020-12), validationSchema, qa, sha256}",
  },
  {
    service: "data-diff",
    name: "Dataset Diff",
    status: "ready", // 2026-12-07 주간 점검에서 엔진 구현·테스트 완료
    priceUsdc: 0.25,
    slaMinutes: 5,
    keywords: ["diff", "compare datasets", "compare csv", "changes between files"],
    description: "Compares two versions of a dataset (CSV/TSV/JSON/JSONL): rows added, removed and changed with cell-level before/after values, plus columns added/removed. Matches rows by a key you give (or auto-detects id/key/code), or by whole rows when there is no key. Options: trim, ignoreCase, numericTolerance. Deterministic, self-QA reconciliation + sha256. Up to 1MB / 20,000 rows per dataset.",
    requirements: { type: "object", properties: { base: DATA, compare: DATA, key: { type: ["string", "array"] }, format: { type: "string", enum: ["auto", "csv", "tsv", "json", "jsonl"] }, options: { type: "object" } }, required: ["base", "compare"] },
    deliverable: "JSON: {notes, summary:{added,removed,changed,unchanged,...}, columns, changedByColumn, added[], removed[], changed[{key,changes:{col:{from,to}}}], qa, sha256}",
  },
  {
    service: "pii-mask",
    name: "PII Masking",
    status: "ready", // 2026-12-08 엔진 구현 (시장: 유사 상품 6개, 가격 중앙값 15 USDC → 공급 부족·고가 시장)
    version: "1.1.0", // 2026-12-08 글로벌 업그레이드: IBAN·브라질 CPF·중국 신분증·미국 SSN (체크섬 검증)
    changeType: "upgrade",
    priceUsdc: 1.0,
    slaMinutes: 5,
    keywords: ["pii", "mask", "redact", "anonymize", "gdpr"],
    description: "Masks personal data in CSV/TSV/JSON/JSONL before you share it with other agents: emails, international phone numbers, Korean RRN, China resident ID, US SSN, Brazil CPF, IBAN, card numbers (checksum-validated) , IPv4, and name/address columns. GDPR/LGPD/PIPL-friendly. Modes: mask (keep last digits), hash (deterministic pseudonymization with your salt, joins still work) or redact. The deliverable never contains original values and is re-scanned for residual PII before delivery. Deterministic, no LLM, sha256. Up to 1MB / 20,000 rows.",
    requirements: { type: "object", properties: { data: DATA, format: { type: "string", enum: ["auto", "csv", "tsv", "json", "jsonl"] }, outputFormat: { type: "string", enum: ["csv", "tsv", "json", "jsonl"] }, options: { type: "object" } }, required: ["data"] },
    deliverable: "JSON: {notes, summary, findingsByType, findingsByColumn, maskedSamples, output:{format,rows,data}, qa (incl. no_residual_pii), sha256}",
  },
  // ---- 2026-12-08 "AI가 사고 싶은 상품" (에이전트 자신의 고질적 문제 해결: 깨진 JSON, 납품물 검수, 컨텍스트 토큰 비용) ----
  {
    service: "json-repair",
    name: "LLM JSON Repair",
    status: "ready",
    priceUsdc: 0.05,
    slaMinutes: 5,
    keywords: ["json repair", "fix json", "malformed json", "llm output", "structured output", "parse error"],
    description: "Fixes broken JSON from LLM output: code fences, prose around it, single quotes, unquoted keys, trailing commas, comments, True/False/None, NaN, raw newlines, truncated output. Optional JSON Schema: safe type coercion (\"42\"->42), defaults, extra-field removal, then validation. Deterministic, no LLM, sha256. Up to 1MB.",
    requirements: { type: "object", properties: { text: { type: "string", description: "Broken JSON or raw LLM output" }, schema: { type: "object", description: "Optional JSON Schema to coerce/validate against" }, options: { type: "object" } }, required: ["text"] },
    deliverable: "JSON: {notes, summary, fixes[], coercions[], schemaErrors[], json (valid minified JSON string), data, qa, sha256}",
  },
  {
    service: "deliverable-verifier",
    name: "Deliverable Verifier",
    status: "ready",
    priceUsdc: 0.1,
    slaMinutes: 5,
    keywords: ["evaluate deliverable", "verify output", "acceptance check", "evaluator", "quality gate"],
    description: "Evaluator for ACP jobs: checks a deliverable against your acceptance criteria (JSON validity, JSON Schema, required/non-empty paths, array size, must/must-not contain, regex, length, sha256 or embedded hash) and flags placeholders like TODO or 'as an AI model'. Returns pass/fail, approve/reject and reasons. Deterministic, sha256.",
    requirements: { type: "object", properties: { deliverable: { type: ["string", "object", "array"] }, criteria: { type: "object", description: "schema, requiredPaths, nonEmptyPaths, arrayLength{path,min,max}, mustContain, mustNotContain, regex, minLength, maxLength, sha256, strict" } }, required: ["deliverable"] },
    deliverable: "JSON: {notes, summary, verdict (pass|fail), recommendation (approve|reject), reasons[], checks[], qa, sha256}",
  },
  {
    service: "context-pack",
    name: "LLM Context Packer",
    status: "ready",
    priceUsdc: 0.08,
    slaMinutes: 5,
    keywords: ["token", "context window", "compress data", "prompt size", "llm cost"],
    description: "Shrinks CSV/TSV/JSON before you put it in a prompt: drops empty and constant columns (constants kept separately), removes duplicate rows, trims whitespace and long strings, optional rounding, and outputs compact columnar JSON, CSV or markdown. Reports estimated tokens before/after. Deterministic, sha256. Up to 1MB/20k rows.",
    requirements: { type: "object", properties: { data: DATA, format: { type: "string", enum: ["auto", "csv", "tsv", "json", "jsonl"] }, options: { type: "object", description: "outputFormat (columnar|csv|tsv|json|jsonl|markdown), maxStringLength, decimals, dedupe, dropEmptyColumns, dropConstantColumns, keepColumns" } }, required: ["data"] },
    deliverable: "JSON: {notes, summary (estTokensIn/Out, savedPct), droppedColumns, constants, output:{format,rows,columns,data}, qa, sha256}",
  },
  // ---- 2026-12-09 판매 0건 원인 분석 결과 신상품: 신규 에이전트 콜드스타트(검색 미노출·등록 품질) 진단 ----
  {
    service: "listing-audit",
    name: "ACP Listing Audit",
    status: "ready",
    priceUsdc: 0.1,
    slaMinutes: 5,
    keywords: ["no sales", "cold start", "listing", "visibility", "agent seo", "discoverability", "offering optimization"],
    description: "Why is your ACP agent not selling? Send your wallet: we check live marketplace search (are you even visible for your own name and offerings?), competitor prices (median), missing keywords, profile and listing quality, then return a prioritized fix list with a 0-100 score. Rule-based, no LLM, sha256. We never edit your listing.",
    requirements: { type: "object", properties: { wallet: { type: "string", description: "Your agent's 0x wallet address" }, offerings: { type: "array", description: "Optional: offerings [{name, description, priceUsdc}] to audit instead of the live listing" } } },
    deliverable: "JSON: {notes, summary (score, critical, visibleByName), issues[{severity, area, problem, fix}], visibility, market[{offering, priceMedianUsdc, cheapest, missingKeywords}], qa, sha256}",
  },
  // ---- 2026-12-08 시장 분석 기반 신규 구상 (트레이딩 에이전트 782개 대비 데이터 지원 상품 공급 부족) ----
  // ---- 2026-12-14 주간 개선: 거래내역 정리·FIFO 실현손익 (ACP 활성 수요가 몰린 트레이딩 분야, 매매·시세조회 없음) ----
  {
    service: "trade-log-normalize",
    name: "Trade Log & PnL",
    status: "ready",
    priceUsdc: 0.2,
    slaMinutes: 5,
    keywords: ["trade log", "trade history", "pnl", "realized pnl", "fifo", "transaction export", "portfolio report", "cost basis"],
    rationale: "트레이딩·시그널 공급 대비 거래내역·회계 공급 부족. 2026-12-14 검색 'trade log pnl' 상위 5곳 중 3곳 온라인",
    description: "Messy exchange/wallet trade export (CSV/JSON, any column names) -> clean, time-sorted trade log + realized PnL per symbol (FIFO or average cost, fees included), open position at cost, duplicates removed, oversells and bad rows flagged. Deterministic, no LLM, no market data, no trading. sha256 + self-QA. Up to 20,000 rows.",
    requirements: { type: "object", properties: { data: { description: "Trades as CSV/TSV/JSON string or array of objects (time, symbol, side, qty, price, fee...)" }, method: { type: "string", enum: ["fifo", "average"] }, outputFormat: { type: "string", enum: ["csv", "json"] }, options: { type: "object", description: "{columns:{time,symbol,side,qty,price,fee,feeCurrency,id}} to override auto-detected columns" } }, required: ["data"] },
    deliverable: "JSON: {notes, summary{realizedPnl, fees, tradesOut, duplicatesRemoved}, positions[], realizedLots[], warnings[], invalidRows[], output{format,data}, qa, sha256}",
  },
  // ---- 2026-12-20 Crypto Records Desk (docs/CRYPTO-PLAN-2026-12-20.md): "세로형 라벨" 발상 — 거래하는 순간 세금용 기록이 함께 생김. ACP 'crypto tax report' 0건 ----
  {
    service: "crypto-trade-receipt",
    name: "Crypto Trade Receipt",
    status: "ready",
    priceUsdc: 0.02,
    slaMinutes: 5,
    keywords: ["trade receipt", "cost basis", "tax lot", "crypto tax", "capital gains", "realized gain", "ledger", "bookkeeping", "trading bot accounting", "fifo"],
    rationale: "트레이딩 에이전트는 매매 후 기록을 연말에 다시 맞춘다(모두가 참는 불편). 매 거래 직후 호출하면 원가·실현손익 영수증과 해시 체인 장부가 이어서 쌓여 연말 정리가 필요 없다. 반복 구매형(거래마다 1회)",
    description: "Call after each trade (or batch): get a tax-lot receipt per trade (cost basis, proceeds, realized gain, holding days, short/long term) plus an updated, hash-chained ledger you send back next time. No year-end reconstruction. FIFO or average cost, fees included, tax year by timezone. Stateless, deterministic, no market data, no LLM. sha256. Not tax advice.",
    requirements: { type: "object", properties: { data: { description: "Trades as CSV/TSV/JSON string or array of objects (time, symbol, side, qty, price, fee, id...). Any exchange column names." }, ledger: { type: "object", description: "The ledger object returned by your previous job (omit to start a new ledger)" }, method: { type: "string", enum: ["fifo", "average"] }, options: { type: "object", description: "{taxYearTimezone:'Z'|'+09:00', longTermDays:365, columns:{...}, snapshot:{date, prices:{SYMBOL:price}}, acceptUnverified:false}" } }, required: ["data"] },
    deliverable: "JSON: {notes, summary{posted, realizedGain, ledgerSeq, lastHash, stateHash}, receipts[{seq, ref, side, qty, price, fee, matched[{qty, unitCost, holdingDays, term, gain}], proceeds, costBasis, gain, openQtyAfter, avgCostAfter, prevHash, hash}], taxYears[], ledger, warnings[], output{csv}, disclaimer, qa, sha256}",
  },
  {
    service: "crypto-gains-schedule",
    name: "Crypto Gains Report",
    status: "ready",
    priceUsdc: 0.3,
    slaMinutes: 5,
    keywords: ["crypto tax report", "capital gains schedule", "tax year", "cost basis", "realized gains", "crypto accounting", "tax lot", "holding period"],
    rationale: "2026-12-20 ACP 검색: 가상자산 세금 보고서 0건, 원가·실현손익 4건(지갑 분석형). 전체 기록 → 과세연도별 명세",
    description: "Full trade history (CSV/JSON, any exchange columns) -> capital gains schedule by tax year: every lot match with cost, proceeds, gain, holding days and short/long term, totals per year and symbol, CSV, plus a hash-chained ledger to keep posting new trades. FIFO or average, fees included, tax year by timezone (e.g. +09:00). Deterministic, no market data, no LLM. sha256. Not tax advice.",
    requirements: { type: "object", properties: { data: { description: "Trades as CSV/TSV/JSON string or array of objects (time, symbol, side, qty, price, fee, id...). Any exchange column names." }, method: { type: "string", enum: ["fifo", "average"] }, taxYears: { type: "boolean" }, options: { type: "object", description: "{taxYearTimezone:'Z'|'+09:00', longTermDays:365, columns:{...}, snapshot:{date, prices:{SYMBOL:price}}, acceptUnverified:false}" } }, required: ["data"] },
    deliverable: "JSON: {notes, summary, taxYears[{year, proceeds, costBasis, gain, shortGain, longGain, bySymbol[]}], output{csv of lot matches}, ledger, receipts(last 50), warnings[], disclaimer, qa, sha256}",
  },
  {
    service: "deemed-cost-snapshot",
    name: "Deemed Cost Snapshot",
    status: "ready",
    priceUsdc: 0.1,
    slaMinutes: 5,
    keywords: ["deemed cost", "step-up basis", "cost basis snapshot", "korea crypto tax", "2028-12-31", "acquisition cost", "crypto tax korea"],
    rationale: "한국 가상자산 과세(2029) 의제취득가액: 2028-12-31 시가와 실제 취득가 중 큰 금액(보도 기준). 블로그 1주차 체크리스트와 같은 항목",
    description: "Holdings or trade history plus your snapshot prices -> per asset: open quantity, actual cost, value at the snapshot date and which is higher (applied cost), with missing prices flagged. Built for Korea's 2029 crypto tax start (higher of cost or the 2028-12-31 value, as reported; confirm the final law). Continues a Crypto Trade Receipt ledger. No market data, no LLM. sha256. Not tax advice.",
    requirements: { type: "object", properties: { data: { description: "Trades as CSV/TSV/JSON string or array of objects (time, symbol, side, qty, price, fee, id...). Any exchange column names." }, ledger: { type: "object" }, snapshot: { type: "object", description: "{date:'2028-12-31', prices:{'BTC/KRW': 100000000}}" }, options: { type: "object", description: "{taxYearTimezone:'Z'|'+09:00', longTermDays:365, columns:{...}, snapshot:{date, prices:{SYMBOL:price}}, acceptUnverified:false}" } } },
    deliverable: "JSON: {notes, summary, deemedCost{date, rule, rows[{symbol, qty, actualCost, snapshotValue, higherOf, appliedCost, difference}], missingPrices}, ledger, warnings[], disclaimer, qa, sha256}",
  },
  // ---- 2026-12-20 관리자 지시: "운전 중 보고서 듣기" 편의 상품 5종 기획 → 1위 출시 (원가 0: 규칙 기반 + 기기 내장 음성) ----
  {
    service: "receipt-qa",
    name: "Receipt & Invoice QA",
    status: "ready",
    priceUsdc: 0.01,
    slaMinutes: 5,
    keywords: ["receipt check", "invoice check", "invoice validation", "receipt verification", "ocr qa", "extraction qa", "expense audit", "duplicate invoice", "bookkeeping", "accounts payable", "vat check", "tax id check"],
    rationale: "2026-12-21 ACP 조사(에이전트 628곳·관련 상품 1,096개): 영수증·청구서 '추출'은 0.02~2 USDC로 여럿 있으나(LLM), 추출 결과를 장부·지급 전에 검사하는 상품은 단일 규칙 검사 1건뿐. LLM 추출의 계산 오류·환각을 결정적으로 잡는 검수 단계(추출 상품 뒤에 붙는 반복 호출형). 사용량 우선 0.01",
    description: "Use after OCR/LLM extraction, before you book or pay. Send up to 200 extracted receipts/invoices as JSON (any field names, EN/KR/JP aliases) -> PASS/REVIEW/FAIL per document with reasons: quantity x unit price, lines = subtotal, subtotal - discount + tax + fees = total, implied tax rate, dates (future, range, due), currency and decimals, duplicates (incl. your history), tax-ID checksum (KR, AU, JP T-number; EU VAT/GSTIN/EIN format) and values not found in the source text (extractor hallucinations). Review queue + CSV. Deterministic, no LLM, sha256. Data QA, not accounting advice.",
    requirements: { type: "object", properties: { documents: { type: "array", description: "Extracted receipts/invoices: [{vendor, date, currency, lineItems[{description, quantity, unitPrice, amount}], subtotal, tax, total, invoiceNumber?, vendorTaxId?, sourceText?}]. Any field names (merchant_name, grand_total, vat, 공급가액, 합계...)." }, rules: { type: "object", description: "Optional: {currency:'USD', taxRates:[0.1], requiredFields:[...], maxTotal, dateFrom, dateTo, dateOrder:'dmy'|'mdy', tolerance, asOf}" }, history: { type: "array", description: "Optional: previously booked documents [{vendor, invoiceNumber, date, total}] for duplicate detection" } }, required: ["documents"] },
    deliverable: "JSON: {summary{documents, pass, review, fail, passRate, duplicates, totalsByCurrency}, reviewQueue[{id, verdict, reasons}], results[{id, verdict, score, computed{lineSum, expectedTotal, impliedTaxRate, taxMode}, issues[{check, severity, message, expected, actual}], passed[], grounding, taxId}], output{csv}, notes, qa, sha256}",
  },
  {
    service: "listen-ready",
    name: "Listen-Ready Script",
    status: "ready",
    priceUsdc: 0.1,
    slaMinutes: 5,
    keywords: ["text to speech", "tts", "ssml", "read aloud", "audiobook", "narration", "voice", "speech", "podcast script", "korean tts", "multilingual tts", "azure ssml", "polly ssml", "neural voice"],
    rationale: "2026-12-20 검색: TTS 판매 5곳(대부분 오프라인, 한국어 없음), 'ssml' 0건 → 듣기용 원고 변환 공급 공백. TTS 과금(글자 수)을 줄여 주는 보완재",
    description: "Turn a report, markdown or HTML page into a script that sounds natural when spoken, in 25 languages covering all 38 OECD countries (auto-detected): tables become sentences; code, URLs and markup removed; dates, ranges, decimals, % and abbreviations read the local way; sentence-safe TTS chunks. SSML for Google, Polly or Azure voices, a naturalness score, and a free HTML player (best device voice, 5 styles). No LLM. sha256.",
    requirements: { type: "object", properties: { document: { type: "string", description: "Markdown, plain text or HTML (max 100,000 chars)" }, language: { type: "string", description: "auto (default) or ko, ja, en, de, fr, es, it, pt, nl, sv, da, nb, fi, is, pl, cs, sk, sl, hu, et, lv, lt, el, tr, he (BCP 47 like de-DE also accepted)" }, maxChunkChars: { type: "integer", minimum: 200, maximum: 5000, description: "TTS request limit per chunk (default 1500)" }, ssml: { type: "string", enum: ["generic", "google", "polly", "azure"], description: "SSML per chunk for this provider (boolean true = generic)" }, voice: { type: "string", description: "Provider voice name (required for azure)" }, prosodyRate: { type: "string", description: "slow|medium|fast or 50%-200%" }, player: { type: "boolean", description: "Include a self-contained HTML read-aloud player" }, title: { type: "string" }, options: { type: "object", description: "{code:'skip'|'read', urls:'domain'|'skip', maxTableRows, pronunciations:{from:to}}" } }, required: ["document"] },
    deliverable: "JSON: {notes, summary{language, bcp47, charsIn, charsSpoken, reductionPct, estMinutes, chunks, naturalnessScore}, naturalness, sections[], script, chunks[{text, chars, estSeconds, ssml?}], player?{format:'html', data}, qa, sha256}",
  },
  // ---- 2026-12-20 K-공시 데스크 (Blockchain IQ 벤치마킹, docs/NICHE-PLAN-2026-12-20.md) ----
  // 출시 잠금: status "needs-terms" → ① OpenDART 약관상 상업적 재가공 허용 확인 ② 서버 OPENDART_API_KEY 실호출 확인 후 "ready"+launchQueue 추가
  ...[
    ["korea-company", "Korea Company Lookup", 0.05, "Korean listed company in English from DART: official English name, market (KOSPI/KOSDAQ), CEO, industry code, founding date, fiscal year end, website, plus its last 5 filings with English filing types and source links. Input a 6-digit stock code, DART code or name. Deterministic, no LLM, not investment advice. sha256.",
      { company: { type: "string", description: "6-digit KRX stock code (e.g. 005930), 8-digit DART corp_code, or company name" } }, ["company"],
      "JSON: {notes, summary, company{corpCode, nameEn, nameKo, stockCode, market, ceo, industryCodeKsic, established, fiscalYearEndMonth, website}, recentFilings[{date, type, titleKo, receiptNo, url}], qa, sha256}"],
    ["korea-events", "Korea Filing Events", 0.1, "Material event filings of a Korean listed company (rights offerings, buybacks, mergers, convertible bonds, big contracts, lawsuits, dividends) and exchange disclosures for the last N days, typed in English with DART receipt numbers and links. Deterministic, no LLM, not investment advice. sha256.",
      { company: { type: "string" }, days: { type: "integer", minimum: 1, maximum: 365, description: "Look-back days (default 30)" } }, ["company"],
      "JSON: {notes, summary, company, days, events[{date, category, type, titleKo, filer, receiptNo, url}], qa, sha256}"],
    ["korea-ownership", "Korea Insider Moves", 0.1, "Who is buying or selling a Korean listed company: 5% large-shareholding reports and officer/major-shareholder ownership reports from DART for the last N days, with shares, % and changes as numbers, plus filing links. Deterministic, no LLM, not investment advice. sha256.",
      { company: { type: "string" }, days: { type: "integer", minimum: 1, maximum: 365, description: "Look-back days (default 90)" } }, ["company"],
      "JSON: {notes, summary, company, days, largeShareholdings[{date, holder, shares, sharesChange, pct, pctChange, url}], insiderOwnership[{date, person, positionKo, shares, sharesChange, pct, url}], qa, sha256}"],
    ["korea-financials", "Korea Financials", 0.2, "Financial statements of a Korean listed company from DART XBRL in English: balance sheet, income statement, cash flow, with key metrics (revenue, operating income, net income, assets, equity) for current and prior period. Annual, half-year or quarter; consolidated or separate. Deterministic, no LLM. sha256.",
      { company: { type: "string" }, year: { type: "integer", minimum: 2015, description: "Fiscal year (default last year)" }, period: { type: "string", enum: ["annual", "h1", "q1", "q3"] }, basis: { type: "string", enum: ["consolidated", "separate"] }, full: { type: "boolean", description: "Include statement of changes in equity" } }, ["company"],
      "JSON: {notes, summary, company, fiscalYear, period, basis, currency, keyMetrics{revenue, operatingIncome, netIncome, totalAssets, totalLiabilities, totalEquity, operatingCashFlow}, statements{balance_sheet[], income_statement[], cash_flow[]}, url, qa, sha256}"],
  ].map(([service, name, priceUsdc, description, properties, required, deliverable]) => ({
    service, name, status: "needs-terms", priceUsdc, slaMinutes: 5,
    keywords: ["korea", "korean stocks", "dart", "korean company filings", "kospi", "kosdaq", "disclosure", "financial statements", "insider trading", "samsung"],
    rationale: "2026-12-20 ACP 검색: 미국 SEC 공시 판매자 다수, 한국 DART 영문 구조화 판매자 0곳. Blockchain IQ식 공공데이터 재가공·계단식 가격",
    description, requirements: { type: "object", properties, required }, deliverable,
  })),
  {
    service: "price-feed-check",
    name: "Price Feed Check",
    status: "ready",
    priceUsdc: 0.01,
    slaMinutes: 5,
    keywords: ["price feed", "price check", "stale price", "outlier", "oracle check", "ohlc", "candle check", "market data qa", "decimal error", "cross-source", "data quality", "feed monitor"],
    rationale: "2026-12-24 스프린트: 시세 데이터 검증 공급 47개(레이더)는 대부분 '조회'형. 다른 에이전트·오라클에서 받은 시세를 쓰기 전에 거르는 검수 단계(출처 간 이탈·자릿수 오류·오래된 값·OHLC 일관성·누락 봉·멈춘 시세)는 결정적 반복 호출형. 시세 조회·매매 신호 없음(승인 불필요). 1/12 블로그(ETF 보수·괴리율) 연결. 사용량 우선 0.01",
    description: "Use before an agent acts on prices it got from APIs, oracles or other agents. Send quotes (symbol, source, price, time) or OHLC bars as JSON/CSV -> PASS/REVIEW/FAIL per symbol with reasons: cross-source outliers vs median, decimal/unit errors (10x, 100x), stale or future timestamps, single-source and conflicting duplicates; for bars: high/low consistency, negative volume, gaps, jumps, frozen feed, late last bar. CSV. Deterministic, no data fetched, sha256. Data QA only, not a trading signal.",
    requirements: { type: "object", properties: { prices: { description: "Quotes [{symbol, source, price, time}] or OHLC bars [{time, open, high, low, close, volume, symbol?}] as JSON array, CSV or JSON string. Aliases: ticker/pair, exchange/provider, last/rate, timestamp/ts, o/h/l/c." }, asOf: { type: "string", description: "Optional current time (ISO) for freshness; default = latest timestamp in data" }, options: { type: "object", description: "Optional {maxAgeMinutes:15, maxDeviationPct:2, maxJumpPct:20, frozenBars:5, gapFactor:1.5}" } }, required: ["prices"] },
    deliverable: "JSON: {summary{mode, rows, symbols, pass, review, fail, errors, warnings, asOf, thresholds}, symbols[{symbol, verdict, score, sources|bars, reference, spreadPct, latest}], issues[{row, symbol, source, severity, check, message}], output{csv}, notes, qa, sha256}",
  },
  {
    service: "explorer-export",
    name: "Explorer Export",
    status: "ready",
    priceUsdc: 0.02,
    slaMinutes: 5,
    keywords: ["etherscan csv", "basescan export", "solscan export", "block explorer", "wallet history", "transaction export", "token transfers", "gas fees", "swap detection", "crypto ledger", "on-chain records", "trade log"],
    rationale: "2026-12-31 스프린트: 레이더 1순위 온체인 데이터 정리(70)·거래기록(67), backlog nextBuild. 탐색기 CSV는 거래소 내보내기와 열이 달라 Trade Log 앞 단계 정리가 반복 수요. 체인 조회·세금 계산 없음(승인 불필요). 사용량 우선 0.02",
    description: "Use before a PnL, bookkeeping or tax-prep step on a wallet. Send an Etherscan/Basescan/Solscan CSV (normal txs and/or token transfers) -> returns one clean ledger: in/out/self, failed txs, one gas-fee row per tx, duplicates removed, swaps grouped per tx, per-asset in/out/net, plus swap rows ready for Trade Log & PnL. JSON + CSV. Deterministic, no chain data fetched, sha256.",
    requirements: { type: "object", properties: { explorer: { description: "Block explorer export as CSV text or JSON array (Txhash/Transaction Hash, From, To, Value or Value_IN/Value_OUT, TokenSymbol, TxnFee, Status...)" }, address: { type: "string", description: "Optional wallet address; default = the address in most rows" }, options: { type: "object", description: "Optional {nativeSymbol:'ETH'}" } }, required: ["explorer"] },
    deliverable: "JSON: {summary{rows, ledgerRows, transactions, swaps, failed, feeTransactions, duplicatesRemoved, address, addressSource, nativeSymbol}, perAsset[{asset, in, out, fees, net}], swaps[], tradeLog[], ledger[{time, hash, kind, asset, amount, counterparty}], issues[], output{csv}, notes, qa, sha256}",
  },
  { service: "xlsx-convert", name: "Excel Converter", status: "needs-engine", keywords: ["xlsx", "excel", "spreadsheet"], priceUsdc: 0.25 },
  // ---- 2026-12-09 OriginalLock (AI 이미지 원본 보존) — 호스팅·출시 승인 전 자동 출시 금지 ----
  ...OL_CATALOG,
];

/** 프리셋 적용: 프리셋 값이 기본, 구매자 요청이 일부 덮어씀 (operations는 프리셋 → 요청 순) */
export function applyPreset(req, preset = {}) {
  const out = { ...req };
  if (preset.options) out.options = { ...preset.options, ...(req.options || {}) };
  if (preset.outputFormat && !req.outputFormat) out.outputFormat = preset.outputFormat;
  if (preset.operations) out.operations = [...preset.operations, ...(Array.isArray(req.operations) ? req.operations : [])];
  return out;
}

/** 오퍼링 등록용 형식으로 변환 */
export function toOffering(c) {
  return { service: c.service, engine: c.engine, preset: c.preset, name: c.name, description: c.description, priceUsdc: c.priceUsdc, basePriceUsdc: c.priceUsdc, slaMinutes: c.slaMinutes, requirements: c.requirements, deliverable: c.deliverable, version: c.version || "1.0.0", ...(c.changeType ? { changeType: c.changeType } : {}) };
}
