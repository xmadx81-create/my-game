import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { buildPlugin, buildSite } from "../scripts/build-plugin.mjs";
import { handle, callTool, TOOLS, PAID } from "../plugin/tidy-data-desk/server/index.mjs";

const policy = JSON.parse(readFileSync(new URL("../config/policy.json", import.meta.url), "utf8"));

test("무료 플러그인: 엔진 복사본·허브 파일이 최신 (다르면 node scripts/build-plugin.mjs)", async () => {
  assert.deepEqual(buildPlugin({ check: true }), []);
  assert.deepEqual(await buildSite({ check: true }), [], "허브 catalog.json·llms.txt 갱신 필요");
});

test("무료 플러그인: MCP 초기화·도구 목록·호출·알 수 없는 메서드 처리", () => {
  const init = handle({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18" } });
  assert.equal(init.result.serverInfo.name, "tidy-data-desk");
  assert.equal(init.result.protocolVersion, "2025-06-18");
  assert.equal(handle({ jsonrpc: "2.0", method: "notifications/initialized" }), null);
  const list = handle({ jsonrpc: "2.0", id: 2, method: "tools/list" }).result.tools;
  assert.deepEqual(list.map((t) => t.name), ["check_receipts", "repair_json", "verify_deliverable", "clean_table", "mask_pii", "check_price_feed", "clean_explorer_export", "list_paid_services"]);
  for (const t of list) assert.equal(t.inputSchema.type, "object");
  assert.equal(handle({ jsonrpc: "2.0", id: 3, method: "nope" }).error.code, -32601);
  const bad = callTool("nope");
  assert.equal(bad.isError, true);
});

test("무료 플러그인: 무료 한도 적용, 결과에 유료 ACP 안내 한 줄, 개인정보 원문은 결과에 남지 않음", () => {
  const ok = callTool("check_receipts", { documents: [{ vendor: "A", date: "2026-12-01", currency: "USD", subtotal: 10, tax: 1, total: 11 }], rules: { asOf: "2026-12-21" } });
  assert.match(ok.content[0].text, /^1 document\(s\): 1 PASS/);
  assert.match(ok.content[0].text, /Receipt & Invoice QA.*0\.01 USDC/);
  const over = callTool("check_receipts", { documents: Array.from({ length: 21 }, () => ({ total: 1 })) });
  assert.equal(over.isError, true);
  assert.match(over.content[0].text, /up to 20/);
  const pii = callTool("mask_pii", { data: "name,email\nKim,kim@example.com\n" });
  assert.ok(!pii.content[0].text.includes("kim@example.com"));
  const fixed = callTool("repair_json", { text: "{a:1,}" });
  assert.deepEqual(fixed.structuredContent.data, { a: 1 });
});

test("무료 플러그인: 유료 상품 안내 가격이 사용량 우선 지정가와 일치", async () => {
  const { CATALOG } = await import("../src/growth/catalog.js");
  const { loadConfig } = await import("../src/config.js");
  const byName = new Map([...loadConfig().offerings, ...CATALOG].map((o) => [o.name, o.service]));
  for (const p of PAID) {
    const s = byName.get(p.name);
    assert.ok(s, `알 수 없는 상품명: ${p.name}`);
    assert.equal(p.priceUsdc, policy.usageFirst.prices[s], `${p.name} 가격 불일치`);
  }
  for (const t of TOOLS.filter((x) => x.upsell)) { const name = t.upsell.match(/"([^"]+)"/)[1]; assert.ok(PAID.some((p) => p.name === name), name); }
});

test("무료 플러그인: 실제 stdio 서버로 왕복", async () => {
  const p = spawn(process.execPath, [new URL("../plugin/tidy-data-desk/server/index.mjs", import.meta.url).pathname]);
  let out = "";
  p.stdout.on("data", (d) => (out += d));
  p.stdin.write(JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "repair_json", arguments: { text: "[1,2,]" } } }) + "\n");
  p.stdin.write("not json\n");
  await new Promise((r) => setTimeout(r, 500));
  p.kill();
  const lines = out.trim().split("\n").map((l) => JSON.parse(l));
  assert.deepEqual(lines[0].result.structuredContent.data, [1, 2]);
  assert.equal(lines[1].error.code, -32700);
});
