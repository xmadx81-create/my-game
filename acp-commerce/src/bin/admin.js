#!/usr/bin/env node
// 관리자 도구
//   node src/bin/admin.js approvals                          승인 내역
//   node src/bin/admin.js approve <action> --by <이름> [--hours N] [--note "..."]
//   node src/bin/admin.js revoke <action>
//   node src/bin/admin.js offerings                         등록 명령 미리보기(dry-run)
//   node src/bin/admin.js offerings --apply [--only data-validate]  실제 등록 ('register-offerings' 승인 필요)
//   node src/bin/admin.js metrics                           관제 지표 JSON 출력
//   node src/bin/admin.js reinvest [list|approve <id> --by <이름>|record <id> <usdc>]  재투자 계획·승인·집행 기록
//   node src/bin/admin.js launch <service>                  카탈로그 ready 상품 즉시 출시 (관리자 지시, 'auto-launch' 승인 필요)
//   node src/bin/admin.js export-state <file>               서버 이전용 운영 상태 내보내기 (승인·가격이력·출시상품·백로그)
//   node src/bin/admin.js import-state <file>               운영 상태 가져오기 (기존 값과 병합)
//   node src/bin/admin.js pricing [--apply]                 경쟁 가격 조사·제안 (적용은 'price-change' 승인 필요)
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { loadConfig, ROOT, applyRuntimeOverlay } from "../config.js";
import { Store } from "../core/store.js";
import { Guard } from "../core/guard.js";
import { computeMetrics } from "../core/metrics.js";
import { cliEnv } from "../adapters/cli.js";
import { assertSafeAcpArgs } from "../core/acpSafety.js";
import { findComparable, proposePrice, medianPrice, MATCHERS } from "../core/pricing.js";
import { guardPrice } from "../growth/priceGuard.js";
import { CATALOG } from "../growth/catalog.js";
import { globalDescription, AGENT_DESCRIPTION } from "../growth/global.js";
import { readFileSync, writeFileSync } from "node:fs";

const cfg = loadConfig();
const store = new Store(cfg.dataDir);
applyRuntimeOverlay(cfg, store.state);
const guard = new Guard(store, cfg.policy);
const [cmd, arg] = process.argv.slice(2);
const flag = (n) => { const i = process.argv.indexOf(n); return i > -1 ? process.argv[i + 1] : undefined; };

function offeringArgs(o) {
  return ["offering", "create", "--name", o.name, "--description", globalDescription(o), "--price-type", "fixed", "--price-value", o.priceUsdc.toFixed(2), "--sla-minutes", String(o.slaMinutes), "--requirements", JSON.stringify(o.requirements), "--deliverable", o.deliverable, "--no-required-funds", "--no-hidden", "--json"];
}

