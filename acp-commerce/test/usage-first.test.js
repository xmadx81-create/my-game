import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { syncUsageFirst, usageFirstPrice, validateUsageFirst } from "../src/growth/usageFirst.js";
import { loadConfig } from "../src/config.js";
import { CATALOG } from "../src/growth/catalog.js";

const mk = ({ enabled = true, approved = true } = {}) => {
  const offerings = [
    { service: "json-repair", name: "LLM JSON Repair", priceUsdc: 0.05, requirements: { required: ["text"] } },
    { service: "pii-mask", name: "PII Masking", priceUsdc: 0.9, requirements: { required: ["data"] } },
    { service: "not-in-table", name: "Other", priceUsdc: 0.4, requirements: { required: ["x"] } },
    { service: "data-diff", name: "Dataset Diff", priceUsdc: 0.25, requirements: { required: ["base", "compare"] } },
  ];
  const live = [
    { id: "o1", name: "LLM JSON Repair", priceValue: 0.05 },
    { id: "o2", name: "PII Masking", priceValue: 0.9 },
    { id: "o3", name: "Other", priceValue: 0.4 },
  ];
  const calls = { price: [], req: [] };
  const ops = {
    listOfferings: async () => live,
    updateOfferingPrice: async (id, p) => { if (ops.fail) throw new Error("boom"); calls.price.push([id, p]); },
    updateOfferingRequirements: async (id, r) => { calls.req.push([id, r]); },
  };
  const policy = { usageFirst: { enabled, prices: { "json-repair": 0.01, "pii-mask": 0.02, "data-diff": 0.02 } } };
  const store = { state: { priceHistory: [] }, save() {} };
  const guard = { isApproved: (a) => a === "price-change" && approved };
  return { cfg: { policy, offerings }, store, guard, ops, calls };
};

test("사용량 우선: 지정가만 반영, 표 밖 상품·미등록 상품은 건드리지 않음, 가격 이력 기록, 두 번째 실행은 up-to-date", async () => {
  const t = mk();
  const r = await syncUsageFirst({ ...t, now: new Date("2026-12-21T00:00:00Z") });
  assert.equal(r.priced, 2);
  assert.equal(r.requirements, 3); // 첫 실행: 등록된 상품 3개 입력 반영 (Dataset Diff는 미등록)
  assert.deepEqual(t.calls.price, [["o1", 0.01], ["o2", 0.02]]);
  assert.equal(t.cfg.offerings[0].priceUsdc, 0.01);
  assert.equal(t.cfg.offerings[2].priceUsdc, 0.4);
  assert.equal(t.store.state.priceHistory.length, 2);
  assert.equal(t.store.state.priceHistory[0].decision, "usage-first");
  t.calls.price.length = 0; t.calls.req.length = 0;
  t.cfg.offerings.splice(3, 1); // 미등록 상품 제외 후 재실행
  const r2 = await syncUsageFirst({ ...t, now: new Date("2026-12-21T01:00:00Z") });
  assert.equal(r2.result, "up-to-date");
  assert.equal(t.calls.price.length + t.calls.req.length, 0);
});

test("사용량 우선: 승인 없으면 가격은 보류(입력 반영만), 꺼져 있으면 아무것도 안 함, 실패는 6시간 뒤 재시도", async () => {
  const off = mk({ enabled: false });
  assert.deepEqual(await syncUsageFirst(off), { result: "disabled" });
  assert.equal(usageFirstPrice("json-repair", off.cfg.policy), null);

  const na = mk({ approved: false });
  const r = await syncUsageFirst({ ...na, now: new Date("2026-12-21T00:00:00Z") });
  assert.equal(r.priced, 0);
  assert.match(r.pending, /price-change approval/);
  assert.equal(na.calls.price.length, 0);
  assert.equal(na.cfg.offerings[0].priceUsdc, 0.05);

  const f = mk(); f.ops.fail = true;
  const r1 = await syncUsageFirst({ ...f, now: new Date("2026-12-21T00:00:00Z") });
  assert.equal(r1.failed, 2);
  f.ops.fail = false;
  await syncUsageFirst({ ...f, now: new Date("2026-12-21T01:00:00Z") });
  assert.equal(f.calls.price.length, 0, "6시간 안에는 재시도하지 않음");
  await syncUsageFirst({ ...f, now: new Date("2026-12-21T07:00:00Z") });
  assert.equal(f.calls.price.length, 2);
});

test("사용량 우선 정책 파일: 지정가 표가 유효하고, 판매 가능 상품 전부를 덮으며, 0.01~0.2 범위", () => {
  const policy = JSON.parse(readFileSync(new URL("../config/policy.json", import.meta.url), "utf8"));
  assert.equal(policy.usageFirst.enabled, true);
  assert.deepEqual(validateUsageFirst(policy), []);
  assert.deepEqual(validateUsageFirst({ usageFirst: { prices: { a: 0.005, b: 0.015, c: 0.5 } } }).length, 3);
  const sellable = [...loadConfig().offerings.map((o) => o.service), ...CATALOG.filter((c) => c.status === "ready").map((c) => c.service)];
  for (const s of new Set(sellable)) assert.ok(usageFirstPrice(s, policy) !== null, `지정가 누락: ${s}`);
  const transform = loadConfig().offerings.find((o) => o.service === "data-transform");
  assert.deepEqual(transform.requirements.required, ["data"], "출력 형식은 선택 입력(기본값 자동)");
});
