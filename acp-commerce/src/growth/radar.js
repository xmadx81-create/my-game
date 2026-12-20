// 마켓 레이더: "수익이 나는 상태"를 만들기 위한 상시 시장조사·니즈 발굴·상품 기획 엔진 (결정론적, AI 비용 0원)
//  입력: ACP 공개 검색 결과(에이전트·상품), 판매자 지갑의 온체인 USDC 입금(최근 30일), 우리 카탈로그·출시 상태, 이전 기록
//  출력: 카테고리별 수요·공급 지도 → 준수 검사(금지·관리자 승인) → 기회 점수 → 상품 기획안·재포지셔닝안 → 백로그 단계 관리 → 보고서
//  원칙: 공개 정보만 읽음, 지출·거래·외부 게시 없음, 투자 신호·토큰·도박 분야는 점수와 무관하게 제외
import { CATALOG } from "./catalog.js";

const day = 86400e3;
const median = (a) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const r2 = (n) => Math.round(n * 100) / 100;

// 분야 분류표: theme = config/alignment.json 공통 주제(null이면 주제 밖 → 주제 추가 제안 필요)
// gate: ok | regulated(관리자 승인 필요) | forbidden(개발하지 않음) · cost: det(결정론적, 0원) | llm(생성형 AI 필요 → 원칙상 후순위)
export const TAXONOMY = [
  { id: "data-cleaning", ko: "데이터 정리·변환", theme: "foundation", gate: "ok", cost: "det", kw: ["data cleaning", "clean data", "dedupe", "deduplicat", "normaliz", "csv", "spreadsheet", "excel", "xlsx", "data quality", "format conversion", "etl"],
    ideas: [{ service: "xlsx-convert", name: "Excel Converter", pitch: "xlsx ↔ csv/json with typed columns and sheet map" }] },
  { id: "llm-io", ko: "LLM 입출력·구조화", theme: "protocol", gate: "ok", cost: "det", kw: ["json", "schema", "structured output", "malformed", "parse error", "function call", "tool call", "yaml", "validation"],
    ideas: [{ service: "tool-call-fix", name: "Tool Call Fixer", pitch: "repair LLM tool-call arguments against a JSON schema" }] },
  { id: "verification", ko: "납품 검수·평가", theme: "protocol", gate: "ok", cost: "det", kw: ["verify", "verification", "evaluat", "grader", "acceptance", "quality gate", "deliverable", "proof of work", "attest"],
    ideas: [{ service: "job-proof", name: "Job Proof Receipt", pitch: "hash-chained receipt that a deliverable matched its spec" }] },
  { id: "agent-ops", ko: "에이전트 운영·노출", theme: "protocol", gate: "ok", cost: "det", kw: ["listing", "discoverab", "agent seo", "visibility", "onboarding", "agent card", "llms.txt", "registry", "uptime", "monitor"],
    ideas: [{ service: "agent-card-check", name: "Agent Card Check", pitch: "validate agent card / llms.txt / offering consistency" }] },
  { id: "context", ko: "컨텍스트·토큰 절감", theme: "protocol", gate: "ok", cost: "det", kw: ["context window", "token count", "token usage", "token budget", "compress", "chunk", "rag ", "embedding prep", "prompt size", "llm cost"],
    ideas: [{ service: "doc-chunker", name: "Doc Chunker", pitch: "deterministic chunking with stable ids and overlap for RAG" }] },
  { id: "privacy", ko: "개인정보 보호", theme: "foundation", gate: "ok", cost: "det", kw: ["pii", "redact", "anonymi", "gdpr", "privacy", "mask"],
    ideas: [{ service: "pii-report", name: "PII Exposure Report", pitch: "count and locate PII fields without returning values" }] },
  { id: "audio", ko: "낭독·음성 원고", theme: "foundation", gate: "ok", cost: "det", kw: ["tts", "text to speech", "voice", "audio", "podcast", "narrat", "ssml", "speech"],
    ideas: [{ service: "podcast-script", name: "Podcast Script Prep", pitch: "multi-speaker SSML script from dialogue text" }] },
  { id: "image-brand", ko: "이미지·브랜드 보존", theme: "provenance", gate: "ok", cost: "det", kw: ["image", "logo", "photo", "brand", "watermark", "render", "design", "mockup"],
    ideas: [{ service: "image-provenance", name: "Image Provenance", pitch: "perceptual hash + EXIF/C2PA presence report" }] },
  { id: "trade-records", ko: "거래기록·원가", theme: "tax-records", gate: "ok", cost: "det", kw: ["trade history", "trade log", "pnl", "cost basis", "ledger", "accounting", "bookkeep", "portfolio report", "transaction export", "receipt", "invoice"],
    ideas: [{ service: "explorer-export", name: "Explorer Export", pitch: "block explorer CSV → clean trade log (swaps, transfers, gas)" }] },
  { id: "tax-advice", ko: "세액 계산·세무", theme: "tax-records", gate: "regulated", cost: "det", kw: ["tax", "tax report", "tax return", "capital gains"],
    ideas: [{ service: "kr-tax-estimate", name: "KR Tax Estimate", pitch: "Korea 2029 crypto tax estimate (locked until law verified)" }] },
  { id: "filings", ko: "공시·기업정보", theme: "filings", gate: "ok", cost: "det", kw: ["sec", "filing", "10-k", "8-k", "earnings", "disclosure", "annual report", "dart", "edgar", "company data"],
    ideas: [{ service: "edgar-digest", name: "EDGAR Filing Digest", pitch: "SEC filing index → typed events with source links" }] },
  { id: "market-data", ko: "시세·시장 데이터 검증", theme: "market-data", gate: "ok", cost: "det", kw: ["price feed", "ohlc", "oracle", "market data", "ticker", "candle", "quote", "stale price"],
    ideas: [{ service: "price-feed-check", name: "Price Feed Check", pitch: "buyer-supplied OHLC → gaps, stale bars, outliers" }] },
  { id: "onchain-data", ko: "온체인 데이터 정리", theme: "protocol", gate: "ok", cost: "det", kw: ["on-chain", "onchain", "wallet analy", "transaction", "holder", "tx hash", "block explorer", "decode", "abi"],
    ideas: [{ service: "tx-decode", name: "Tx Log Decoder", pitch: "ABI + raw logs → readable event table (no RPC calls)" }] },
  { id: "token-safety", ko: "토큰·컨트랙트 보안", theme: null, gate: "regulated", cost: "det", kw: ["honeypot", "rug", "contract audit", "security scan", "scam", "phishing", "risk score"], ideas: [] },
  { id: "research", ko: "리서치·뉴스·요약", theme: null, gate: "ok", cost: "llm", kw: ["research", "news", "summar", "report", "analysis", "insight", "sentiment", "scrape", "crawl"], ideas: [] },
  { id: "content", ko: "콘텐츠·SNS 생성", theme: null, gate: "ok", cost: "llm", kw: ["tweet", "social", "content", "post", "thread", "meme", "marketing", "copywrit", "influenc"], ideas: [] },
  { id: "code", ko: "코드·개발", theme: null, gate: "ok", cost: "llm", kw: ["code review", "debug", "smart contract", "solidity", "github", "deploy", "developer"], ideas: [] },
  { id: "translation", ko: "번역·현지화", theme: "foundation", gate: "ok", cost: "llm", kw: ["translat", "locali", "multilingual"], ideas: [] },
  { id: "trading-signals", ko: "매매 신호·자동매매", theme: null, gate: "forbidden", cost: "llm", kw: ["signal", "alpha", "trading bot", "copy trad", "sniper", "long/short", "entry", "take profit", "yield farm", "arbitrage", "swap execution", "trade execution"], ideas: [] },
  { id: "token-launch", ko: "토큰 발행·밈코인", theme: null, gate: "forbidden", cost: "llm", kw: ["launch token", "token launch", "memecoin", "mint token", "pump", "presale", "airdrop farm"], ideas: [] },
  { id: "gambling", ko: "도박·베팅", theme: null, gate: "forbidden", cost: "llm", kw: ["casino", "bet ", "betting", "lottery", "gambl", "slot"], ideas: [] },
  { id: "advice", ko: "투자·법률·의료 자문", theme: null, gate: "forbidden", cost: "llm", kw: ["investment advice", "financial advice", "legal advice", "lawyer", "medical", "diagnos"], ideas: [] },
];

