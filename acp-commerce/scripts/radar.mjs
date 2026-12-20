#!/usr/bin/env node
// 마켓 레이더 실행 (읽기 전용: ACP 공개 검색 API + Base 공개 RPC, 인증·지출·외부 게시 없음)
// 사용: NODE_USE_ENV_PROXY=1 node scripts/radar.mjs [--no-write] [--json] [--max-wallets 160]
// 기록: docs/radar/RADAR-YYYY-MM-DD.md(보고서), latest.json(요약), history.jsonl(분야별 추이), backlog.json(상품 백로그)
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { CATALOG } from "../src/growth/catalog.js";
import { marketMap, scoreOpportunities, proposeActions, updateBacklog, unclassifiedNeeds, radarReport, inflowSummary,
  descriptionLift, benchmarkSellers, benchmarkActions, benchmarkReport, scoreDescription, customerMap, customerReport } from "../src/growth/radar.js";

const A = "https://api.acp.virtuals.io";
const RPC = "https://alchemy-proxy-prod.virtuals.io/api/proxy/rpc";
const USDC = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913";
const ME = "0x14bf7536eef7f4a46f28aad78bd714f0391f4dee";
const DIR = new URL("../docs/radar/", import.meta.url);
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const MAXW = Number(arg("--max-wallets", 600));
const QUERIES = ["data", "csv", "json", "schema", "verify", "evaluate", "audit", "pii", "privacy", "tts", "voice", "image", "logo", "design",
  "trading", "trade history", "pnl", "tax", "accounting", "portfolio", "price", "oracle", "market data", "filing", "earnings", "onchain", "wallet",
  "transaction", "token", "security", "research", "news", "summary", "report", "content", "social", "twitter", "marketing", "code", "translation",
  "agent", "automation", "scrape", "defi", "nft", "game", "analytics", "sentiment", "prediction", "yield"];

const errors = [];
const getJson = async (u) => { const r = await fetch(u, { signal: AbortSignal.timeout(20000) }); if (!r.ok) throw new Error(`${r.status} ${u.slice(0, 80)}`); return r.json(); };
const rpc = async (method, params) => {
  const r = await fetch(RPC, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }), signal: AbortSignal.timeout(20000) });
  const j = await r.json(); if (j.error) throw new Error(`${method}: ${j.error.message}`); return j.result;
};
const pool = async (items, n, fn) => { const out = []; let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < items.length) { const k = i++; out[k] = await fn(items[k]).catch((e) => { errors.push(String(e.message).slice(0, 100)); return null; }); } })); return out; };

// 1) 공개 검색으로 에이전트 수집
const seen = new Map();
await pool(QUERIES.flatMap((q) => ["", "&browseMode=recency"].map((m) => `${A}/agents/search?query=${encodeURIComponent(q)}&topK=25${m}`)), 4, async (u) => {
  const d = await getJson(u); for (const a of (Array.isArray(d) ? d : d.data || [])) if (a?.walletAddress) seen.set(a.walletAddress.toLowerCase(), a);
});
const agents = [...seen.values()];
const meAgent = await getJson(`${A}/agents/wallet/${ME}`).then((d) => d.data || d).catch((e) => { errors.push(e.message); return null; });

// 2) 판매자 지갑 30일 USDC 입금 (활동 최근·상품 많은 순으로 상한)
const now = new Date();
const latest = parseInt(await rpc("eth_blockNumber", []), 16);
const fromBlock = "0x" + Math.max(0, latest - 30 * 43200).toString(16); // Base 약 2초/블록
const sellers = agents.filter((a) => (a.offerings || []).some((o) => !o.isHidden) && a.walletAddress.toLowerCase() !== ME)
  .sort((a, b) => String(b.lastActiveAt || "").localeCompare(String(a.lastActiveAt || "")) || (b.offerings?.length || 0) - (a.offerings?.length || 0)).slice(0, MAXW);
const inflows = {};
await pool(sellers, 4, async (a) => {
  const r = await rpc("alchemy_getAssetTransfers", [{ fromBlock, toAddress: a.walletAddress, category: ["erc20"], contractAddresses: [USDC], withMetadata: true, maxCount: "0x64", order: "desc" }]);
  inflows[a.walletAddress.toLowerCase()] = inflowSummary(r.transfers.map((x) => ({ at: x.metadata?.blockTimestamp, usdc: Number(x.value) || 0, from: x.from })), now);
});

