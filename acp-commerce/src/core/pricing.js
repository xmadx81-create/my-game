// 경쟁 가격 연동: 유사 상품이 있으면 최저가보다 약간 낮게(기본 10%), 단 하한가(floor) 미만으로는 내리지 않음
// 원칙: 유사 상품이 없으면 현재 가격 유지 (근거 없는 인하 금지)

/** 서비스별 유사 상품 판별 규칙 (상품명+설명 기준) */
export const MATCHERS = {
  "korea-company": /(korea\w*|kospi|kosdaq|krx)\s*(company|corp|firm|stock)\s*(profile|lookup|info)/i,
  "korea-events": /(korea\w*|dart)\s*(material\s*event|disclosure|filing)s?/i,
  "korea-ownership": /(korea\w*|dart)\s*(ownership|shareholding|insider|5%)/i,
  "korea-financials": /(korea\w*|dart)\s*(financial\s*statement|financials|xbrl)/i,
  "listen-ready": /(ssml|speech[\s-]*ready|listen[\s-]*ready|tts\s*(prep|script|preprocess|normaliz|chunk)|text\s*normaliz\w*\s*for\s*(tts|speech)|read[\s-]*aloud\s*(script|version))/i,
  "crypto-trade-receipt": /(trade\s*receipt|tax[\s-]*lot|cost[\s-]*basis\s*(ledger|tracker|receipt))/i,
  "crypto-gains-schedule": /(crypto\s*tax|capital\s*gains?\s*(schedule|report)|tax\s*report\s*(for\s*)?crypto)/i,
  "deemed-cost-snapshot": /(deemed\s*cost|step[\s-]*up\s*basis|cost\s*basis\s*snapshot)/i,
  "trade-log-normalize": /(trade\s*(log|history|journal)|realized\s*pnl|\bpnl\b|cost\s*basis|transaction\s*(export|history))/i,
  "data-clean": /(data\s*clean|clean(ing|up)?\s+(csv|json|data|table|dataset|lines|rows)|json\s*(cleanup|normaliz)|dedup(e|lication)?\s+(rows|records|data|csv)|normaliz(e|ation)\s+(csv|json|data|table|rows|records))/i,
  "data-transform": /(data\s*transform|format\s*conver|csv\s*(to|->)\s*json|json\s*(to|->)\s*csv|etl|reshap)/i,
  "data-validate": /(data\s*validat|data\s*quality|schema\s*validat|data\s*audit|validat(e|ion)\s+(csv|data|dataset))/i,
  "schema-infer": /(json\s*schema|schema\s*(infer|generat)|infer\s*(a\s*)?schema|data\s*contract)/i,
  "pii-mask": /(pii|personal\s*data|redact|anonymi[sz]|pseudonymi[sz]|data\s*mask|mask(ing)?\s+(pii|personal|sensitive))/i,
  "json-repair": /(json\s*(repair|fix|recover|sanitiz)|(fix|repair)\s*(broken|malformed|invalid)\s*json|malformed\s*json|llm\s*output\s*(pars|fix|repair|clean))/i,
  "receipt-qa": /((receipt|invoice|expense)\s*(qa|check|verif|validat|audit|review)|(verif|check|validat|audit)\w*\s*(the\s*)?(extracted\s*)?(receipt|invoice)s?|ocr\s*(qa|check|verif))/i,
  "explorer-export": /((block\s*)?explorer\s*(csv|export|history)|etherscan|basescan|solscan|wallet\s*(tx|transaction)?\s*history\s*(clean|export|normali))/i,
  "price-feed-check": /((price|quote|oracle|ohlc|candle|market\s*data)\s*(feed\s*)?(check|verif|validat|qa|sanity|monitor|audit)|stale\s*price|price\s*outlier|feed\s*(health|check))/i,
  "deliverable-verifier": /(deliverable\s*(verif|check|evaluat|review)|evaluator\s*(agent|service)|verify\s*(the\s*)?(output|deliverable|result)|acceptance\s*(check|test|criteria))/i,
  "context-pack": /(token\s*(sav|reduc|optimi|compress)|context\s*(pack|compress|optimi)|compress\s*(data|json|csv|table)|prompt\s*compress)/i,
  "listing-audit": /(listing\s*(audit|optimi|conversion|review)|agent\s*seo|seo\s*reposition|cold\s*start|discoverab|visibility\s*(audit|check))/i,
  "data-diff": /(data(set)?\s*diff|compare\s*(two\s*)?(csv|datasets?|files|tables)|diff\s*(csv|json|tables?)|change\s*detection)/i,
};

