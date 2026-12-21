// 사용량 우선 모드 (관리자 지시 2026-12-21 "문턱을 낮추고 사용량을 늘리는 식으로 방향성을 바꾸자")
// - policy.usageFirst.prices 에 적은 가격(관리자 지정가)을 판매 중 상품에 반영한다. 반영은 'price-change' 승인 유효기간 안에서만
// - 관리자 지정가이므로 자동 가격 가드(하한 0.05·1회 ±10%·누적 -30%)는 적용하지 않는다. 대신 표에 없는 상품·표 밖 가격은 건드리지 않음
// - 모드가 켜져 있는 동안 주간 성장 사이클의 자동 가격 조정은 표에 있는 상품을 보류(지정가 유지)
// - 요구 입력(requirements)이 저장소에서 바뀐 상품은 마켓에도 반영(입력 문턱 낮추기). 상품별 해시 기록으로 같은 내용은 다시 보내지 않음
// - 자금 이동 없음. 실패 시 6시간 뒤 재시도
import { createHash } from "node:crypto";

const RETRY_MS = 6 * 3600e3;
const sha = (s) => createHash("sha256").update(s).digest("hex").slice(0, 16);
const r2 = (n) => Math.round(n * 100 + 1e-9) / 100;

export function usageFirstOn(policy) {
  return policy?.usageFirst?.enabled === true;
}

/** 사용량 우선 지정가 (모드가 꺼져 있거나 표에 없으면 null) */
export function usageFirstPrice(service, policy) {
  if (!usageFirstOn(policy)) return null;
  const p = policy.usageFirst.prices?.[service];
  return typeof p === "number" && p >= 0.01 ? r2(p) : null;
}

/** 지정가 표 검증: 0.01 이상·소수 둘째 자리·상한 이내 */
export function validateUsageFirst(policy) {
  const errs = [];
  const u = policy?.usageFirst;
  if (!u) return errs;
  const max = u.maxPriceUsdc ?? 0.2;
  for (const [s, p] of Object.entries(u.prices || {})) {
    if (typeof p !== "number" || !(p >= 0.01)) errs.push(`${s}: price must be >= 0.01`);
    else if (r2(p) !== p) errs.push(`${s}: price must have at most 2 decimals`);
    else if (p > max) errs.push(`${s}: price ${p} above usage-first max ${max}`);
  }
  return errs;
}

const reqJson = (o) => JSON.stringify(o.requirements ?? {});

/**
 * 판매 중 상품에 지정가·요구 입력 반영 (provider profileTick에서 매시간 호출)
 * @returns {result, priced, requirements, notListed, failed, pending?}
 */
export async function syncUsageFirst({ cfg, store, guard, ops, now = new Date(), log = () => {} }) {
  const policy = cfg.policy;
  if (!usageFirstOn(policy)) return { result: "disabled" };
  const errs = validateUsageFirst(policy);
  if (errs.length) { log(`[usage-first] invalid price table: ${errs.join("; ")}`); return { result: "invalid", errors: errs }; }
  const st = (store.state.usageFirst ??= { req: {}, price: {} });
  st.req ??= {}; st.price ??= {};
  const retryOk = (c, key) => !(c?.lastError && c.triedKey === key && now - Date.parse(c.triedAt) < RETRY_MS);

  const priceTodo = cfg.offerings.filter((o) => { const p = usageFirstPrice(o.service, policy); return p !== null && p !== o.priceUsdc && retryOk(st.price[o.service], String(p)); });
  const reqTodo = policy.usageFirst.syncRequirements === false ? [] : cfg.offerings.filter((o) => { const k = sha(reqJson(o)); return st.req[o.service]?.sha !== k && retryOk(st.req[o.service], k); });
  if (!priceTodo.length && !reqTodo.length) return { result: "up-to-date", priced: 0, requirements: 0 };

  const out = { result: "synced", priced: 0, requirements: 0, notListed: 0, failed: 0 };
  const approved = guard.isApproved("price-change");
  if (priceTodo.length && !approved) { out.pending = `price-change approval needed for ${priceTodo.length} offering(s)`; log(`[usage-first] ${out.pending} → sudo acpctl approve price-change 90`); }
  const live = await ops.listOfferings();
  const find = (o) => live.find((x) => x.name === o.name && !x.isHidden);

  if (approved) for (const o of priceTodo) {
    const p = usageFirstPrice(o.service, policy);
    const l = find(o);
    if (!l) { out.notListed++; continue; }
    const c = (st.price[o.service] ??= {});
    c.triedKey = String(p); c.triedAt = now.toISOString();
    try {
      if (Number(l.priceValue ?? l.price) !== p) await ops.updateOfferingPrice(l.id, p);
      (store.state.priceHistory ??= []).push({ service: o.service, at: now.toISOString(), from: o.priceUsdc, to: p, reason: "usage-first: admin price table (2026-12-21 directive)", decision: "usage-first" });
      log(`[usage-first] ${o.name} price ${o.priceUsdc} → ${p} USDC`);
      o.priceUsdc = p;
      Object.assign(c, { appliedAt: now.toISOString(), lastError: null });
      out.priced++;
    } catch (e) {
      c.lastError = String(e.message).slice(0, 300); out.failed++;
      log(`[usage-first] ${o.name} price update failed: ${c.lastError}`);
    }
  }

  for (const o of reqTodo) {
    const l = find(o);
    if (!l) { out.notListed++; continue; }
    const k = sha(reqJson(o));
    const c = (st.req[o.service] ??= {}); // 첫 실행 때는 마켓 내용이 저장소와 같은지 알 수 없으므로 한 번씩 반영
    c.triedKey = k; c.triedAt = now.toISOString();
    try {
      await ops.updateOfferingRequirements(l.id, o.requirements ?? {});
      Object.assign(c, { sha: k, appliedAt: now.toISOString(), lastError: null });
      out.requirements++;
      log(`[usage-first] ${o.name} requirements updated (required: ${(o.requirements?.required || []).join(", ") || "none"})`);
    } catch (e) {
      c.lastError = String(e.message).slice(0, 300); out.failed++;
      log(`[usage-first] ${o.name} requirements update failed: ${c.lastError}`);
    }
  }
  store.save();
  return out;
}