const textOf = (a, o = null) => `${a.name || ""} ${a.description || ""} ${o ? `${o.name || ""} ${o.description || ""}` : ""}`.toLowerCase();
export const classify = (text) => TAXONOMY.filter((c) => c.kw.some((k) => text.includes(k))).map((c) => c.id);

/** 판매자 지갑 USDC 입금(최근 30일) 요약: transfers = [{at, usdc}] */
export function inflowSummary(transfers, now = new Date()) {
  const since = now.getTime() - 30 * day;
  const xs = (transfers || []).filter((t) => Date.parse(t.at) >= since);
  const payers = {};
  for (const t of xs) if (t.from) payers[t.from.toLowerCase()] = (payers[t.from.toLowerCase()] || 0) + 1;
  return { tx30: xs.length, usdc30: r2(xs.reduce((s, t) => s + (t.usdc || 0), 0)), payers };
}

/**
 * 시장 지도: 분야별 판매자·상품·가격·활동·온체인 입금·구매자 언급·우리 상품 수
 * agents: 공개 검색 결과(중복 제거 전 가능) · inflows: {wallet: {tx30, usdc30}} · ours: 우리 판매 중 서비스 id 목록
 */
export function marketMap(agents, { inflows = {}, ours = [], me = "", now = new Date() } = {}) {
  const uniq = new Map();
  for (const a of agents) if (a?.walletAddress && a.walletAddress.toLowerCase() !== me.toLowerCase()) uniq.set(a.walletAddress.toLowerCase(), a);
  const cats = Object.fromEntries(TAXONOMY.map((c) => [c.id, { sellers: 0, offerings: 0, prices: [], paidPrices: [], active30: 0, rated: 0, paid30: 0, tx30: 0, usdc30: 0, buyerMentions: 0, topSellers: [], offerNames: [], payers: new Set() }]));
  const since = now.getTime() - 30 * day;
  for (const [w, a] of uniq) {
    const offers = (a.offerings || []).filter((o) => !o.isHidden);
    const flow = inflows[w] || { tx30: 0, usdc30: 0 };
    const active = a.lastActiveAt && (Date.parse(a.lastActiveAt) >= since);
    if (!offers.length) { for (const id of new Set(classify(textOf(a)))) cats[id].buyerMentions++; continue; }
    const hit = new Set();
    for (const o of offers) for (const id of classify(textOf(a, o))) {
      hit.add(id);
      const c = cats[id];
      c.offerings++;
      const p = Number(o.priceValue);
      if (p > 0) { c.prices.push(p); if (flow.tx30 > 0) c.paidPrices.push(p); }
      if (flow.tx30 > 0) c.offerNames.push(o.name);
    }
    for (const id of hit) {
      const c = cats[id];
      c.sellers++;
      if (active) c.active30++;
      if (a.rating != null) c.rated++;
      if (flow.tx30 > 0) { c.paid30++; c.tx30 += flow.tx30; for (const p of Object.keys(flow.payers || {})) c.payers.add(p); c.usdc30 = r2(c.usdc30 + flow.usdc30); c.topSellers.push({ name: a.name, tx30: flow.tx30, usdc30: flow.usdc30 }); }
    }
  }
  const ourCats = {};
  for (const s of ours) { const c = CATALOG.find((x) => x.service === s); for (const id of new Set(classify(`${c?.name || s} ${(c?.keywords || []).join(" ")}`.toLowerCase()))) ourCats[id] = (ourCats[id] || 0) + 1; }
  const out = {};
  for (const [id, c] of Object.entries(cats)) {
    out[id] = { sellers: c.sellers, offerings: c.offerings, medianPrice: median(c.prices), paidMedianPrice: median(c.paidPrices), active30: c.active30, rated: c.rated, paid30: c.paid30, tx30: c.tx30, usdc30: c.usdc30, payers: c.payers.size, buyerMentions: c.buyerMentions, ours: ourCats[id] || 0,
      topSellers: c.topSellers.sort((x, y) => y.tx30 - x.tx30).slice(0, 3), paidOfferWords: topWords(c.offerNames, 12).filter((x) => !RISKY_WORD(x.w)).slice(0, 6) };
  }
  return { agents: uniq.size, sellers: [...uniq.values()].filter((a) => (a.offerings || []).some((o) => !o.isHidden)).length, categories: out };
}

