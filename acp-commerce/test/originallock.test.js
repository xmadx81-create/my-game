// OriginalLock: 등록 규칙, 입력 검증, SSRF 차단, 엔진 E2E(가상 브랜드 샘플), 납품 QA, 보관 정책
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, existsSync, mkdirSync, writeFileSync, utimesSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { OL_CATALOG } from "../src/growth/catalog-originallock.js";
import { CATALOG } from "../src/growth/catalog.js";
import { prevalidateImage, runImageService } from "../src/services/originallock.js";
import { fetchImage, isPrivateAddress } from "../src/imaging/safeFetch.js";
import { createImageStore } from "../src/imaging/store.js";
import { fulfil, precheck, resolveService } from "../src/services/index.js";

const HAS_ENGINE = spawnSync("python3", ["-c", "import cv2, numpy, PIL"]).status === 0;
const LIMITS = { maxInputBytes: 1e6, maxRows: 20000, maxDeliverableBytes: 500000 };

test("catalog: names 3-20, SLA >= 5, description <= 500, not auto-launchable", () => {
  for (const c of OL_CATALOG) {
    assert.ok(c.name.length >= 3 && c.name.length <= 20, c.name);
    assert.ok(c.slaMinutes >= 5, c.service);
    assert.ok(c.description.length <= 500, `${c.service} ${c.description.length}`);
    assert.equal(c.status, "ready");
    assert.ok(CATALOG.find((x) => x.service === c.service));
  }
});

test("prevalidate: rejects bad requests before funding", () => {
  const u = "https://example.com/a.png";
  assert.throws(() => prevalidateImage("original-lock", { original_url: u, edited_url: u }), /protect/);
  assert.throws(() => prevalidateImage("original-lock", { original_url: "ftp://x", edited_url: u, protect: { rects: [[0, 0, 1, 1]] } }), /http/);
  assert.throws(() => prevalidateImage("smart-logo-basic", { target_url: u, logo_url: u, placement: { corners: [[0, 0], [1, 0], [1, 1], [0, 1]] } }), /Pro/);
  assert.throws(() => prevalidateImage("smart-logo-basic", { target_url: u, logo_url: u, placement: { x: 0, y: 0, width: 10 }, shade: 0.5 }), /Pro/);
  assert.throws(() => prevalidateImage("smart-logo-pro", { target_url: u, logo_url: u, placement: { x: 0, y: 0 } }), /width/);
  // 2026-12-24 필수 입력 축소: 위치 미지정 시 오른쪽 아래 기본값
  assert.doesNotThrow(() => prevalidateImage("smart-logo-basic", { target_url: u, logo_url: u }));
  assert.doesNotThrow(() => prevalidateImage("brand-batch", { logo_url: u, items: [{ target_url: u }] }));
  assert.throws(() => prevalidateImage("selective-edit", { image_url: u, target_color: "red" }), /target_color/);
  assert.throws(() => prevalidateImage("original-lock", { original_url: u, edited_url: u, protect: { rects: [[0, 0, 1]] } }), /invalid shape/);
  assert.throws(() => prevalidateImage("brand-batch", { logo_url: u, items: [] }), /items/);
  assert.throws(() => prevalidateImage("original-lock", { original_url: u, edited_url: u, protect: { rects: [[0, 0, 5, 5]] }, output_format: "jpg" }), /lossless/);
  assert.equal(prevalidateImage("original-lock", { original_url: u, edited_url: u, protect: { template_url: u, instances: 2 } }), true);
  const pre = precheck("original-lock", { original_url: u, edited_url: u }, LIMITS);
  assert.equal(pre.ok, false);
});

test("resolveService infers image services from requirement shape", () => {
  const u = "https://e.com/x.png";
  assert.equal(resolveService({ original_url: u, edited_url: u }, null, []), "original-lock");
  assert.equal(resolveService({ original_url: u, candidate_url: u }, null, []), "original-check");
  assert.equal(resolveService({ target_url: u, logo_url: u, placement: { x: 0, y: 0, width: 5 } }, null, []), "smart-logo-basic");
  assert.equal(resolveService({ target_url: u, logo_url: u, placement: { corners: [] } }, null, []), "smart-logo-pro");
  assert.equal(resolveService({ logo_url: u, items: [] }, null, []), "brand-batch");
  assert.equal(resolveService({ image_url: u, target_color: "#f00" }, null, []), "selective-edit");
});

