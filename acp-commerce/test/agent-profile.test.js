// 에이전트 설명 자동 반영·운영 승인 만료 경고 시험 (실제 마켓 호출 없음)
import { test } from "node:test";
import assert from "node:assert/strict";
import { syncAgentDescription, approvalWarnings, descriptionSha } from "../src/growth/agentProfile.js";
import { AGENT_DESCRIPTION } from "../src/growth/global.js";
import { assertSafeAcpArgs } from "../src/core/acpSafety.js";

const fakeStore = () => ({ state: {}, saved: 0, save() { this.saved++; } });
const cfgOn = { policy: { growth: { syncAgentDescription: true } } };

test("agent description: 검색 친화형(200자 안팎, 음성 단어 포함)", () => {
  assert.ok(AGENT_DESCRIPTION.length >= 150 && AGENT_DESCRIPTION.length <= 260, String(AGENT_DESCRIPTION.length));
  assert.match(AGENT_DESCRIPTION, /^Text-to-speech/);
  assert.match(AGENT_DESCRIPTION, /SSML/);
  assert.doesNotThrow(() => assertSafeAcpArgs(["agent", "update", "--description", AGENT_DESCRIPTION]));
});

test("agent description: 바뀐 경우에만 1회 반영, 실패 시 6시간 후 재시도", async () => {
  const store = fakeStore(); const calls = [];
  const ops = { updateAgentDescription: async (d) => calls.push(d) };
  const r1 = await syncAgentDescription({ cfg: cfgOn, store, ops });
  assert.equal(r1.result, "updated"); assert.equal(calls.length, 1);
  assert.equal((await syncAgentDescription({ cfg: cfgOn, store, ops })).result, "up-to-date");
  assert.equal(calls.length, 1);
  assert.equal((await syncAgentDescription({ cfg: { policy: { growth: {} } }, store: fakeStore(), ops })).result, "disabled");

  const s2 = fakeStore(); let n = 0;
  const bad = { updateAgentDescription: async () => { n++; throw new Error("network"); } };
  const t0 = new Date("2026-12-20T00:00:00Z");
  assert.equal((await syncAgentDescription({ cfg: cfgOn, store: s2, ops: bad, now: t0 })).result, "failed");
  assert.equal((await syncAgentDescription({ cfg: cfgOn, store: s2, ops: bad, now: new Date(+t0 + 3600e3) })).result, "retry-later");
  assert.equal((await syncAgentDescription({ cfg: cfgOn, store: s2, ops: bad, now: new Date(+t0 + 7 * 3600e3) })).result, "failed");
  assert.equal(n, 2);
  assert.equal(descriptionSha("a"), descriptionSha("a"));
});

test("approval warnings: mainnet 만료 임박·만료·없음", () => {
  const now = new Date("2026-12-20T00:00:00Z");
  const w = approvalWarnings([
    { action: "mainnet", expiresAt: "2026-12-25T22:10:24.590Z" },
    { action: "price-change", expiresAt: "2026-12-01T00:00:00Z" },
    { action: "auto-launch", expiresAt: "2027-02-23T22:26:11.614Z" },
  ], now);
  assert.deepEqual(w.map((x) => [x.action, x.status, x.daysLeft]), [["mainnet", "expiring", 5], ["price-change", "expired", -19]]);
  assert.deepEqual(approvalWarnings([{ action: "mainnet", expiresAt: null }, { action: "price-change" }, { action: "auto-launch" }], now), []);
  assert.equal(approvalWarnings([], now).length, 3);
  assert.equal(approvalWarnings([{ action: "mainnet", expiresAt: "2026-12-25T00:00:00Z", revokedAt: "2026-12-19T00:00:00Z" }], now, 14, ["mainnet"])[0].status, "missing");
});