// 3) 우리 상태
const liveNames = (meAgent?.offerings || []).filter((o) => !o.isHidden);
const live = liveNames.map((o) => CATALOG.find((c) => c.name === o.name)?.service).filter(Boolean);
const policy = JSON.parse(readFileSync(new URL("../config/policy.json", import.meta.url)));
const queue = policy.growth?.launchQueue || [];
const read = (f, d) => { try { return JSON.parse(readFileSync(new URL(f, DIR), "utf8")); } catch { return d; } };
const histLines = existsSync(new URL("history.jsonl", DIR)) ? readFileSync(new URL("history.jsonl", DIR), "utf8").split("\n").filter(Boolean) : [];
const prev = histLines.length ? JSON.parse(histLines.at(-1)) : null;
const revLog = (() => { try { return readFileSync(new URL("../docs/revenue/revenue-log.jsonl", import.meta.url), "utf8").trim().split("\n").map((l) => JSON.parse(l)).at(-1); } catch { return null; } })();

// 4) 분석
const map = marketMap(agents, { inflows, ours: live, me: ME, now });
const opps = scoreOpportunities(map, { prev });
const actions = proposeActions(opps);
const backlog = updateBacklog(read("backlog.json", []), actions, { queue, live, now });
const needs = unclassifiedNeeds(agents);
const lift = descriptionLift(agents, inflows, { me: ME });
const bench = benchmarkSellers(agents, inflows, { me: ME });
const ourOffers = CATALOG.filter((c) => live.includes(c.service));
const bacts = benchmarkActions(bench, lift, ourOffers);
const descScores = liveNames.map((o) => ({ name: o.name, ...scoreDescription(o.description, lift) })).sort((a, b) => a.score - b.score);
const byWallet = Object.fromEntries(agents.map((a) => [a.walletAddress.toLowerCase(), a]));
const customers = customerMap(inflows, byWallet);
// 상위 구매자 지갑의 공개 프로필 조회(ACP 등록 에이전트인지) — 이름·상품 수만 사용
const resolved = {};
await pool(customers.slice(0, 10), 3, async (c) => {
  const d = await getJson(`${A}/agents/wallet/${c.payer}`).catch(() => null); const a = d?.data || d;
  if (a?.name) resolved[c.payer] = { name: a.name, offers: (a.offerings || []).filter((o) => !o.isHidden).length };
});
const at = now.toISOString();
const md = radarReport({ at, map, opps, actions, backlog, needs, revenue: revLog, errors }) + "\n" + customerReport(customers, resolved) + "\n" + benchmarkReport({ bench, lift, bacts, descScores });

const summary = { at, agents: map.agents, sellers: map.sellers, walletsChecked: Object.keys(inflows).length, paidSellers: bench.paid.n, payers: customers.length,
  customers: customers.slice(0, 5).map((c) => ({ payer: c.payer.slice(0, 10), who: resolved[c.payer]?.name || null, sellersPaid: c.sellersPaid, tx30: c.tx30, sellers: c.sellers })),
  topOpportunities: opps.filter((o) => o.score != null).slice(0, 6).map((o) => ({ id: o.id, ko: o.ko, score: o.score, tx30: o.c.tx30, usdc30: o.c.usdc30, paid30: o.c.paid30, sellers: o.c.sellers, ours: o.c.ours })),
  actions: actions.map(({ category, kind, score, spec, suggest, approval }) => ({ category, kind, score, spec, suggest, approval })),
  benchmark: { paid: bench.paid, others: bench.others, top: bench.top.slice(0, 5).map((s) => ({ name: s.name, payers: s.payers, tx30: s.tx30, usdc30: s.usdc30, offers: s.offers, entry: s.ladder?.min ?? null, leader: !!s.ladder?.hasLeader })), acts: bacts.acts },
  descLift: lift.rows.slice(0, 6), descScores: descScores.slice(0, 5), nextBuild: backlog.find((x) => x.stage === "idea" && !x.approval) || null, errors: errors.length };

if (!process.argv.includes("--no-write")) {
  mkdirSync(DIR, { recursive: true });
  writeFileSync(new URL(`RADAR-${at.slice(0, 10)}.md`, DIR), md);
  writeFileSync(new URL("latest.json", DIR), JSON.stringify(summary, null, 2) + "\n");
  writeFileSync(new URL("backlog.json", DIR), JSON.stringify(backlog, null, 2) + "\n");
  const row = JSON.stringify({ at, categories: Object.fromEntries(Object.entries(map.categories).map(([k, c]) => [k, { sellers: c.sellers, paid30: c.paid30, tx30: c.tx30, usdc30: c.usdc30, active30: c.active30 }])) });
  writeFileSync(new URL("history.jsonl", DIR), [...histLines.filter((l) => !l.startsWith(`{"at":"${at.slice(0, 10)}`)), row].join("\n") + "\n");
}
console.log(process.argv.includes("--json") ? JSON.stringify(summary, null, 2) : md);
