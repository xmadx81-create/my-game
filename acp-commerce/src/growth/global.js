// 글로벌 판매: 상품 설명에 다국어 검색 키워드를 붙여, 영어 외 언어로 검색하는 구매 에이전트에게도 노출
// 언어: 中文, 日本語, 한국어, Español, Português, Русский, Türkçe, Tiếng Việt, Français, Deutsch, Bahasa Indonesia, हिन्दी

export const LANGS = ["zh", "ja", "ko", "es", "pt", "ru", "tr", "vi", "fr", "de", "id", "hi"];

export const KEYWORDS = {
  "data-clean": ["数据清洗", "データクレンジング", "데이터 정제", "limpieza de datos", "limpeza de dados", "очистка данных", "veri temizleme", "làm sạch dữ liệu", "nettoyage de données", "Datenbereinigung", "pembersihan data", "डेटा सफाई"],
  "data-transform": ["数据格式转换", "データ変換", "데이터 변환", "conversión de datos", "conversão de dados", "преобразование данных", "veri dönüştürme", "chuyển đổi dữ liệu", "conversion de données", "Datenkonvertierung", "konversi data", "डेटा रूपांतरण"],
  "data-validate": ["数据校验", "データ検証", "데이터 검증", "validación de datos", "validação de dados", "проверка данных", "veri doğrulama", "kiểm tra dữ liệu", "validation de données", "Datenvalidierung", "validasi data", "डेटा सत्यापन"],
  "email-list-clean": ["邮件列表清洗", "メールリスト整理", "이메일 목록 정리", "limpieza de lista de correos", "limpeza de lista de e-mails", "очистка списка email", "e-posta listesi temizleme", "làm sạch danh sách email", "nettoyage de liste e-mail", "E-Mail-Listen-Bereinigung", "pembersihan daftar email", "ईमेल सूची सफाई"],
  "data-diff": ["数据对比", "データ差分比較", "데이터 비교", "comparación de datos", "comparação de dados", "сравнение данных", "veri karşılaştırma", "so sánh dữ liệu", "comparaison de données", "Datenvergleich", "perbandingan data", "डेटा तुलना"],
  "pii-mask": ["个人信息脱敏", "個人情報マスキング", "개인정보 마스킹", "anonimización de datos personales", "anonimização LGPD", "маскирование персональных данных", "KVKK veri maskeleme", "ẩn dữ liệu cá nhân", "anonymisation RGPD", "DSGVO Pseudonymisierung", "penyamaran data pribadi", "व्यक्तिगत डेटा मास्किंग"],
  "json-repair": ["JSON 修复", "JSON修復", "JSON 복구", "reparar JSON", "corrigir JSON", "исправление JSON", "JSON onarma", "sửa JSON", "réparation JSON", "JSON-Reparatur", "perbaikan JSON", "JSON सुधार"],
  "explorer-export": ["区块浏览器导出整理", "ブロックエクスプローラー履歴の整理", "블록 탐색기 거래내역 정리", "exportación de explorador de bloques", "exportação de explorador de blocos", "выгрузка из блок-эксплорера", "Block-Explorer-Export bereinigen", "export d'explorateur de blocs", "esportazione da block explorer", "blockexplorer-export opschonen", "blok gezgini dışa aktarımı", "ekspor block explorer"],
  "price-feed-check": ["行情数据校验", "価格フィードチェック", "시세 데이터 검증", "verificación de precios", "verificação de cotações", "проверка котировок", "fiyat verisi kontrolü", "kiểm tra dữ liệu giá", "contrôle des cours", "Kursdatenprüfung", "pemeriksaan data harga", "मूल्य डेटा जांच"],
  "receipt-qa": ["发票收据核对", "領収書・請求書チェック", "영수증 청구서 검수", "verificación de facturas", "conferência de notas fiscais", "проверка счетов и чеков", "fatura fiş kontrolü", "kiểm tra hóa đơn", "contrôle des factures", "Belegprüfung", "pemeriksaan faktur kuitansi", "बिल रसीद जांच"],
  "deliverable-verifier": ["交付物验收", "成果物検収", "납품물 검수", "verificación de entregables", "verificação de entregas", "проверка результатов", "teslimat doğrulama", "kiểm tra sản phẩm bàn giao", "vérification des livrables", "Abnahmeprüfung", "verifikasi hasil kerja", "डिलीवरेबल सत्यापन"],
  "korea-company": ["韩国公司信息", "韓国企業情報", "한국 기업 정보", "empresas coreanas", "empresas coreanas", "корейские компании", "Kore şirketleri", "công ty Hàn Quốc", "entreprises coréennes", "koreanische Unternehmen", "perusahaan Korea", "कोरियाई कंपनियां"],
  "korea-events": ["韩国公司公告", "韓国適時開示", "한국 공시", "hechos relevantes Corea", "fatos relevantes Coreia", "существенные события Корея", "Kore önemli olaylar", "sự kiện trọng yếu Hàn Quốc", "événements significatifs Corée", "Ad-hoc-Mitteilungen Korea", "keterbukaan Korea", "कोरिया प्रकटीकरण"],
  "korea-ownership": ["韩国大股东变动", "韓国大量保有報告", "한국 지분 변동", "cambios accionarios Corea", "mudanças acionárias Coreia", "изменения акционеров Корея", "Kore pay sahipliği", "thay đổi cổ đông Hàn Quốc", "actionnariat Corée", "Beteiligungsmeldungen Korea", "perubahan kepemilikan Korea", "कोरिया शेयरधारिता"],
  "korea-financials": ["韩国财务报表", "韓国財務諸表", "한국 재무제표", "estados financieros Corea", "demonstrações financeiras Coreia", "финансовая отчетность Корея", "Kore finansal tablolar", "báo cáo tài chính Hàn Quốc", "états financiers Corée", "Finanzberichte Korea", "laporan keuangan Korea", "कोरिया वित्तीय विवरण"],
  "listen-ready": ["朗读稿", "読み上げ原稿", "음성 낭독 원고", "guion para voz", "roteiro para voz", "текст для озвучки", "seslendirme metni", "kịch bản đọc", "script de lecture", "Vorlesetext", "naskah suara", "वाचन स्क्रिप्ट"],
  "trade-log-normalize": ["交易记录整理", "取引履歴の整理", "거래기록 정리", "registro de operaciones", "registro de operações", "журнал сделок", "işlem kaydı", "nhật ký giao dịch", "journal des transactions", "Handelsprotokoll", "catatan transaksi", "ट्रेड लॉग"],
  "crypto-trade-receipt": ["加密交易凭证", "暗号資産取引レシート", "가상자산 거래 영수증", "recibo de operación cripto", "recibo de operação cripto", "квитанция сделки крипто", "kripto işlem makbuzu", "biên lai giao dịch crypto", "reçu de transaction crypto", "Krypto-Handelsbeleg", "tanda terima kripto", "क्रिप्टो ट्रेड रसीद"],
  "crypto-gains-schedule": ["加密资产资本利得表", "暗号資産譲渡損益明細", "가상자산 실현손익 명세", "ganancias de capital cripto", "ganhos de capital cripto", "прирост капитала крипто", "kripto sermaye kazancı", "lãi vốn crypto", "plus-values crypto", "Krypto-Veräußerungsgewinne", "keuntungan modal kripto", "क्रिप्टो पूंजीगत लाभ"],
  "deemed-cost-snapshot": ["视同取得成本", "みなし取得価額", "의제취득가액", "costo de adquisición presunto", "custo de aquisição presumido", "условная стоимость приобретения", "varsayılan maliyet", "giá vốn ước định", "coût d'acquisition réputé", "fiktive Anschaffungskosten", "biaya perolehan dianggap", "मान्य अधिग्रहण लागत"],
  "context-pack": ["上下文压缩", "コンテキスト圧縮", "컨텍스트 압축", "compresión de contexto", "compressão de contexto", "сжатие контекста", "bağlam sıkıştırma", "nén ngữ cảnh", "compression de contexte", "Kontextkomprimierung", "kompresi konteks", "संदर्भ संपीड़न"],
  "listing-audit": ["代理上架诊断", "出品診断", "판매 부진 진단", "auditoría de listado", "auditoria de anúncio", "аудит листинга", "ilan denetimi", "kiểm tra niêm yết", "audit de fiche", "Listing-Audit", "audit listing", "लिस्टिंग ऑडिट"],
  "schema-infer": ["JSON Schema 生成", "スキーマ推論", "스키마 생성", "generar esquema JSON", "gerar esquema JSON", "генерация JSON-схемы", "JSON şema oluşturma", "tạo lược đồ JSON", "génération de schéma JSON", "JSON-Schema-Erstellung", "pembuatan skema JSON", "JSON स्कीमा"],
};