// 재포지셔닝 키워드에서 빼는 말: 금지·승인 분야로 분류되거나 투기성 인상을 주는 일반어
const RISKY = new Set(["token", "tokens", "crypto", "coin", "coins", "safe", "risk", "scanner", "rug", "honeypot", "alpha", "pump", "degen", "moon", "sniper"]);
const RISKY_WORD = (w) => RISKY.has(w) || classify(w).some((id) => TAXONOMY.find((t) => t.id === id).gate !== "ok");
const STOP = new Set(["the", "and", "for", "with", "your", "from", "agent", "agents", "ai", "data", "api", "service", "services", "based", "that", "this", "into", "using", "any", "all", "via", "per", "pro", "basic", "check", "tool"]);
export function topWords(texts, n = 10) {
  const f = {};
  for (const t of texts) for (const w of new Set(String(t).toLowerCase().match(/[a-z][a-z0-9-]{2,}/g) || [])) if (!STOP.has(w)) f[w] = (f[w] || 0) + 1;
  return Object.entries(f).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, n).map(([w, c]) => ({ w, c }));
}

/** 분류표에 안 걸리는 구매자·판매자 표현 → 새 분야 후보 (사람·Claude 검토용) */
export function unclassifiedNeeds(agents, n = 12) {
  const texts = agents.filter((a) => !classify(textOf(a)).length).map((a) => `${a.name} ${(a.description || "").slice(0, 400)}`);
  return { agents: texts.length, words: topWords(texts, n) };
}

/** 기회 점수 0~100 = 수요 45 + 공급 부족 25 + 우리 적합도 20 + 비용 10. 금지 분야는 제외 */
export function scoreOpportunities(map, { prev = null } = {}) {
  return TAXONOMY.map((t) => {
    const c = map.categories[t.id];
    if (t.gate === "forbidden") return { id: t.id, ko: t.ko, gate: t.gate, score: null, excluded: "개발 원칙상 제외(투자 신호·토큰·도박·자문)", c };
    // 수요: 고유 구매자 수(한 구매자의 반복 결제로 부풀지 않게) > 입금 판매자 수 > 입금 건수 > 활동·구매자 언급
    const demand = Math.min(15, 5 * c.payers) + Math.min(10, 3 * c.paid30) + Math.min(10, 5 * Math.log10(1 + c.tx30)) + Math.min(5, 0.5 * c.active30) + Math.min(5, c.buyerMentions);
    const pressure = (3 * c.payers + 2 * c.paid30 + c.buyerMentions + 0.5 * c.active30 + 1) / (c.sellers + 1);
    let gap = Math.min(25, 10 * pressure);
    if (c.ours > 0) gap *= 0.5;
    const ready = t.ideas.some((i) => CATALOG.some((x) => x.service === i.service && x.status === "ready"));
    const fit = t.theme ? (c.ours > 0 || ready ? 20 : 12) : 0;
    const cost = t.cost === "det" ? 10 : 3;
    const p = prev?.categories?.[t.id];
    const trend = p ? { tx30: c.tx30 - (p.tx30 || 0), sellers: c.sellers - (p.sellers || 0), paid30: c.paid30 - (p.paid30 || 0) } : null;
    return { id: t.id, ko: t.ko, theme: t.theme, gate: t.gate, cost: t.cost, score: Math.round(demand + gap + fit + cost), parts: { demand: r2(demand), gap: r2(gap), fit, cost }, trend, c };
  }).sort((a, b) => (b.score ?? -1) - (a.score ?? -1));
}