// 데이터 문맥 단어가 필요 없는 상품 (에이전트 대상 서비스)
const NO_CONTEXT = new Set(["listing-audit", "listen-ready"]);

/** acp browse 결과(agents[])에서 서비스와 유사한 고정가 상품만 추출 */
export function findComparable(agents, service, { excludeWallets = [] } = {}) {
  const re = MATCHERS[service];
  if (!re) return []; // 비교 규칙이 없는 상품은 경쟁가 비교 생략 (사이클 중단 방지)
  // 오탐 방지: 데이터 다루는 상품이라는 문맥 단어 필수, 시험용 상품(Test, Test 1 등) 제외
  const CONTEXT = /(csv|tsv|json|jsonl|data|dataset|table|rows?|records?|spreadsheet|excel|schema)/i;
  const TEST = /^\s*(test|demo|sample|dummy)\b/i;
  const exclude = new Set(excludeWallets.map((w) => String(w).toLowerCase()));
  const out = [];
  for (const a of agents || []) {
    if (exclude.has(String(a.walletAddress || "").toLowerCase())) continue;
    for (const o of a.offerings || []) {
      if (o.isHidden) continue;
      const price = Number(o.priceValue);
      if (o.priceType && o.priceType !== "fixed") continue;
      if (!Number.isFinite(price) || price <= 0) continue;
      const text = `${o.name} ${o.description || ""}`;
      if (!re.test(text) || (!NO_CONTEXT.has(service) && !CONTEXT.test(text)) || TEST.test(o.name || "")) continue;
      out.push({ agent: a.name, wallet: a.walletAddress, offering: o.name, priceUsdc: price, successfulJobCount: a.successfulJobCount ?? null });
    }
  }
  return out.sort((x, y) => x.priceUsdc - y.priceUsdc);
}

const floor2 = (n) => Math.floor(n * 100 + 1e-9) / 100;

/** 제안 가격 계산 */
export function proposePrice({ currentUsdc, comparable, undercutRate = 0.1, floorUsdc = 0.05 }) {
  if (!comparable.length) return { priceUsdc: currentUsdc, changed: false, reason: "No comparable offering found; keeping current price" };
  const lowest = comparable[0].priceUsdc;
  const target = floor2(lowest * (1 - undercutRate));
  if (target < floorUsdc) {
    const price = Math.max(floorUsdc, currentUsdc <= floorUsdc ? currentUsdc : floorUsdc);
    return { priceUsdc: price, changed: price !== currentUsdc, reason: `Lowest competitor ${lowest} USDC is below our floor; holding floor ${floorUsdc} USDC`, lowestCompetitorUsdc: lowest };
  }
  return { priceUsdc: target, changed: target !== currentUsdc, reason: `${Math.round(undercutRate * 100)}% below lowest comparable offering (${lowest} USDC)`, lowestCompetitorUsdc: lowest };
}

/** 유사 상품 가격 중앙값 (최저가는 시험용·저품질 상품에 왜곡되기 쉬워 중앙값을 기준으로 사용) */
export function medianPrice(comparable) {
  const p = comparable.map((c) => c.priceUsdc).filter((x) => Number.isFinite(x)).sort((a, b) => a - b);
  if (!p.length) return null;
  const m = Math.floor(p.length / 2);
  return p.length % 2 ? p[m] : Math.round(((p[m - 1] + p[m]) / 2) * 100) / 100;
}
