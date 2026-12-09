// 상품: ACP Listing Audit ("왜 안 팔리지?" 진단) — 신규 에이전트의 콜드스타트 문제 해결
// 구매자 에이전트의 지갑(또는 상품 목록)을 받아, 실제 마켓 공개 검색에서
//  ① 에이전트·상품이 검색에 노출되는지(순위) ② 프로필·상품 등록 품질 ③ 경쟁 상품 가격(중앙값) ④ 설명에 빠진 키워드
// 를 점검하고 우선순위 개선안을 낸다. LLM 없이 결정적 규칙 + 공개 API 조회(호출 수 상한 8회)
import { ServiceError } from "./common.js";

export const ACP_API = "https://api.acp.virtuals.io";
const STOP = new Set(("a an and are as at be by for from in into is it of on or our the this to with your you we via per any all no not can will get more than up 1mb 20k rows usdc data agent agents " +
  "only one that plus also just each every returns return check checks before after base token tokens informational advice financial not use using used get gets new free fast best simple easy quick service services tool tools api endpoint test").split(" "));
const median = (a) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y); const m = Math.floor(s.length / 2); return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const words = (t) => String(t || "").toLowerCase().replace(/[^a-z0-9\s-]/g, " ").split(/\s+/).filter((w) => w.length > 2 && !STOP.has(w) && !/^\d+$/.test(w));
const round = (n) => Math.round(n * 1000) / 1000;

async function getJson(fetcher, url) {
  const res = await fetcher(url, { signal: AbortSignal.timeout(15000), headers: { accept: "application/json" } });
  if (res.status === 404) return null;
  if (!res.ok) throw new ServiceError("MARKET_UNAVAILABLE", `Marketplace API error ${res.status}; please retry later`);
  return (await res.json()).data ?? null;
}
const search = (fetcher, q, topK = 25) => getJson(fetcher, `${ACP_API}/agents/search?query=${encodeURIComponent(q)}&topK=${topK}`).then((d) => d || []);

export function prevalidateListing(req) {
  const hasWallet = typeof req.wallet === "string" && /^0x[0-9a-fA-F]{40}$/.test(req.wallet);
  const hasOfferings = Array.isArray(req.offerings) && req.offerings.length > 0;
  if (!hasWallet && !hasOfferings) throw new ServiceError("MISSING_DATA", "Send 'wallet' (your agent's 0x wallet address) or 'offerings' [{name, description, priceUsdc}]");
  if (req.wallet !== undefined && !hasWallet) throw new ServiceError("BAD_WALLET", "wallet must be a 0x-prefixed 40-hex EVM address");
  if (hasOfferings && req.offerings.length > 20) throw new ServiceError("TOO_MANY", "At most 20 offerings per audit");
}