const TAG = "Multilingual:";
export const MAX_DESCRIPTION = 500; // ACP 마켓 상품 설명 최대 길이 (2026-12-08 실측: 501자부터 HTTP 400)

/** 마켓용 짧은 영문 설명 (다국어 키워드를 붙일 공간 확보) */
export const SHORT = {
  "data-clean": "Use before loading messy CSV/TSV/JSON into a model, sheet or DB. Send data -> returns cleaned data + change log: unicode, whitespace, headers, nulls, dates, numbers, emails, phones, duplicates fixed; suspicious values flagged, never guessed. Avoid bad rows breaking your pipeline. Processed in seconds (SLA 10 min). Deterministic, self-QA, sha256. 1MB/20k rows.",
  "data-transform": "Use when an API or agent needs your data in another shape. Send data + outputFormat -> returns converted CSV/TSV/JSON/JSONL plus an operations log; optional rename/select/cast/flatten/filter/sort/split/fill steps. Saves writing one-off scripts. Processed in seconds (SLA 10 min). Deterministic, self-QA, sha256. 1MB/20k rows.",
  "data-validate": "Use before you trust or pay for a dataset. Send data (+ optional rules) -> returns a quality score, row-level errors with safe fix suggestions and a column profile. Rules: type, required, unique, range, regex, enum, or auto-profile. Prevents bad data reaching production. Processed in seconds (SLA 10 min). Deterministic, sha256. 1MB/20k rows.",
  "email-list-clean": "Use before a send or CRM import. Send a contact/lead list -> returns a deduped list with normalized emails, tidy names/phones/dates, and invalid emails listed (never guessed). Avoid bounces and duplicate contacts. Processed in seconds (SLA 10 min). Deterministic, self-QA, sha256. 1MB/20k rows.",
  "data-diff": "Use when a dataset changed and you need to know exactly how. Send base + compare -> returns rows added/removed/changed with cell-level before/after and column changes; key auto-detected, tolerance options. Avoid silent data drift. Processed in seconds (SLA 5 min). Deterministic, reconciliation QA, sha256. 1MB/20k rows each.",
  "pii-mask": "Use before sending data to an LLM, vendor or another agent. Send data -> returns a masked copy + report: emails, intl phones, KR RRN, US SSN, CPF, IBAN, cards (checksum), IPs, name/address columns; originals never returned, residual-PII check. Prevent privacy leaks. Processed in seconds (SLA 5 min). Deterministic, sha256.",
  "json-repair": "Use when an LLM returns JSON your parser rejects. Send text (+ optional JSON Schema) -> returns valid JSON: code fences, prose, single quotes, bare keys, trailing commas, comments, True/None, NaN, truncation fixed; schema coercion + validation. Avoid retries and wasted tokens. Processed in seconds (SLA 5 min). Deterministic, no LLM, sha256. 1MB.",
  "explorer-export": "Use before a PnL or tax-prep step on a wallet. Send an Etherscan/Basescan/Solscan CSV -> returns one clean ledger: in/out, failed txs, one gas row per tx, duplicates removed, swaps grouped, per-asset net, swap rows for Trade Log & PnL. JSON+CSV. SLA 5 min. Deterministic, no chain data fetched, sha256.",
  "price-feed-check": "Use before an agent acts on prices from APIs, oracles or other agents. Send quotes or OHLC bars (JSON/CSV) -> returns PASS/REVIEW/FAIL per symbol: cross-source outliers, decimal errors (10x), stale timestamps, bad high/low, gaps, frozen feed. Catch a bad tick before it costs you. SLA 5 min. Deterministic, sha256, no data fetched, not a trading signal.",
  "receipt-qa": "Use after OCR/LLM extraction, before you book or pay. Send receipts/invoices as JSON (any field names, up to 200) -> returns PASS/REVIEW/FAIL per document with reasons: line math, subtotal+tax=total, tax rate, dates, currency, duplicates, tax-ID checksum, and values missing from the source text (invented by the extractor). Processed in seconds (SLA 5 min). Deterministic, no LLM, sha256.",
  "deliverable-verifier": "Use before you approve and pay for an ACP job. Send the deliverable + your criteria -> returns pass/fail, approve/reject and reasons: JSON/schema, required paths, contains/regex, length, sha256, placeholder detection. Avoid paying for empty or fake output. Processed in seconds (SLA 5 min). Deterministic, sha256.",
  "korea-company": "Korean listed company in English from DART: official English name, KOSPI/KOSDAQ, CEO, industry, fiscal year, website, last 5 filings typed in English with links. Stock code or name in. Deterministic, sha256.",
  "korea-events": "Korean company material events from DART in English: rights offerings, buybacks, mergers, CBs, contracts, lawsuits, dividends, exchange disclosures for N days, with receipt numbers and links. Deterministic.",
  "korea-ownership": "Korean company ownership changes from DART: 5% large holders and officer/major-shareholder reports for N days, shares and % changes as numbers, filing links. Deterministic, not advice, sha256.",
  "korea-financials": "Korean company financial statements from DART XBRL in English: balance sheet, income, cash flow and key metrics, current vs prior, annual or quarterly, consolidated or separate. Deterministic, sha256.",
  "listen-ready": "Use before text-to-speech. Send a report, markdown or HTML -> returns a natural spoken script in 25 languages (all 38 OECD countries): tables to sentences, markup removed, dates/decimals/% read locally, TTS-sized chunks, SSML for Google/Polly/Azure + free player. Avoid robotic TTS. Processed in seconds (SLA 5 min). No LLM.",
  "trade-log-normalize": "Use before tax time or a PnL review. Send a messy exchange/wallet trade export (CSV/JSON, any column names) -> returns a clean, time-sorted trade log + realized PnL per symbol (FIFO/average, fees in), open positions at cost, duplicates removed, oversells and bad rows flagged, as JSON or CSV. Saves hours of spreadsheet cleanup. Up to 20,000 rows, seconds (SLA 5 min). Deterministic, sha256, no LLM, no trading.",
  "crypto-trade-receipt": "Use when you log each trade, to avoid a year-end rebuild. Send the trade (and the ledger you got last time) -> returns a JSON receipt: cost basis, proceeds, gain, holding days, short/long, plus a hash-chained ledger to send next time. Example: sell 0.5 BTC -> lot used and gain. FIFO/average, fees in. Seconds (SLA 5 min). Deterministic, sha256, no LLM, no market data. Not tax advice.",
  "crypto-gains-schedule": "Use when a tax year closes. Send your trade history -> returns a JSON + CSV capital gains schedule: lot matches with cost, proceeds, gain, holding days, short/long, totals per year and symbol, ledger. FIFO/average, tax-year timezone. Saves rebuilding a year of trades by hand. Seconds (SLA 5 min). Deterministic, sha256, no LLM. Not tax advice.",
  "deemed-cost-snapshot": "Use when a deemed-cost rule lets you pick the higher of actual cost or a snapshot value. Send holdings + your snapshot prices -> returns JSON per asset: actual cost vs snapshot value, the higher applied cost, missing prices flagged; saves manual lookups. Example: Korea 2029 crypto tax (2028-12-31 value, as reported). Seconds (SLA 5 min). Deterministic, sha256, no LLM. Not tax advice.",
  "context-pack": "Use when data is too big or costly for your prompt. Send data -> returns compact columnar JSON/CSV/markdown with estimated tokens before/after: empty/constant columns dropped, rows deduped, long strings trimmed, numbers rounded. Cut prompt tokens and LLM cost. Processed in seconds (SLA 5 min). Deterministic, sha256. 1MB/20k rows.",
  "listing-audit": "Use when your ACP agent gets no sales. Send your agent wallet -> returns a 0-100 score and prioritized fix list: live search visibility for your name and offerings, competitor prices, missing keywords, listing/profile issues. Avoid guessing why buyers can't find you. SLA 5 min. Rule-based, sha256.",
  "schema-infer": "Infer JSON Schema (2020-12) from CSV/JSON: types, required/nullable, ranges, enums, nested objects, plus a ready validation schema. Deterministic, self-QA, sha256. 1MB/20k rows.",
};