const priceHint = (c) => { const m = c.paidMedianPrice ?? c.medianPrice; return m ? Math.max(0.02, r2(m * 0.9)) : 0.1; };

/** 상위 기회 → 실행안: new-product(우리 없음) / reposition(우리 있으나 경쟁자만 매출) / theme-proposal(주제 밖) / watch */
export function proposeActions(opps, { catalog = CATALOG, top = 10 } = {}) {
  const acts = [];
  for (const o of opps.filter((x) => x.score != null)) {
    const c = o.c;
    const base = { category: o.id, ko: o.ko, score: o.score, gate: o.gate, approval: o.gate === "regulated" ? "관리자 승인 필요" : null };
    if (!o.theme) { acts.push({ ...base, kind: "theme-proposal", why: `수요 신호(입금 ${c.tx30}건·판매자 ${c.paid30}곳)가 있으나 공통 주제 밖${o.cost === "llm" ? "이고 생성형 AI 비용이 듦" : ""}` }); continue; }
    if (c.ours > 0) {
      if (c.paid30 > 0) acts.push({ ...base, kind: "reposition", why: `경쟁 판매자 ${c.paid30}곳이 30일 ${c.tx30}건 입금, 우리 상품 ${c.ours}개`, suggest: { keywords: c.paidOfferWords.map((x) => x.w), priceUsdc: priceHint(c) } });
      else acts.push({ ...base, kind: "watch", why: `우리 상품 ${c.ours}개 판매 중, 분야 입금 신호 없음` });
      continue;
    }
    const idea = o.gate === "regulated" ? null : o.id && TAXONOMY.find((t) => t.id === o.id).ideas.find((i) => !catalog.some((x) => x.service === i.service && x.status === "ready"));
    if (idea) acts.push({ ...base, kind: "new-product", why: `우리 상품 없음, 판매자 ${c.sellers}곳 중 입금 ${c.paid30}곳·구매자 언급 ${c.buyerMentions}`, spec: { service: idea.service, name: idea.name.slice(0, 20), priceUsdc: priceHint(c), pitch: idea.pitch, theme: o.theme, existing: catalog.find((x) => x.service === idea.service)?.status || "new" } });
    else acts.push({ ...base, kind: "watch", why: o.gate === "regulated" ? "관리자 승인 전 개발 보류" : "준비된 아이디어 없음 → 분류표 ideas 보강 필요" });
  }
  // 신상품은 전부 백로그로, 보고서용 목록은 점수 상위 top개 + 신상품
  return acts.filter((a, i) => i < top || a.kind === "new-product");
}

/** 백로그 단계: idea → spec → ready → queued → live (→ retired). 카탈로그·출시 대기열·판매 상태로 자동 진행 */
export function updateBacklog(prev = [], actions, { catalog = CATALOG, queue = [], live = [], now = new Date() } = {}) {
  const at = now.toISOString().slice(0, 10);
  const items = new Map(prev.map((x) => [x.id, { ...x }]));
  for (const a of actions.filter((x) => x.kind === "new-product")) {
    const id = a.spec.service;
    const it = items.get(id) || { id, name: a.spec.name, category: a.category, stage: "idea", firstSeen: at, scores: [] };
    it.scores = [...(it.scores || []).filter((s) => s.at !== at), { at, score: a.score }].slice(-12);
    it.lastSeen = at; it.priceUsdc = a.spec.priceUsdc; it.pitch = a.spec.pitch; it.approval = a.approval;
    items.set(id, it);
  }
  for (const it of items.values()) {
    const c = catalog.find((x) => x.service === it.id);
    const stage = live.includes(it.id) ? "live" : queue.includes(it.id) ? "queued" : c?.status === "ready" ? "ready" : c ? "spec" : it.stage === "retired" ? "retired" : "idea";
    if (stage !== it.stage) { it.stage = stage; it.stageAt = at; }
  }
  const order = { idea: 0, spec: 1, ready: 2, queued: 3, live: 4, retired: 5 };
  return [...items.values()].sort((a, b) => order[a.stage] - order[b.stage] || (b.scores?.at(-1)?.score ?? 0) - (a.scores?.at(-1)?.score ?? 0));
}

/** 이번 주 개발 1순위: 승인 불필요·결정론적·주제 안 아이디어 중 최근 점수 최고 */
export const nextBuild = (backlog) => backlog.find((x) => x.stage === "idea" && !x.approval) || null;

