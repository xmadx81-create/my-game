#!/usr/bin/env node
// 수익 현황 기록 (읽기 전용, 공개 온체인 조회만, 인증·지출 없음)
// 사용: NODE_USE_ENV_PROXY=1 node scripts/revenue-watch.mjs [--json] [--no-write]
//  - Base 메인넷 에이전트 지갑의 USDC 잔액, USDC 입금·출금 내역을 조회한다
//  - 하루 1줄씩 docs/revenue/revenue-log.jsonl 에 기록한다(같은 날 다시 실행하면 그날 줄을 덮어씀)
//  - 확정 매출(상품별·수수료 차감)은 서버 장부(state.json ledger) 기준이며, 이 기록은 온체인 입금 기준 참고값이다
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";

const RPC = "https://alchemy-proxy-prod.virtuals.io/api/proxy/rpc"; // ACP SDK가 쓰는 공개 RPC 프록시
const ME = "0x14bf7536eef7f4a46f28aad78bd714f0391f4dee";
const USDC = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913"; // Base USDC
const LOG = new URL("../docs/revenue/revenue-log.jsonl", import.meta.url);

const call = async (method, params) => {
  const r = await fetch(RPC, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }), signal: AbortSignal.timeout(20000) });
  const j = await r.json();
  if (j.error) throw new Error(`${method}: ${j.error.message || JSON.stringify(j.error)}`);
  return j.result;
};

async function transfers(dir) {
  const out = []; let pageKey;
  do {
    const r = await call("alchemy_getAssetTransfers", [{ fromBlock: "0x0", [dir]: ME, category: ["erc20"], contractAddresses: [USDC], withMetadata: true, maxCount: "0x3e8", order: "asc", ...(pageKey ? { pageKey } : {}) }]);
    out.push(...r.transfers.map((x) => ({ at: x.metadata?.blockTimestamp, usdc: Number(x.value) || 0, counterparty: dir === "toAddress" ? x.from : x.to, tx: x.hash })));
    pageKey = r.pageKey;
  } while (pageKey);
  return out;
}

export function summarize(ins, outs, balance, now = new Date()) {
  const sum = (xs) => +xs.reduce((s, x) => s + x.usdc, 0).toFixed(6);
  const month = now.toISOString().slice(0, 7);
  const inMonth = ins.filter((x) => (x.at || "").startsWith(month));
  return {
    at: now.toISOString(), chain: "base", wallet: ME,
    balanceUsdc: balance,
    inbound: { count: ins.length, totalUsdc: sum(ins), monthCount: inMonth.length, monthUsdc: sum(inMonth) },
    outbound: { count: outs.length, totalUsdc: sum(outs) },
    recent: [...ins.map((x) => ({ ...x, dir: "in" })), ...outs.map((x) => ({ ...x, dir: "out" }))].sort((a, b) => (b.at || "").localeCompare(a.at || "")).slice(0, 10),
  };
}

const [balHex, ins, outs] = await Promise.all([
  call("eth_call", [{ to: USDC, data: "0x70a08231" + ME.slice(2).padStart(64, "0") }, "latest"]),
  transfers("toAddress"), transfers("fromAddress"),
]);
const s = summarize(ins, outs, Number(BigInt(balHex)) / 1e6);

if (!process.argv.includes("--no-write")) {
  mkdirSync(new URL(".", LOG), { recursive: true });
  const day = s.at.slice(0, 10);
  const lines = existsSync(LOG) ? readFileSync(LOG, "utf8").split("\n").filter(Boolean).filter((l) => !l.startsWith(`{"at":"${day}`)) : [];
  const { recent, ...row } = s;
  lines.push(JSON.stringify(row));
  writeFileSync(LOG, lines.join("\n") + "\n");
}

if (process.argv.includes("--json")) console.log(JSON.stringify(s, null, 2));
else {
  console.log(`# 수익 현황 (온체인, ${s.at.slice(0, 16)}Z)`);
  console.log(`- USDC 잔액: ${s.balanceUsdc}`);
  console.log(`- 누적 입금: ${s.inbound.count}건 ${s.inbound.totalUsdc} USDC (이번 달 ${s.inbound.monthCount}건 ${s.inbound.monthUsdc})`);
  console.log(`- 누적 출금: ${s.outbound.count}건 ${s.outbound.totalUsdc} USDC`);
  for (const x of s.recent) console.log(`  ${x.dir === "in" ? "입금" : "출금"} ${x.at} ${x.usdc} USDC ${x.counterparty.slice(0, 10)}… tx ${x.tx.slice(0, 12)}…`);
}