try {
  switch (cmd) {
    case "approvals":
      console.table(store.state.approvals);
      break;
    case "approve":
      console.log(guard.approve(arg, flag("--by"), { note: flag("--note") || "", hours: Number(flag("--hours")) || 0 }));
      break;
    case "revoke":
      console.log(`${guard.revoke(arg)}건 철회`);
      break;
    case "metrics":
      console.log(JSON.stringify(computeMetrics(store.state, cfg), null, 2));
      break;
    case "offerings": {
      const apply = process.argv.includes("--apply");
      const testnet = process.env.IS_TESTNET === "true";
      if (apply) {
        guard.require("register-offerings");
        if (!testnet) guard.require("mainnet");
      }
      const bin = process.env.ACP_BIN || (existsSync(join(ROOT, "node_modules/.bin/acp")) ? join(ROOT, "node_modules/.bin/acp") : "acp");
      const only = flag("--only");
      const targets = only ? cfg.offerings.filter((o) => o.service === only) : cfg.offerings;
      if (only && !targets.length) throw new Error(`--only: 알 수 없는 서비스 ${only} (data-clean | data-transform | data-validate)`);
      const acpJson = (args) => (assertSafeAcpArgs(args), JSON.parse(execFileSync(bin, [...args, "--json"], { encoding: "utf8", env: cliEnv(), stdio: ["ignore", "pipe", "pipe"] }).trim().split("\n").pop()));
      let live = [];
      if (apply) { const r = acpJson(["offering", "list"]); live = Array.isArray(r) ? r : r.data || []; }
      for (const o of targets) {
        const existing = live.find((x) => x.name === o.name);
        if (!apply) {
          const a = offeringArgs(o);
          console.log(`[dry-run] ${testnet ? "IS_TESTNET=true " : ""}acp ${a.map((x) => (/[\s{"]/.test(x) ? `'${x}'` : x)).join(" ")}\n`);
          continue;
        }
        if (existing) {
          // 동기화: 설명·납품물·요구사항·SLA 갱신. 가격이 다르면 'price-change' 승인 필요
          const args = ["offering", "update", "--offering-id", existing.id, "--description", globalDescription(o), "--deliverable", o.deliverable, "--requirements", JSON.stringify(o.requirements), "--sla-minutes", String(o.slaMinutes)];
          if (Number(existing.priceValue) !== o.priceUsdc) { guard.require("price-change"); args.push("--price-value", o.priceUsdc.toFixed(2)); }
          acpJson(args);
          console.log(`[updated] ${o.name} (${existing.id})`);
        } else {
          const r = acpJson(offeringArgs(o).slice(0, -1));
          console.log(`[created] ${o.name} (${r.id}) ${o.priceUsdc} USDC`);
        }
      }
      if (!apply) console.log("※ 실제 등록: 관리자 승인(register-offerings) 후 --apply. 메인넷은 'mainnet' 승인 추가 필요");
      break;
    }
    case "pricing": {
      const apply = process.argv.includes("--apply");
      const bin = process.env.ACP_BIN || (existsSync(join(ROOT, "node_modules/.bin/acp")) ? join(ROOT, "node_modules/.bin/acp") : "acp");
      const acp = (args) => (assertSafeAcpArgs(args), JSON.parse(execFileSync(bin, [...args, "--json"], { encoding: "utf8", env: cliEnv(), stdio: ["ignore", "pipe", "pipe"] }).trim().split("\n").pop()));
      const me = (() => { try { return acp(["wallet", "address"]).address; } catch { return null; } })();
      const pc = cfg.policy.pricing;
      const rows = [];
      for (const o of cfg.offerings) {
        const agents = [];
        // 검색어: 상품 전용 → 기반 엔진 → 카탈로그 키워드 순 (신상품도 경쟁가 조사 대상)
        const queries = pc.searchQueries[o.service] || pc.searchQueries[o.engine] || CATALOG.find((c) => c.service === o.service)?.keywords || [];
        for (const q of queries) {
          try { agents.push(...(acp(["browse", q, "--top-k", "25"]).data || [])); } catch (e) { console.error(`[browse "${q}"] ${e.message.split("\n")[0]}`); }
        }
        const uniq = [...new Map(agents.map((a) => [a.walletAddress, a])).values()];
        const svc = MATCHERS[o.service] ? o.service : o.engine || o.service;
        const comparable = findComparable(uniq, svc, { excludeWallets: me ? [me] : [] });
        const median = medianPrice(comparable);
        // 경쟁가 맞춤(관리자 지시 2026-12-08): 중앙값보다 비싸면 같은 가격으로, 절대 하한 유지
        o.basePriceUsdc ??= o.priceUsdc;
        const g = median !== null && o.priceUsdc > median ? guardPrice({ product: o, requested: median, history: store.state.priceHistory || [], policy: cfg.policy, mode: "match" }) : { priceUsdc: o.priceUsdc, changed: false, applied: [] };
        const p = { priceUsdc: g.priceUsdc, changed: g.changed, lowestCompetitorUsdc: comparable[0]?.priceUsdc, reason: median === null ? "no comparable offering" : g.changed ? `match median ${median} (${comparable.length} comparable)${g.applied.length > 1 ? " | " + g.applied.slice(1).join(", ") : ""}` : `already at/below median ${median} (${comparable.length} comparable)` };
        rows.push({ service: o.service, current: o.priceUsdc, proposed: p.priceUsdc, competitors: comparable.length, median: median ?? "-", reason: p.reason });
        if (apply && p.changed) {
          guard.require("price-change");
          const live = acp(["offering", "list"]);
          const target = (Array.isArray(live) ? live : live.data || []).find((x) => x.name === o.name);
          if (target) acp(["offering", "update", "--offering-id", target.id, "--price-value", p.priceUsdc.toFixed(2)]);
          (store.state.priceHistory ??= []).push({ service: o.service, at: new Date().toISOString(), from: o.priceUsdc, to: p.priceUsdc, reason: p.reason, decision: "match" });
          o.priceUsdc = p.priceUsdc;
        }
      }
      console.table(rows);
      if (apply) {
        store.addSignal({ kind: "pricing_run", detail: JSON.stringify(rows.map((r) => [r.service, r.current, r.proposed])) });
      } else console.log("※ 적용: 'price-change' 승인 후 --apply");
      break;
    }
    case "reinvest": {
      const { reinvestPlan, REINVEST_MENU } = await import("../growth/reinvest.js");
      const sub = arg || "list";
      const id = process.argv[4];
      if (sub === "approve") {
        if (!REINVEST_MENU.some((m) => m.id === id)) throw new Error(`알 수 없는 투자안: ${id}`);
        if (!flag("--by")) throw new Error("--by <관리자명> 필요");
        (store.state.reinvestApprovals ??= []).push({ id, approvedBy: flag("--by"), approvedAt: new Date().toISOString() });
        store.save();
        console.log(`승인 기록: ${id} (집행 후 'reinvest record ${id} <금액>'으로 기록)`);
      } else if (sub === "record") {
        const usdc = Number(process.argv[5]);
        const ap = (store.state.reinvestApprovals || []).find((a) => a.id === id && !a.executedAt);
        if (!ap) throw new Error(`승인되지 않은 투자안은 집행 기록 불가: ${id}`);
        if (!Number.isFinite(usdc) || usdc < 0) throw new Error("금액(USDC)을 숫자로 입력");
        ap.executedAt = new Date().toISOString();
        store.addLedger({ type: "reinvest", id, usdc });
        console.log(`집행 기록: ${id} ${usdc} USDC`);
      } else {
        const p = reinvestPlan({ state: store.state, policy: cfg.policy });
        console.log(JSON.stringify({ ...p, menu: undefined }, null, 2));
        console.table(p.menu.map((m) => ({ id: m.id, 투자안: m.title, 비용: m.costUsdc, ROI: m.roi, 집행가능: m.affordable, 승인: m.approved, 집행완료: m.executed })));
      }
      break;
    }
    case "launch": {
      guard.require("auto-launch");
      const { toOffering } = await import("../growth/catalog.js");
      const c = CATALOG.find((x) => x.service === arg && x.status === "ready");
      if (!c) throw new Error(`카탈로그 ready 상품이 아닙니다: ${arg}`);
      if (cfg.offerings.some((o) => o.service === arg)) throw new Error(`이미 판매 중: ${arg}`);
      const bin = process.env.ACP_BIN || (existsSync(join(ROOT, "node_modules/.bin/acp")) ? join(ROOT, "node_modules/.bin/acp") : "acp");
      const o = toOffering(c);
      const out = JSON.parse(execFileSync(bin, (assertSafeAcpArgs(offeringArgs(o)), offeringArgs(o)), { encoding: "utf8", env: cliEnv(), stdio: ["ignore", "pipe", "pipe"] }).trim().split("\n").pop());
      (store.state.launched ??= []).push({ service: o.service, name: o.name, id: out.id ?? null, priceUsdc: o.priceUsdc, at: new Date().toISOString(), score: null, by: "admin" });
      store.save();
      console.log(`출시 완료: ${o.name} ${o.priceUsdc} USDC (${out.id})`);
      break;
    }
    case "agent-describe": {
      // 에이전트 소개를 글로벌 다국어 버전으로 갱신 (자금 이동 없음)
      const bin = process.env.ACP_BIN || (existsSync(join(ROOT, "node_modules/.bin/acp")) ? join(ROOT, "node_modules/.bin/acp") : "acp");
      const a = ["agent", "update", "--description", AGENT_DESCRIPTION, "--json"];
      assertSafeAcpArgs(a);
      console.log(execFileSync(bin, a, { encoding: "utf8", env: cliEnv(), stdio: ["ignore", "pipe", "pipe"] }).trim().split("\n").pop().slice(0, 200));
      break;
    }
    case "export-state": {
      const now = Date.now();
      const st = store.state;
      const out = {
        exportedAt: new Date().toISOString(),
        approvals: st.approvals.filter((a) => !a.revokedAt && (!a.expiresAt || Date.parse(a.expiresAt) > now)),
        priceHistory: st.priceHistory || [], launched: st.launched || [], versions: st.versions || {},
        backlog: (st.backlog || []).filter((b) => !b.doneAt), growth: (st.growth || []).slice(-4),
      };
      writeFileSync(arg || "state-export.json", JSON.stringify(out, null, 2) + "\n");
      console.log(`내보내기 완료: ${arg || "state-export.json"} (승인 ${out.approvals.length}, 가격이력 ${out.priceHistory.length}, 출시 ${out.launched.length})`);
      break;
    }
    case "import-state": {
      const inp = JSON.parse(readFileSync(arg, "utf8"));
      const st = store.state;
      const key = (a) => `${a.action}|${a.approvedAt}`;
      for (const a of inp.approvals || []) if (!st.approvals.some((x) => key(x) === key(a))) st.approvals.push({ ...a, note: `${a.note || ""} (imported ${inp.exportedAt})` });
      const hk = (h) => `${h.service}|${h.at}`;
      for (const h of inp.priceHistory || []) if (!(st.priceHistory ||= []).some((x) => hk(x) === hk(h))) st.priceHistory.push(h);
      for (const l of inp.launched || []) if (!(st.launched ||= []).some((x) => x.service === l.service)) st.launched.push(l);
      st.versions = { ...(inp.versions || {}), ...(st.versions || {}) };
      for (const b of inp.backlog || []) if (!(st.backlog ||= []).some((x) => x.title === b.title && x.service === b.service)) st.backlog.push(b);
      if (!(st.growth || []).length) st.growth = inp.growth || [];
      store.approvalsDirty = true;
      store.save();
      console.log(`가져오기 완료: 승인 ${st.approvals.length}, 가격이력 ${st.priceHistory.length}, 출시 ${st.launched.length}`);
      break;
    }
    default:
      console.log("사용법: approvals | approve <action> --by <이름> | revoke <action> | offerings [--apply] [--only <service>] | pricing [--apply] | metrics");
  }
} catch (e) {
  console.error(e.message);
  process.exit(1);
}