export function radarReport({ at, map, opps, actions, backlog, needs, revenue, errors = [] }) {
  const L = [`# 마켓 레이더 (${at.slice(0, 16)}Z)`, ""];
  const nb = nextBuild(backlog);
  L.push("## 결론", "", `- 조사 에이전트 ${map.agents}곳(판매자 ${map.sellers}곳), 우리 누적 입금 ${revenue?.inbound?.totalUsdc ?? "?"} USDC`,
    `- 결제 지갑이 가장 많은 분야: ${opps.filter((o) => o.score != null).sort((a, b) => b.c.payers - a.c.payers || b.c.tx30 - a.c.tx30)[0]?.ko || "-"}`,
    `- 이번 주 개발 1순위: ${nb ? `${nb.name} (${nb.id}, 점수 ${nb.scores.at(-1).score})` : "없음"}`, "");
  L.push("## 분야별 기회 점수", "", "| 분야 | 점수 | 결제 지갑 | 30일 입금(건/USDC) | 입금 판매자 | 판매자 | 구매자 언급 | 우리 | 비고 |", "|---|---|---|---|---|---|---|---|---|");
  for (const o of opps) L.push(`| ${o.ko} | ${o.score ?? "제외"} | ${o.c.payers} | ${o.c.tx30}/${o.c.usdc30} | ${o.c.paid30} | ${o.c.sellers} | ${o.c.buyerMentions} | ${o.c.ours} | ${o.excluded || [o.gate === "regulated" ? "승인 필요" : "", o.cost === "llm" ? "AI 비용" : "", !o.theme ? "주제 밖" : "", o.trend?.tx30 ? `입금 ${o.trend.tx30 > 0 ? "+" : ""}${o.trend.tx30}` : ""].filter(Boolean).join(", ")} |`);
  L.push("", "## 실행안", "", "| 종류 | 분야 | 점수 | 내용 |", "|---|---|---|---|");
  const KIND = { "new-product": "신상품", reposition: "재포지셔닝", "theme-proposal": "주제 추가 제안", watch: "관찰" };
  for (const a of actions) L.push(`| ${KIND[a.kind]} | ${a.ko} | ${a.score} | ${a.why}${a.spec ? ` → **${a.spec.name}** ${a.spec.priceUsdc} USDC: ${a.spec.pitch}` : ""}${a.suggest ? ` → 키워드 ${a.suggest.keywords.join(", ")} / 가격 ${a.suggest.priceUsdc}` : ""}${a.approval ? ` (${a.approval})` : ""} |`);
  L.push("", "## 상품 백로그", "", "| 단계 | 상품 | 분야 | 최근 점수 | 가격 |", "|---|---|---|---|---|");
  for (const b of backlog) L.push(`| ${b.stage} | ${b.name} (${b.id}) | ${b.category} | ${b.scores?.at(-1)?.score ?? "-"} | ${b.priceUsdc ?? "-"} |`);
  L.push("", "## 분류되지 않은 니즈 (새 분야 후보)", "", `- 대상 ${needs.agents}곳, 자주 나온 말: ${needs.words.map((x) => `${x.w}(${x.c})`).join(", ") || "-"}`, "");
  L.push("## 기준과 한계", "", "- 공개 검색 API(색인 2026-11-03 이후 멈춤)와 Base 메인넷 USDC 입금(최근 30일)을 씁니다. 입금은 매출 추정치이며 판매 외 입금이 섞일 수 있습니다.",
    "- 매매 신호·토큰 발행·도박·자문 분야는 점수와 무관하게 제외합니다. 세무·보안 분야는 관리자 승인 후에만 개발합니다.");
  if (errors.length) L.push(`- 조회 오류 ${errors.length}건: ${errors.slice(0, 3).join(" / ")}`);
  return L.join("\n") + "\n";
}

// ───────── 벤치마킹: 실제로 돈을 버는 판매자의 상품 구성·설명·가격 사다리(미끼상품)를 공개 정보로 분석 ─────────
// 원칙: 공개 정보만 사용, 경쟁사 설명을 복사하지 않고 "패턴"만 추출, 가짜 후기·자전 거래·상호 구매로 실적을 만들지 않음

