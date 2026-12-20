// 에이전트 프로필 자동 반영 + 운영 승인 만료 경고
// - 에이전트 설명(AGENT_DESCRIPTION)이 저장소에서 바뀌면 서버가 다음 점검 때 마켓에 반영 (policy.growth.syncAgentDescription=true일 때만)
//   ※ 설명 변경은 자금 이동이 없는 프로필 수정이며, 관리자 지시(2026-12-20 "검색 친화형으로 바꿔")에 따라 자동화
// - 'mainnet' 승인이 만료되면 provider 재기동이 차단되어 판매가 멈춤 → 만료 14일 전부터 보고서·로그에 경고
import { createHash } from "node:crypto";
import { AGENT_DESCRIPTION } from "./global.js";

const RETRY_MS = 6 * 3600e3;
export const descriptionSha = (d = AGENT_DESCRIPTION) => createHash("sha256").update(d).digest("hex").slice(0, 16);

export async function syncAgentDescription({ cfg, store, ops, now = new Date(), log = () => {}, description = AGENT_DESCRIPTION }) {
  if (cfg.policy.growth?.syncAgentDescription !== true) return { result: "disabled" };
  const sha = descriptionSha(description);
  const cur = (store.state.agentProfile ??= {});
  if (cur.descriptionSha === sha) return { result: "up-to-date", sha };
  if (cur.lastError && cur.triedSha === sha && now - Date.parse(cur.triedAt) < RETRY_MS) return { result: "retry-later", sha };
  cur.triedSha = sha; cur.triedAt = now.toISOString();
  try {
    await ops.updateAgentDescription(description);
    Object.assign(cur, { descriptionSha: sha, appliedAt: now.toISOString(), lastError: null });
    store.save();
    log(`[agent-profile] description updated (${description.length} chars, ${sha})`);
    return { result: "updated", sha };
  } catch (e) {
    cur.lastError = String(e.message).slice(0, 300);
    store.save();
    log(`[agent-profile] description update failed: ${cur.lastError}`);
    return { result: "failed", sha, error: cur.lastError };
  }
}

/** 운영 필수 승인(mainnet·price-change·auto-launch)의 만료 임박·만료 목록 */
export function approvalWarnings(approvals = [], now = new Date(), days = 14, actions = ["mainnet", "price-change", "auto-launch"]) {
  const out = [];
  for (const action of actions) {
    const live = approvals.filter((a) => a.action === action && !a.revokedAt);
    if (!live.length) { out.push({ action, status: "missing", expiresAt: null, daysLeft: null }); continue; }
    if (live.some((a) => !a.expiresAt)) continue; // 무기한
    const exp = Math.max(...live.map((a) => Date.parse(a.expiresAt)));
    const daysLeft = Math.floor((exp - now) / 86400e3);
    if (exp <= now) out.push({ action, status: "expired", expiresAt: new Date(exp).toISOString(), daysLeft });
    else if (daysLeft <= days) out.push({ action, status: "expiring", expiresAt: new Date(exp).toISOString(), daysLeft });
  }
  return out;
}

export const RENEW_HINT = { mainnet: "sudo acpctl approve mainnet 90", "price-change": "sudo acpctl approve price-change 90", "auto-launch": "sudo acpctl approve auto-launch 90" };