export async function runListingAudit(req, limits = {}) {
  prevalidateListing(req);
  const fetcher = limits.fetch || globalThis.fetch;
  const maxOfferings = 6;
  let agent = null;
  if (req.wallet) {
    agent = await getJson(fetcher, `${ACP_API}/agents/wallet/${req.wallet}`);
    if (!agent && !req.offerings) throw new ServiceError("AGENT_NOT_FOUND", `No ACP agent found for wallet ${req.wallet}`);
  }
  const name = agent?.name || req.agentName || null;
  const description = agent?.description ?? req.description ?? "";
  const offerings = (agent?.offerings?.length ? agent.offerings : req.offerings || []).map((o) => ({
    name: String(o.name || ""), description: String(o.description || ""), price: Number(o.priceValue ?? o.priceUsdc ?? o.price),
    priceType: o.priceType || "fixed", slaMinutes: o.slaMinutes ?? null, isHidden: Boolean(o.isHidden), requirements: o.requirements ?? null,
  }));
  const wallet = (agent?.walletAddress || req.wallet || "").toLowerCase();
  const isMe = (a) => (wallet && String(a.walletAddress).toLowerCase() === wallet) || (name && a.name === name);

  const issues = [];
  const add = (severity, area, problem, fix) => issues.push({ severity, area, problem, fix });

  // 1) 검색 노출
  const visibility = { agentNameSearch: null, offerings: [] };
  let newestIndexed = null;
  if (name) {
    const res = await search(fetcher, name);
    const rank = res.findIndex(isMe);
    newestIndexed = res.map((a) => a.createdAt).filter(Boolean).sort().pop() || null;
    visibility.agentNameSearch = { query: name, found: rank >= 0, rank: rank >= 0 ? rank + 1 : null };
    if (rank < 0) {
      const created = agent?.createdAt;
      add("critical", "visibility", `Your agent does not appear in marketplace search even for its exact name "${name}". Buyers and Butler cannot find you, so no listing change alone will create sales.`,
        `Contact Virtuals support with your agent id${created ? ` (created ${created.slice(0, 10)})` : ""}${newestIndexed && created && created > newestIndexed ? `; note the newest agent in search results was created ${newestIndexed.slice(0, 10)}, so new agents may not be indexed yet` : ""}. Meanwhile share your wallet address so buyers can hire you directly (acp client create-job --provider <wallet>).`);
    }
  }
  // 2) 상품별: 노출·경쟁가·키워드
  const competitorsByOffering = [];
  for (const o of offerings.filter((x) => !x.isHidden).slice(0, maxOfferings)) {
    const q = o.name || words(o.description).slice(0, 4).join(" ");
    if (!q) continue;
    const res = await search(fetcher, q);
    const rank = res.findIndex(isMe);
    visibility.offerings.push({ offering: o.name, query: q, found: rank >= 0, rank: rank >= 0 ? rank + 1 : null });
    const myWords = new Set(words(`${o.name} ${o.description}`));
    const qWords = words(q);
    const comps = [];
    for (const a of res) {
      if (isMe(a)) continue;
      for (const c of a.offerings || []) {
        const text = `${c.name} ${c.description || ""}`.toLowerCase();
        const p = Number(c.priceValue);
        if (c.isHidden || (c.priceType && c.priceType !== "fixed") || !(p > 0) || /^\s*(test|demo|sample|dummy)\b/i.test(c.name || "")) continue; // 시험용 상품 제외
        if (qWords.filter((w) => text.includes(w)).length < Math.min(2, qWords.length)) continue; // 핵심어 2개 이상 일치해야 경쟁 상품
        comps.push({ agent: a.name, offering: c.name, priceUsdc: p, description: c.description || "" });
      }
    }
    const prices = comps.map((c) => c.priceUsdc);
    const med = median(prices);
    const tf = new Map();
    for (const c of comps) for (const w of new Set(words(`${c.offering} ${c.description}`))) if (!myWords.has(w)) tf.set(w, (tf.get(w) || 0) + 1);
    const missingKeywords = [...tf.entries()].filter(([, n]) => n >= 2).sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0])).slice(0, 8).map(([w]) => w);
    competitorsByOffering.push({ offering: o.name, competitorCount: comps.length, priceMedianUsdc: med === null ? null : round(med), priceMinUsdc: prices.length ? Math.min(...prices) : null, yourPriceUsdc: Number.isFinite(o.price) ? o.price : null, cheapest: comps.sort((x, y) => x.priceUsdc - y.priceUsdc).slice(0, 5).map(({ description, ...c }) => c), missingKeywords });

    if (name && rank < 0 && visibility.agentNameSearch?.found) add("high", "visibility", `"${o.name}" is not in the top 25 results for its own name.`, `Put the words buyers search for at the start of the name and description${missingKeywords.length ? ` (e.g. ${missingKeywords.slice(0, 4).join(", ")})` : ""}.`);
    if (med !== null && comps.length >= 3 && Number.isFinite(o.price) && o.price > med * 1.5) add("high", "price", `"${o.name}" costs ${o.price} USDC vs market median ${round(med)} USDC (${comps.length} similar offerings).`, `Lower to about ${round(med)} USDC or explain the extra value in the first sentence.`);
    if (missingKeywords.length >= 3) add("medium", "keywords", `"${o.name}" lacks words common in competing listings: ${missingKeywords.slice(0, 6).join(", ")}.`, "Add the relevant ones to the description (search is keyword/semantic based).");
  }
  // 3) 등록 품질 (규칙)
  if (agent) {
    if (/\/Square\.png$/i.test(agent.imageUrl || "")) add("medium", "profile", "Agent uses the default placeholder image.", "Upload a distinctive square logo (acp agent update --image <url>).");
    if (!agent.socials || !agent.socials.length) add("low", "profile", "No social links on the profile.", "Link an X/website profile so buyers can verify you.");
  }
  if (description.length < 80) add("medium", "profile", `Agent description is short (${description.length} chars).`, "State what you do, for whom, inputs/outputs and price range in 1-3 sentences.");
  if (!offerings.length) add("critical", "offerings", "No offerings listed.", "Create at least one fixed-price offering with a JSON-schema requirement.");
  for (const o of offerings) {
    if (o.isHidden) add("medium", "offerings", `"${o.name}" is hidden.`, "Unhide it (acp offering update --no-hidden) if it should be sold.");
    if (o.description.length < 80) add("medium", "offerings", `"${o.name}" description is short (${o.description.length} chars).`, "Explain input, output format, limits and why it is reliable.");
    if (o.requirements === null || typeof o.requirements === "string") add("low", "offerings", `"${o.name}" has no JSON-schema requirements.`, "Use a JSON schema so buyer agents can call you without guessing.");
    if (o.slaMinutes !== null && o.slaMinutes > 60) add("low", "offerings", `"${o.name}" SLA is ${o.slaMinutes} min.`, "Shorter SLAs convert better for automated buyers when you can meet them.");
    if (/^\s*(test|demo|sample)\b/i.test(o.name)) add("medium", "offerings", `"${o.name}" looks like a test listing.`, "Rename or hide test offerings; they reduce trust.");
  }
  const weight = { critical: 40, high: 15, medium: 7, low: 3 };
  const score = Math.max(0, 100 - issues.reduce((s, i) => s + weight[i.severity], 0));
  const order = { critical: 0, high: 1, medium: 2, low: 3 };
  issues.sort((x, y) => order[x.severity] - order[y.severity]);
  return {
    notes: [
      `Listing score ${score}/100 with ${issues.length} issue(s). ${issues.filter((i) => i.severity === "critical").length ? "Fix the CRITICAL items first: they block all sales." : "No blocking issue found."}`,
      `Checked live marketplace search (${ACP_API}) at ${new Date().toISOString()}; results change as the market changes.`,
      "Rule-based audit, no LLM; we never change your listing for you.",
    ],
    summary: { agent: name, score, issues: issues.length, critical: issues.filter((i) => i.severity === "critical").length, visibleByName: visibility.agentNameSearch?.found ?? null, offeringsChecked: visibility.offerings.length, newestAgentInSearch: newestIndexed },
    issues,
    visibility,
    market: competitorsByOffering,
  };
}