test("safeFetch: blocks private/metadata hosts and non-images, accepts data URIs", async () => {
  for (const ip of ["127.0.0.1", "10.1.2.3", "172.20.0.1", "192.168.0.1", "169.254.169.254", "::1", "fd00::1", "::ffff:10.0.0.1"]) assert.ok(isPrivateAddress(ip), ip);
  assert.ok(!isPrivateAddress("8.8.8.8"));
  await assert.rejects(fetchImage("http://169.254.169.254/latest"), /not allowed/);
  await assert.rejects(fetchImage("http://localhost/a.png"), /not allowed/);
  await assert.rejects(fetchImage("http://evil.test/a.png", { resolver: async () => [{ address: "10.0.0.5" }] }), /private/);
  await assert.rejects(fetchImage("file:///etc/passwd"), /http/);
  // 공개 주소로 해석되지만 리다이렉트로 내부망 유도 → 차단
  const redirecting = async () => new Response(null, { status: 302, headers: { location: "http://127.0.0.1/x.png" } });
  await assert.rejects(fetchImage("https://cdn.test/a.png", { fetch: redirecting, resolver: async () => [{ address: "93.184.216.34" }] }), /not allowed/);
  const notImage = async () => new Response("hello", { status: 200 });
  await assert.rejects(fetchImage("https://cdn.test/a.png", { fetch: notImage, resolver: async () => [{ address: "93.184.216.34" }] }), /not a PNG/);
  const png1 = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
  assert.equal((await fetchImage(png1)).format, "png");
});

test("store: unguessable paths, traversal-safe, purge after retention", () => {
  const dir = mkdtempSync(join(tmpdir(), "olstore-"));
  const src = join(dir, "x.png");
  writeFileSync(src, Buffer.from([0x89, 0x50, 0x4e, 0x47]));
  const st = createImageStore({ dir: join(dir, "s"), retentionHours: 1, publicBase: "https://img.example/" });
  const put = st.put("j1", { image: src });
  assert.match(put.token, /^[0-9a-f]{32}$/);
  assert.equal(put.files[0].url, `https://img.example/i/${put.token}/image.png`);
  assert.ok(st.resolve(put.token, "image.png"));
  assert.equal(st.resolve(put.token, "../x.png"), null);
  assert.equal(st.resolve(put.token, ".meta.json"), null);
  assert.equal(st.resolve("../../etc", "passwd"), null);
  assert.equal(st.purge(Date.now()), 0);
  assert.equal(st.purge(Date.now() + 2 * 3600_000), 1);
  assert.equal(st.resolve(put.token, "image.png"), null);
});

// ── 엔진 E2E (python3 + opencv 필요) ──
let S;
function samples() {
  if (S) return S;
  const dir = mkdtempSync(join(tmpdir(), "olsamples-"));
  const r = spawnSync("python3", [new URL("../imaging/make_samples.py", import.meta.url).pathname, dir]);
  assert.equal(r.status, 0, String(r.stderr));
  S = dir;
  return S;
}
// 가짜 CDN: https://cdn.test/<file> → 샘플 파일
const cdn = () => ({
  fetch: async (url) => {
    const f = join(samples(), new URL(url).pathname.slice(1));
    return existsSync(f) ? new Response(readFileSync(f), { status: 200, headers: { "content-type": "image/png" } }) : new Response("nf", { status: 404 });
  },
  resolver: async () => [{ address: "93.184.216.34" }],
});
const U = (f) => `https://cdn.test/${f}`;
function limits() {
  const dir = mkdtempSync(join(tmpdir(), "olout-"));
  mkdirSync(dir, { recursive: true });
  return { ...LIMITS, ...cdn(), imageStore: createImageStore({ dir, publicBase: "https://img.example" }) };
}

test("E2E original-lock: AI-damaged logos restored, 100% pixel match, QA passes", { skip: !HAS_ENGINE, timeout: 60000 }, async () => {
  const L = limits();
  const req = { original_url: U("scene.png"), edited_url: U("scene_ai.png"), protect: { template_url: U("logo.png"), instances: 2, dilate: 3 }, feather: 4 };
  const r = await fulfil("job-1", "original-lock", req, L);
  assert.equal(r.ok, true, JSON.stringify(r).slice(0, 400));
  const d = JSON.parse(r.deliverable.text);
  assert.equal(d.summary.pixelMatchRatio, 1);
  assert.equal(d.result.verification.protect_sha256_original, d.result.verification.protect_sha256_result);
  assert.equal(d.result.verification.template.length, 2);
  assert.equal(d.result.verification.alignment.applied, true);
  assert.ok(d.images.every((i) => i.url.startsWith("https://img.example/i/")));
  assert.equal(d.privacy.inputsDeleted, true);
  // 결과물을 Original Check로 재검수 → PASS
  const out = L.imageStore.resolve(d.images[0].url.split("/").at(-2), "image.png");
  const L2 = { ...L, fetch: async (url) => (url.endsWith("/locked.png") ? new Response(readFileSync(out)) : cdn().fetch(url)) };
  const c = await fulfil("job-2", "original-check", { original_url: U("scene.png"), candidate_url: U("locked.png"), protect: { template_url: U("logo.png"), instances: 2, dilate: 2 }, logo_url: U("logo.png") }, L2);
  const cd = JSON.parse(c.deliverable.text);
  assert.equal(cd.summary.verdict, "PASS", JSON.stringify(cd.result.reasons));
  assert.equal(cd.result.checks.logo.verdict, "OK");
});