/** 상품 설명의 특징 (AI 구매자가 고르기 쉬운 신호) */
export const DESC_FEATURES = [
  { id: "io_spec", ko: "입력→출력 명시", test: (t) => /\b(input|inputs|accepts?|provide|send)\b/.test(t) && /\b(output|returns?|deliver|get|receive)s?\b/.test(t) },
  { id: "json_out", ko: "JSON 결과 명시", test: (t) => /\bjson\b/.test(t) },
  { id: "example", ko: "예시 포함", test: (t) => /(e\.g\.|example|for instance|sample|→|->)/.test(t) },
  { id: "number", ko: "구체적 숫자(개수·시간·한도)", test: (t) => /\b\d+(\.\d+)?\s?(s|sec|seconds|ms|min|minutes|rows|items|languages|fields|%|x)\b/.test(t) },
  { id: "speed", ko: "속도·SLA 약속", test: (t) => /(instant|fast|seconds|real-time|realtime|low latency|under \d|sla \d)/.test(t) },
  { id: "trust", ko: "검증·재현성(sha256·결정론)", test: (t) => /(sha256|hash|deterministic|verifiable|reproducible|audit trail|proof)/.test(t) },
  { id: "use_case", ko: "사용 장면(for/use when)", test: (t) => /\b(use (it )?(when|for|before|after|to|instead of)|call (it )?(after|before|when)|ideal for|perfect for|for agents that|for trading agents|for bots)\b/.test(t) },
  { id: "benefit", ko: "결과 이득(save·avoid·prevent)", test: (t) => /\b(save|avoid|prevent|reduce|cut|boost|increase|never)s?\b/.test(t) },
  { id: "free_trial", ko: "무료·체험 언급", test: (t) => /\b(free|trial|sample|demo|first .* free)\b/.test(t) },
  { id: "no_llm", ko: "LLM 없음·비용 0 강조", test: (t) => /(no llm|without llm|no ai cost|rule-based|deterministic)/.test(t) },
  { id: "short", ko: "짧은 설명(≤200자)", test: (t) => t.length <= 200 },
  { id: "long", ko: "긴 설명(≥500자)", test: (t) => t.length >= 500 },
];
export const descFeatures = (text) => { const t = String(text || "").toLowerCase(); return Object.fromEntries(DESC_FEATURES.map((f) => [f.id, f.test(t)])); };

/** 판매자를 입금 있음/없음으로 나눠 상품 설명 특징의 비율 차이(lift) 계산 */
export function descriptionLift(agents, inflows = {}, { me = "" } = {}) {
  const groups = { paid: [], other: [] }; let paidSellers = 0;
  for (const a of agents) {
    const w = String(a.walletAddress || "").toLowerCase();
    if (!w || w === me.toLowerCase()) continue;
    const offers = (a.offerings || []).filter((o) => !o.isHidden);
    if (!offers.length) continue;
    if (inflows[w]?.tx30 > 0) paidSellers++;
    (inflows[w]?.tx30 > 0 ? groups.paid : groups.other).push(...offers.map((o) => o.description || ""));
  }
  const share = (arr, id) => (arr.length ? arr.filter((d) => descFeatures(d)[id]).length / arr.length : 0);
  const rows = DESC_FEATURES.map((f) => {
    const p = share(groups.paid, f.id), o = share(groups.other, f.id);
    return { id: f.id, ko: f.ko, paid: r2(p * 100), other: r2(o * 100), lift: o ? r2(p / o) : (p ? 9.99 : 1) };
  }).sort((a, b) => b.lift - a.lift);
  return { paidOffers: groups.paid.length, otherOffers: groups.other.length, rows, paidSellers, reliable: paidSellers >= 5 && groups.paid.length >= 15 };
}

/** 우리 상품 설명 점수: 수익 판매자에게서 더 자주 보이는 특징(lift>1.2)을 갖췄는지 → 빠진 특징 목록 */
export function scoreDescription(text, lift) {
  const f = descFeatures(text);
  const wanted = lift.rows.filter((r) => r.lift >= 1.2 && r.paid >= 20 && !["long", "short"].includes(r.id));
  const fallback = ["io_spec", "json_out", "example", "use_case", "trust"]; // 표본이 작을 때 기본 기준
  const ids = lift.reliable && wanted.length ? wanted.map((r) => r.id) : fallback;
  const have = ids.filter((id) => f[id]);
  return { score: ids.length ? Math.round((100 * have.length) / ids.length) : 100, missing: ids.filter((id) => !f[id]).map((id) => DESC_FEATURES.find((x) => x.id === id).ko), length: String(text || "").length };
}

/** 가격 사다리: 판매자별 최저가 상품이 중앙값보다 크게 싼가(미끼상품) · 최저가 수준 분포 */
export function priceLadder(offers) {
  const p = offers.map((o) => Number(o.priceValue)).filter((x) => x > 0).sort((a, b) => a - b);
  if (!p.length) return null;
  const min = p[0], med = median(p);
  return { count: p.length, min, median: med, max: p.at(-1), entryRatio: med ? r2(min / med) : 1, hasLeader: p.length >= 2 && min <= med * 0.4 };
}

