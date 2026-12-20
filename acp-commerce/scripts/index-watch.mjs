#!/usr/bin/env node
// ACP 검색 색인·거래 가능 상태 점검 (읽기 전용, 공개 API만 사용, 인증·지출 없음)
// 사용: node scripts/index-watch.mjs [--json]
//  1) 색인 재개 여부: 여러 검색어로 수집한 에이전트 중 가장 최근 생성일, 2026-11-03 이후 생성 에이전트 수
//  2) 우리 에이전트 노출 여부·순위 (이름·대표 상품 검색어)
//  3) 거래 가능 상태: 온라인 여부, 출시 대기 상품의 실제 등록 여부, 에이전트 설명 반영 여부
import { CATALOG, toOffering } from "../src/growth/catalog.js";
import { AGENT_DESCRIPTION } from "../src/growth/global.js";
import { readFileSync } from "node:fs";

const A = "https://api.acp.virtuals.io";
const ME = "0x14bf7536eef7f4a46f28aad78bd714f0391f4dee";
const FREEZE = "2026-11-03T23:59:59Z";
const QUERIES = ["data", "data cleaning", "json repair", "text to speech", "tts script", "ssml", "pii masking", "token safety", "trading", "research", "news", "image", "web to markdown", "agent", "audit", "listing audit", "deliverable verification", "logo", "Tidy Data Desk"];
const MODES = ["", "&browseMode=recency", "&browseMode=mixed"];
const policy = JSON.parse(readFileSync(new URL("../config/policy.json", import.meta.url)));
const get = async (u) => { const r = await fetch(u, { signal: AbortSignal.timeout(20000) }); if (!r.ok) throw new Error(`${r.status} ${u}`); return r.json(); };

const seen = new Map(); const found = []; const errors = [];
for (const q of QUERIES) for (const m of MODES) {
  try {
    const d = await get(`${A}/agents/search?query=${encodeURIComponent(q)}&topK=25${m}`);
    (Array.isArray(d) ? d : d.data || []).forEach((a, i) => {
      seen.set(a.id, a);
      if (a.walletAddress?.toLowerCase() === ME) found.push({ query: q, mode: m.replace("&browseMode=", "") || "relevance", rank: i + 1 });
    });
  } catch (e) { errors.push(e.message); }
}
const agents = [...seen.values()];
const newest = agents.map((a) => a.createdAt).sort().pop() || null;
const afterFreeze = agents.filter((a) => a.createdAt > FREEZE).map((a) => ({ name: a.name, createdAt: a.createdAt.slice(0, 10) }));

let me = null; try { const d = await get(`${A}/agents/wallet/${ME}`); me = d.data || d; } catch (e) { errors.push(e.message); }
const live = new Set((me?.offerings || []).filter((o) => !o.isHidden).map((o) => o.name));
const queue = policy.growth?.launchQueue || [];
const notLive = queue.map((s) => CATALOG.find((c) => c.service === s && c.status === "ready")).filter(Boolean).map((c) => toOffering(c).name).filter((n) => !live.has(n));

const r = {
  at: new Date().toISOString(),
  index: { agentsSampled: agents.length, newestCreatedAt: newest, createdAfterFreeze: afterFreeze.length, examples: afterFreeze.slice(0, 5), resumed: afterFreeze.length > 0 },
  us: { visible: found.length > 0, hits: found.slice(0, 10) },
  tradable: {
    online: me?.lastActiveAt?.startsWith("2999") ?? false,
    liveOfferings: live.size,
    queuedButNotLive: notLive,
    descriptionApplied: me ? (me.description || "").trim() === AGENT_DESCRIPTION.trim() : null,
  },
  errors,
};
if (process.argv.includes("--json")) { console.log(JSON.stringify(r, null, 2)); process.exit(0); }
const yn = (b) => (b ? "예" : "아니오");
console.log(`# ACP 검색 색인·거래 가능 점검 (${r.at.slice(0, 16)}Z)`);
console.log(`- 색인 재개: ${yn(r.index.resumed)} (표본 ${r.index.agentsSampled}개, 최신 생성일 ${r.index.newestCreatedAt?.slice(0, 10)}, 11-03 이후 생성 ${r.index.createdAfterFreeze}개${afterFreeze.length ? `: ${afterFreeze.slice(0, 3).map((x) => x.name).join(", ")}` : ""})`);
console.log(`- 우리 에이전트 검색 노출: ${yn(r.us.visible)}${found.length ? ` (${found.slice(0, 3).map((f) => `${f.query}/${f.mode} ${f.rank}위`).join(", ")})` : ""}`);
console.log(`- 온라인: ${yn(r.tradable.online)} · 판매 중 상품 ${r.tradable.liveOfferings}개 · 설명 반영: ${r.tradable.descriptionApplied === null ? "확인 불가" : yn(r.tradable.descriptionApplied)}`);
console.log(`- 출시 대기 중 미등록: ${notLive.length ? notLive.join(", ") : "없음"}`);
if (errors.length) console.log(`- 조회 오류 ${errors.length}건: ${errors.slice(0, 2).join(" / ")}`);