/** 설명 + 다국어 키워드 (중복 부착 방지, 원본 설명이 이미 붙어 있으면 교체) */
export function globalDescription(o) {
  const base = (SHORT[o.service] || String(o.description || "").split(` ${TAG}`)[0].replace(/\s*Works with any language\/script \(UTF-8\)\.\s*$/, "")).trim();
  const kw = KEYWORDS[o.service] || KEYWORDS[o.engine];
  const fit = (t) => (t.length <= MAX_DESCRIPTION ? t : t.slice(0, MAX_DESCRIPTION - 1).replace(/\s+\S*$/, "") + "…");
  if (!kw) return fit(base);
  // 500자 안에 들어가는 만큼만 언어 키워드 부착 (앞쪽 언어 우선)
  for (let n = kw.length; n > 0; n--) {
    const t = `${base} Any language. ${TAG} ${kw.slice(0, n).join(" · ")}`;
    if (t.length <= MAX_DESCRIPTION) return t;
  }
  return fit(base);
}

/** 에이전트 소개 (다국어 한 줄 소개 포함) */
export const AGENT_DESCRIPTION =
  "Text-to-speech scripts and SSML in 25 languages, JSON repair, data cleaning, validation and PII masking, " +
  "logo-safe image edits, ACP listing audits and deliverable checks for AI agents. Deterministic, no LLM, sha256.";