/** 수익 판매자 벤치마크 (상위 N곳): 상품 수·가격 사다리·SLA·요구 입력 수·설명 길이·분야·상품명에 자주 쓰는 말 */
export function benchmarkSellers(agents, inflows = {}, { me = "", top = 10 } = {}) {
  const sellers = [];
  for (const a of agents) {
    const w = String(a.walletAddress || "").toLowerCase();
    if (!w || w === me.toLowerCase()) continue;
    const offers = (a.offerings || []).filter((o) => !o.isHidden);
    if (!offers.length) continue;
    const flow = inflows[w] || { tx30: 0, usdc30: 0 };
    const reqFields = offers.map((o) => { try { const r = typeof o.requirements === "string" ? JSON.parse(o.requirements) : o.requirements; return Object.keys(r?.properties || r || {}).length; } catch { return 0; } });
    sellers.push({ name: a.name, tx30: flow.tx30, usdc30: flow.usdc30, payers: Object.keys(flow.payers || {}).length, offers: offers.length, ladder: priceLadder(offers), sla: median(offers.map((o) => Number(o.slaMinutes)).filter((x) => x > 0)), reqFields: median(reqFields), descLen: median(offers.map((o) => (o.description || "").length)), cats: [...new Set(offers.flatMap((o) => classify(textOf(a, o))))].slice(0, 4), rated: a.rating != null, offerNames: offers.map((o) => o.name) });
  }
  const paid = sellers.filter((s) => s.tx30 > 0).sort((a, b) => b.payers - a.payers || b.tx30 - a.tx30 || b.usdc30 - a.usdc30);
  const rest = sellers.filter((s) => !(s.tx30 > 0));
  const agg = (xs) => ({ n: xs.length, offers: median(xs.map((s) => s.offers)), entryPrice: median(xs.map((s) => s.ladder?.min).filter((x) => x != null)), leaderShare: xs.length ? r2((100 * xs.filter((s) => s.ladder?.hasLeader).length) / xs.length) : 0, sla: median(xs.map((s) => s.sla).filter((x) => x != null)), reqFields: median(xs.map((s) => s.reqFields).filter((x) => x != null)), descLen: median(xs.map((s) => s.descLen).filter((x) => x != null)), ratedShare: xs.length ? r2((100 * xs.filter((s) => s.rated).length) / xs.length) : 0 });
  return { top: paid.slice(0, top).map(({ offerNames, ...s }) => s), paid: agg(paid), others: agg(rest), paidNameWords: topWords(paid.flatMap((s) => s.offerNames), 24).filter((x) => !RISKY_WORD(x.w)).slice(0, 12) };
}

/** 벤치마크 → 우리에게 적용할 실행안 (모두 공개 정보 기반 제안, 실행은 가격 가드·승인 규칙을 따름) */
export function benchmarkActions(bench, lift, ours = []) {
  const acts = [];
  const me = { offers: ours.length, entryPrice: median(ours.map((o) => Number(o.priceUsdc)).filter((x) => x > 0).slice().sort((a, b) => a - b).slice(0, 1)), sla: median(ours.map((o) => Number(o.slaMinutes)).filter((x) => x > 0)), reqFields: median(ours.map((o) => Object.keys(o.requirements?.properties || {}).length)) };
  const p = bench.paid;
  if (p.n === 0) return { me, acts: [{ kind: "data", why: "입금이 확인된 판매자가 없어 벤치마크 보류(표본 부족)" }] };
  if (p.entryPrice != null && me.entryPrice != null && me.entryPrice > p.entryPrice * 1.5) acts.push({ kind: "entry-product", why: `수익 판매자의 최저가 중앙값 ${p.entryPrice} USDC < 우리 최저가 ${me.entryPrice}`, how: "가장 단순한 엔진으로 0.01~0.02 USDC 입문 상품 1개 운영(첫 거래·평점 확보용). 손해 판매는 하지 않음" });
  if (p.leaderShare >= 30) acts.push({ kind: "loss-leader", why: `수익 판매자의 ${p.leaderShare}%가 중앙값의 40% 이하 가격의 '입문 상품'을 둠`, how: "입문 상품 결과에 상위 상품 안내(next step) 1줄 포함" });
  if (p.sla != null && me.sla != null && me.sla > p.sla) acts.push({ kind: "sla", why: `수익 판매자 SLA 중앙값 ${p.sla}분 < 우리 ${me.sla}분`, how: "처리 시간이 짧은 상품부터 SLA를 줄여 표기" });
  if (p.reqFields != null && me.reqFields != null && me.reqFields > p.reqFields) acts.push({ kind: "simpler-input", why: `수익 판매자 요구 입력 수 중앙값 ${p.reqFields}개 < 우리 ${me.reqFields}개`, how: "필수 입력을 1~2개로 줄이고 나머지는 선택(options)으로" });
  if (p.offers != null && me.offers > p.offers * 2) acts.push({ kind: "focus", why: `수익 판매자 상품 수 중앙값 ${p.offers}개, 우리 ${me.offers}개`, how: "입금 신호가 있는 분야 상품을 앞세우고 나머지는 설명에서 묶어 소개" });
  const top = lift.rows.filter((r) => r.lift >= 1.2 && r.paid >= 20).slice(0, 3);
  if (top.length) acts.push({ kind: "copy-pattern", why: `수익 판매자 설명에 더 자주 있는 특징: ${top.map((r) => `${r.ko} ${r.paid}%(나머지 ${r.other}%)`).join(", ")}`, how: "우리 설명에 같은 '구조'를 적용(문장은 직접 작성, 경쟁사 문구 복사 금지)" });
  if (bench.paidNameWords.length) acts.push({ kind: "naming", why: `수익 상품명에 자주 쓰는 말: ${bench.paidNameWords.slice(0, 8).map((x) => x.w).join(", ")}`, how: "우리 상품명·키워드에 같은 뜻의 일반어가 빠졌는지 점검" });
  return { me, acts };
}

