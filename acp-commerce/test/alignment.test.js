// 상품 개발과 블로그의 맥락 통일(config/alignment.json) 시험
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { CATALOG } from "../src/growth/catalog.js";

const A = JSON.parse(readFileSync(new URL("../config/alignment.json", import.meta.url), "utf8"));
const services = new Set(CATALOG.map((c) => c.service));
const themeOf = new Map();
for (const t of A.themes) for (const s of t.products) themeOf.set(s, [...(themeOf.get(s) || []), t.id]);

test("alignment: 모든 카탈로그 상품은 정확히 한 주제에 속한다(새 상품도 주제 지정 필수)", () => {
  const missing = [...services].filter((s) => !themeOf.has(s));
  assert.deepEqual(missing, [], `주제 없는 상품: ${missing.join(", ")}`);
  const dup = [...themeOf].filter(([, ts]) => ts.length > 1).map(([s]) => s);
  assert.deepEqual(dup, []);
});

test("alignment: 주제·주차가 실제 상품만 가리킨다", () => {
  for (const s of themeOf.keys()) assert.ok(services.has(s), `카탈로그에 없는 상품: ${s}`);
  const ids = new Set(A.themes.map((t) => t.id));
  for (const w of A.weeks) {
    assert.ok(ids.has(w.theme), `주차 ${w.week} 주제 오류`);
    for (const s of w.products) assert.ok(services.has(s), `주차 ${w.week} 상품 오류: ${s}`);
    assert.ok(w.use && w.use.length > 10);
  }
});

test("alignment: 게시일은 화요일·주 1회 연속, 주제별로 최소 1회 다룬다", () => {
  A.weeks.forEach((w, i) => {
    const d = new Date(w.date + "T00:00:00Z");
    assert.equal(d.getUTCDay(), 2, `${w.date}는 화요일이 아님`);
    if (i) assert.equal((d - new Date(A.weeks[i - 1].date + "T00:00:00Z")) / 864e5, 7);
  });
  for (const t of A.themes) assert.ok(A.weeks.some((w) => w.theme === t.id), `블로그에서 다루지 않는 주제: ${t.id}`);
});

test("alignment: 공통 약속·고지문에 출처·투자 권유 아님이 포함된다", () => {
  assert.ok(A.core.promises.some((p) => p.includes("출처")));
  assert.ok(A.core.promises.some((p) => p.includes("투자 권유 아님")));
  assert.match(A.disclosure, /투자 권유가 아니며/);
});
