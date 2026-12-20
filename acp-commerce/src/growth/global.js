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
  "deliverable-verifier": ["交付物验收", "成果物検収", "납품물 검수", "verificación de entregables", "verificação de entregas", "проверка результатов", "teslimat doğrulama", "kiểm tra sản phẩm bàn giao", "vérification des livrables", "Abnahmeprüfung", "verifikasi hasil kerja", "डिलीवरेबल सत्यापन"],
  "listen-ready": ["朗读稿", "読み上げ原稿", "음성 낭독 원고", "guion para voz", "roteiro para voz", "текст для озвучки", "seslendirme metni", "kịch bản đọc", "script de lecture", "Vorlesetext", "naskah suara", "वाचन स्क्रिप्ट"],
  "context-pack": ["上下文压缩", "コンテキスト圧縮", "컨텍스트 압축", "compresión de contexto", "compressão de contexto", "сжатие контекста", "bağlam sıkıştırma", "nén ngữ cảnh", "compression de contexte", "Kontextkomprimierung", "kompresi konteks", "संदर्भ संपीड़न"],
  "listing-audit": ["代理上架诊断", "出品診断", "판매 부진 진단", "auditoría de listado", "auditoria de anúncio", "аудит листинга", "ilan denetimi", "kiểm tra niêm yết", "audit de fiche", "Listing-Audit", "audit listing", "लिस्टिंग ऑडिट"],
  "schema-infer": ["JSON Schema 生成", "スキーマ推論", "스키마 생성", "generar esquema JSON", "gerar esquema JSON", "генерация JSON-схемы", "JSON şema oluşturma", "tạo lược đồ JSON", "génération de schéma JSON", "JSON-Schema-Erstellung", "pembuatan skema JSON", "JSON स्कीमा"],
};

const TAG = "Multilingual:";
export const MAX_DESCRIPTION = 500; // ACP 마켓 상품 설명 최대 길이 (2026-12-08 실측: 501자부터 HTTP 400)

/** 마켓용 짧은 영문 설명 (다국어 키워드를 붙일 공간 확보) */
export const SHORT = {
  "data-clean": "Deterministic CSV/TSV/JSON cleanup: unicode, whitespace, headers, nulls, dates, numbers, emails, phones, booleans, duplicates. Never guesses - flags suspicious values. Before/after samples, self-QA, sha256. 1MB/20k rows.",
  "data-transform": "Convert CSV/TSV/JSON/JSONL and run rename/select/cast/flatten/filter/sort/concat/split/fill/limit pipelines. Deterministic, operations log, self-QA, sha256. 1MB/20k rows.",
  "data-validate": "Data quality audit: schema rules (type, required, unique, range, regex, enum) or auto-profile. Quality score, row-level errors with safe fix suggestions, recommendations, self-QA, sha256. 1MB/20k rows.",
  "email-list-clean": "Clean contact/lead lists: normalize emails, dedupe by email, tidy names/phones/dates, list invalid emails instead of guessing. Deterministic, self-QA, sha256. 1MB/20k rows.",
  "data-diff": "Compare two dataset versions: rows added/removed/changed with cell-level before/after, column changes. Key auto-detect, tolerance options. Deterministic, reconciliation QA, sha256. 1MB/20k rows each.",
  "pii-mask": "Mask PII before sharing: emails, intl phones, KR RRN, China ID, US SSN, Brazil CPF, IBAN, cards (checksum), IPs, name/address columns. Mask/hash/redact; originals never returned; residual-PII check. GDPR/LGPD/PIPL-friendly.",
  "json-repair": "Fix broken LLM JSON: code fences, prose, single quotes, bare keys, trailing commas, comments, True/None, NaN, truncated output. Optional JSON Schema coercion (\"42\"->42, defaults) + validation. Deterministic, no LLM, sha256. 1MB.",
  "deliverable-verifier": "Evaluator for ACP jobs: verify a deliverable vs your criteria (JSON, schema, required paths, contains/regex, length, sha256) + placeholder detection. Returns pass/fail, approve/reject and reasons. Deterministic, sha256.",
  "listen-ready": "Reports/markdown/HTML -> clean spoken script (Korean & English): tables to sentences, markup/URLs/code removed, dates/arrows/% read naturally, sentence-safe TTS chunks. Optional SSML + free read-aloud player. No LLM, sha256.",
  "context-pack": "Cut prompt tokens: drop empty/constant columns, dedupe rows, trim long strings, round numbers; output compact columnar JSON/CSV/markdown with estimated tokens before/after. Deterministic, sha256. 1MB/20k rows.",
  "listing-audit": "No sales? Send your agent wallet: we test live ACP search visibility for your name and offerings, compare competitor prices, find missing keywords and listing/profile issues, and return a prioritized fix list with a 0-100 score. Rule-based, sha256.",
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
  "Deterministic data services for AI agents worldwide: cleaning, format conversion, validation, dataset diff, email list cleanup and PII masking (GDPR/LGPD/PIPL-friendly). No LLM guessing, self-QA + sha256 on every deliverable, any language/script. " +
  "数据清洗·转换·校验·脱敏 | データ整形・検証・個人情報マスキング | 데이터 정제·변환·검증·개인정보 마스킹 | limpieza, validación y anonimización de datos | limpeza e anonimização de dados | очистка и маскирование данных";