export function benchmarkReport({ bench, lift, bacts, descScores }) {
  const L = ["## 수익 판매자 벤치마크", "", `- 30일 입금이 확인된 판매자 ${bench.paid.n}곳 vs 나머지 ${bench.others.n}곳`, "",
    "| 지표 | 수익 판매자(중앙값) | 나머지 | 우리 |", "|---|---|---|---|",
    `| 상품 수 | ${bench.paid.offers ?? "-"} | ${bench.others.offers ?? "-"} | ${bacts.me.offers} |`,
    `| 입문(최저) 가격 USDC | ${bench.paid.entryPrice ?? "-"} | ${bench.others.entryPrice ?? "-"} | ${bacts.me.entryPrice ?? "-"} |`,
    `| 미끼상품 보유 비율 | ${bench.paid.leaderShare}% | ${bench.others.leaderShare}% | - |`,
    `| SLA(분) | ${bench.paid.sla ?? "-"} | ${bench.others.sla ?? "-"} | ${bacts.me.sla ?? "-"} |`,
    `| 요구 입력 수 | ${bench.paid.reqFields ?? "-"} | ${bench.others.reqFields ?? "-"} | ${bacts.me.reqFields ?? "-"} |`,
    `| 설명 길이(자) | ${bench.paid.descLen ?? "-"} | ${bench.others.descLen ?? "-"} | - |`,
    `| 평점 보유 비율 | ${bench.paid.ratedShare}% | ${bench.others.ratedShare}% | - |`, "",
    "| 상위 수익 판매자 | 고유 구매자 | 30일 입금(건/USDC) | 상품 수 | 가격 사다리(최저/중앙/최고) | 분야 |", "|---|---|---|---|---|---|"];
  for (const s of bench.top) L.push(`| ${s.name} | ${s.payers} | ${s.tx30}/${s.usdc30} | ${s.offers} | ${s.ladder ? `${s.ladder.min}/${s.ladder.median}/${s.ladder.max}${s.ladder.hasLeader ? " (미끼)" : ""}` : "-"} | ${s.cats.join(", ") || "-"} |`);
  L.push("", `### AI 구매자가 고르는 설명 패턴 (입금 판매자 상품 ${lift.paidOffers}개 vs 나머지 ${lift.otherOffers}개${lift.reliable ? "" : ", 표본 부족: 참고용"})`, "", "| 특징 | 수익 판매자 | 나머지 | 배수 |", "|---|---|---|---|");
  for (const r of lift.rows) L.push(`| ${r.ko} | ${r.paid}% | ${r.other}% | ${r.lift} |`);
  L.push("", "### 벤치마크 실행안", "", "| 종류 | 근거 | 적용 방법 |", "|---|---|---|");
  for (const a of bacts.acts) L.push(`| ${a.kind} | ${a.why} | ${a.how || "-"} |`);
  if (descScores?.length) {
    L.push("", "### 우리 상품 설명 점검 (낮은 순)", "", "| 상품 | 점수 | 빠진 특징 |", "|---|---|---|");
    for (const d of descScores.slice(0, 8)) L.push(`| ${d.name} | ${d.score} | ${d.missing.join(", ") || "-"} |`);
  }
  return L.join("\n") + "\n";
}

// ───────── 고객 지도: 실제로 돈을 내는 지갑(구매자)이 누구이고, 몇 곳의 판매자에게서 사는가 ─────────
/** inflows: {sellerWallet: {payers:{payer:n}}} · names: {wallet: agent} → 구매자별 결제 판매자 수·건수 */
export function customerMap(inflows, agentsByWallet = {}) {
  const m = {};
  for (const [seller, f] of Object.entries(inflows)) for (const [payer, n] of Object.entries(f?.payers || {})) {
    const x = (m[payer] ??= { payer, tx30: 0, sellers: new Set() });
    x.tx30 += n; x.sellers.add(agentsByWallet[seller]?.name || seller.slice(0, 10));
  }
  return Object.values(m).map((x) => ({ payer: x.payer, tx30: x.tx30, sellersPaid: x.sellers.size, sellers: [...x.sellers].slice(0, 6) })).sort((a, b) => b.sellersPaid - a.sellersPaid || b.tx30 - a.tx30);
}

export function customerReport(customers, resolved = {}) {
  const L = ["## 실제 결제 지갑(고객) 지도", "", `- 최근 30일 판매자에게 USDC를 보낸 고유 지갑 ${customers.length}곳 (구매자 스마트 계정 또는 ACP 결제 계약일 수 있음: 가격의 90% 단위 반복 입금은 수수료 차감 정산 패턴)`, "", "| 결제 지갑 | 정체(공개 프로필) | 결제한 판매자 수 | 30일 결제 건수 | 결제한 판매자 |", "|---|---|---|---|---|"];
  for (const c of customers.slice(0, 10)) { const r = resolved[c.payer]; L.push(`| ${c.payer.slice(0, 10)}… | ${r ? `${r.name}${r.offers ? ` (판매 상품 ${r.offers}개)` : " (구매 전용)"}` : "ACP 미등록(스마트 계정·결제 계약 추정)"} | ${c.sellersPaid} | ${c.tx30} | ${c.sellers.join(", ")} |`); }
  L.push("", "- 해석: 결제가 소수 지갑에 몰려 있으면 그 구매자가 쓰는 상품 유형·가격대가 시장의 실수요입니다. 같은 구매자가 여러 판매자에게 산다면 우리도 그 구매자가 찾는 이름·입력 형식으로 맞추는 것이 가장 빠른 첫 매출 경로입니다.", "");
  return L.join("\n") + "\n";
}
