import { test } from "node:test";
import assert from "node:assert/strict";
import { syncOfferingDescriptions } from "../src/growth/agentProfile.js";
import { globalDescription, SHORT, MAX_DESCRIPTION } from "../src/growth/global.js";
import { CATALOG, toOffering } from "../src/growth/catalog.js";
import { descFeatures } from "../src/growth/radar.js";

const mk = (flag = true) => {
  const offerings = [
    { service: "json-repair", name: "LLM JSON Repair", description: "x" },
    { service: "data-diff", name: "Dataset Diff", description: "x" },
    { service: "crypto-trade-receipt", name: "Crypto Trade Receipt", description: "x" },
  ];
  const calls = [];
  const live = [
    { id: "o1", name: "LLM JSON Repair", description: "old text" },
    { id: "o2", name: "Dataset Diff", description: globalDescription(offerings[1]) },
  ];
  const ops = { listOfferings: async () => live, updateOfferingDescription: async (id, d) => { calls.push([id, d]); if (ops.fail) throw new Error("boom"); } };
  const store = { state: {}, save() {} };
  return { cfg: { policy: { growth: { syncOfferingDescriptions: flag } }, offerings }, store, ops, calls };
};

test("상품 설명 동기화: 바뀐 설명만 반영, 같은 설명·미등록 상품은 호출 없음, 두 번째 실행은 up-to-date", async () => {
  const t = mk();
  const r = await syncOfferingDescriptions({ ...t, now: new Date("2026-12-20T00:00:00Z") });
  assert.deepEqual(r, { result: "synced", updated: 1, unchanged: 1, notListed: 1, failed: 0 });
  assert.equal(t.calls.length, 1);
  assert.equal(t.calls[0][0], "o1");
  assert.equal(t.calls[0][1], globalDescription(t.cfg.offerings[0]));
  t.calls.length = 0;
  const r2 = await syncOfferingDescriptions({ ...t, now: new Date("2026-12-20T01:00:00Z") });
  assert.equal(r2.updated, 0);
  assert.equal(t.calls.length, 0);
});

test("상품 설명 동기화: 정책 꺼짐이면 아무것도 안 함, 실패하면 6시간 뒤 재시도", async () => {
  const off = mk(false);
  assert.deepEqual(await syncOfferingDescriptions(off), { result: "disabled" });
  assert.equal(off.calls.length, 0);
  const t = mk(); t.ops.fail = true;
  const r = await syncOfferingDescriptions({ ...t, now: new Date("2026-12-20T00:00:00Z") });
  assert.equal(r.failed, 1);
  t.ops.fail = false; t.calls.length = 0;
  await syncOfferingDescriptions({ ...t, now: new Date("2026-12-20T02:00:00Z") });
  assert.equal(t.calls.length, 0); // 재시도 대기
  await syncOfferingDescriptions({ ...t, now: new Date("2026-12-20T07:00:00Z") });
  assert.equal(t.calls.length, 1);
});

test("벤치마크형 설명: 판매 중 17개 모두 500자 이하, 사용 장면·입력→출력·처리 시간 약속 포함", () => {
  const LIVE = ["json-repair", "original-lock", "data-diff", "brand-batch", "smart-logo-basic", "context-pack", "deliverable-verifier", "data-clean", "data-validate", "pii-mask", "listen-ready", "original-check", "selective-edit", "smart-logo-pro", "listing-audit", "data-transform", "email-list-clean"];
  for (const s of LIVE) {
    assert.ok(SHORT[s] || CATALOG.find((x) => x.service === s)?.description?.startsWith("Use "), s);
    const c = CATALOG.find((x) => x.service === s);
    const d = globalDescription(c ? toOffering(c) : { service: s, description: "" });
    assert.ok(d.length <= MAX_DESCRIPTION, `${s} ${d.length}`);
    const f = descFeatures(d);
    assert.ok(f.use_case && f.io_spec && f.speed, s);
  }
});