test("E2E original-check: flags distorted logo in AI output", { skip: !HAS_ENGINE, timeout: 60000 }, async () => {
  const r = await runImageService("original-check", { original_url: U("scene.png"), candidate_url: U("scene_ai.png"), protect: { template_url: U("logo.png"), instances: 2 }, logo_url: U("logo.png"), align: "auto", noise_tolerance: 24 }, limits());
  assert.equal(r.summary.verdict, "FAIL");
  assert.ok(r.result.reasons.some((x) => /protected region changed/.test(x)));
  assert.equal(r.result.checks.logo.verdict, "DISTORTED");
  assert.equal(r.images[0].name, "report_image");
});

test("E2E selective-edit: only uniform recolored, logo and rest identical", { skip: !HAS_ENGINE, timeout: 60000 }, async () => {
  const shirt = [[220, 300], [520, 300], [600, 420], [540, 450], [520, 380], [520, 760], [220, 760], [220, 380], [200, 450], [140, 420]];
  const r = await fulfil("job-3", "selective-edit", { image_url: U("scene.png"), target_color: "#d6262b", source_color: "#f2c422", region: { polygons: [shirt], dilate: 3 }, protect: { template_url: U("logo.png"), dilate: 3 } }, limits());
  assert.equal(r.ok, true, JSON.stringify(r).slice(0, 300));
  const v = JSON.parse(r.deliverable.text).result.verification;
  assert.equal(v.unedited_pixels_unchanged_ratio, 1);
  assert.equal(v.protect_pixel_match_ratio, 1);
  assert.ok(v.edited_ratio > 0.1 && v.edited_ratio < 0.3);
});

test("E2E smart logo basic/pro/batch: outside pixels unchanged, shape preserved", { skip: !HAS_ENGINE, timeout: 90000 }, async () => {
  const L = limits();
  const b = await fulfil("job-4", "smart-logo-basic", { target_url: U("mug.png"), logo_url: U("logo.png"), placement: { x: 300, y: 300, width: 300 } }, L);
  assert.equal(b.ok, true, JSON.stringify(b).slice(0, 300));
  const vb = JSON.parse(b.deliverable.text).result.verification;
  assert.equal(vb.outside_pixels_unchanged_ratio, 1);
  assert.equal(vb.placed_aspect_ratio, vb.logo_aspect_ratio);
  assert.ok(vb.shape_ssim > 0.95, String(vb.shape_ssim));
  const p = await fulfil("job-5", "smart-logo-pro", { target_url: U("cap.png"), logo_url: U("logo.png"), placement: { corners: [[330, 250], [560, 240], [565, 345], [335, 352]] }, shade: 0.6, texture: 0.5 }, L);
  assert.equal(p.ok, true);
  assert.ok(JSON.parse(p.deliverable.text).result.verification.shape_ssim > 0.9);
  const items = [{ target_url: U("mug.png"), placement: { cx: 450, cy: 390, width: 300 } }, { target_url: U("cap.png"), placement: { cx: 450, cy: 300, width: 200 } }];
  const bt = await fulfil("job-6", "brand-batch", { logo_url: U("logo.png"), items, curve: 0.3, shade: 0.7 }, L);
  assert.equal(bt.ok, true, JSON.stringify(bt).slice(0, 300));
  const bd = JSON.parse(bt.deliverable.text);
  assert.equal(bd.summary.passed, 2);
  assert.equal(bd.images.length, 2);
});

test("E2E: engine errors become clean service errors (no partial delivery)", { skip: !HAS_ENGINE, timeout: 60000 }, async () => {
  const r = await fulfil("job-7", "original-lock", { original_url: U("scene.png"), edited_url: U("mug.png"), protect: { template_url: U("cap.png"), min_score: 0.99 } }, limits());
  assert.equal(r.ok, false);
  assert.match(r.code, /TEMPLATE_NOT_FOUND|BAD_MASK/);
  const nf = await fulfil("job-8", "original-check", { original_url: U("scene.png"), candidate_url: U("missing.png") }, limits());
  assert.equal(nf.ok, false);
  assert.equal(nf.code, "FETCH_FAILED");
});
