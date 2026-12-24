// OriginalLock: AI 이미지 원본 보존 서비스 (ACP 연동부)
// 처리 흐름: 입력 검증(과금 전) → 안전 다운로드 → Python 픽셀 엔진 → 자체 검증 → 결과 보관/전달 → 입력 즉시 삭제
// 생성형 AI 미사용, 고객 이미지를 외부 AI 서버로 전송하지 않음
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { ServiceError } from "./common.js";
import { fetchImage } from "../imaging/safeFetch.js";
import { createImageStore } from "../imaging/store.js";

const ENGINE = join(dirname(fileURLToPath(import.meta.url)), "../../imaging/originallock.py");
const PY = process.env.PYTHON_BIN || "python3";

/** 상품 정의: op = 엔진 작업, images = 요구사항 URL 필드 → 엔진 인자, masks = 마스크 필드 */
export const OL_SERVICES = {
  "original-check": { op: "check", images: { original_url: "original", candidate_url: "candidate", logo_url: "logo?" }, masks: ["protect?", "edit?"], params: ["noise_tolerance", "protect_threshold", "max_unwanted_ratio", "max_delta_e", "min_logo_ssim", "align"] },
  "original-lock": { op: "lock", images: { original_url: "original", edited_url: "edited" }, masks: ["protect"], params: ["feather", "align", "output_format"] },
  "smart-logo-basic": { op: "logo", images: { target_url: "target", logo_url: "logo" }, masks: [], params: ["placement", "opacity", "remove_bg", "output_format"], basic: true },
  "smart-logo-pro": { op: "logo", images: { target_url: "target", logo_url: "logo" }, masks: [], params: ["placement", "opacity", "remove_bg", "curve", "shade", "texture", "blend", "output_format"] },
  "selective-edit": { op: "recolor", images: { image_url: "image" }, masks: ["region?", "protect?"], params: ["target_color", "source_color", "hue_tolerance", "min_saturation", "min_value", "output_format"] },
  "brand-batch": { op: "batch", images: { logo_url: "logo" }, masks: [], params: ["opacity", "remove_bg", "curve", "shade", "texture", "blend", "output_format"], batch: true },
};

const URL_RE = /^(https?:\/\/|data:image\/)/i;
const num = (v, lo, hi) => typeof v === "number" && Number.isFinite(v) && v >= lo && v <= hi;

function checkUrl(v, field) {
  if (typeof v !== "string" || !URL_RE.test(v) || v.length > 12_000_000) throw new ServiceError("BAD_INPUT", `${field}: http(s) URL or data:image URI required`);
}

function checkMask(spec, field) {
  if (spec === undefined || spec === null) return;
  if (typeof spec !== "object" || Array.isArray(spec)) throw new ServiceError("BAD_MASK", `${field}: must be an object`);
  const shapes = ["rects", "polygons", "ellipses"];
  let n = 0;
  for (const k of shapes) {
    if (spec[k] === undefined) continue;
    if (!Array.isArray(spec[k]) || spec[k].length > 50) throw new ServiceError("BAD_MASK", `${field}.${k}: array of up to 50`);
    for (const s of spec[k]) {
      const flat = k === "polygons" ? (Array.isArray(s) && s.length >= 3 && s.length <= 200 ? s.flat() : null) : s;
      const want = k === "polygons" ? null : 4;
      if (!Array.isArray(flat) || (want && flat.length !== want) || !flat.every((x) => num(x, -1e5, 1e5))) throw new ServiceError("BAD_MASK", `${field}.${k}: invalid shape`);
    }
    n += spec[k].length;
  }
  if (spec.template_url !== undefined) (checkUrl(spec.template_url, `${field}.template_url`), n++);
  if (spec.mask_url !== undefined) (checkUrl(spec.mask_url, `${field}.mask_url`), n++);
  if (!n) throw new ServiceError("BAD_MASK", `${field}: give rects, polygons, ellipses, template_url or mask_url`);
  if (spec.dilate !== undefined && !num(spec.dilate, -50, 50)) throw new ServiceError("BAD_MASK", `${field}.dilate: -50..50`);
  if (spec.instances !== undefined && !num(spec.instances, 1, 10)) throw new ServiceError("BAD_MASK", `${field}.instances: 1..10`);
  if (spec.units !== undefined && !["px", "ratio"].includes(spec.units)) throw new ServiceError("BAD_MASK", `${field}.units: px or ratio`);
}

/** 위치 미지정 시 기본값: 오른쪽 아래, 이미지 너비의 16% (비율 단위, 2026-12-24 필수 입력 축소) */
export const DEFAULT_PLACEMENT = Object.freeze({ units: "ratio", cx: 0.88, cy: 0.84, width: 0.16 });
const placementOf = (p) => (p === undefined || p === null ? { ...DEFAULT_PLACEMENT } : p);

function checkPlacement(p, basic) {
  p = placementOf(p);
  if (!p || typeof p !== "object") throw new ServiceError("BAD_PLACEMENT", "placement required: {x,y,width} or {cx,cy,width}" + (basic ? "" : " or {corners}"));
  if (p.corners !== undefined) {
    if (basic) throw new ServiceError("BAD_PLACEMENT", "corners (perspective) is a Smart Logo Pro feature");
    if (!Array.isArray(p.corners) || p.corners.length !== 4 || !p.corners.flat().every((x) => num(x, -1e5, 1e5))) throw new ServiceError("BAD_PLACEMENT", "corners: 4 points [[x,y]x4] TL,TR,BR,BL");
    return;
  }
  if (!num(p.width, 0.001, 1e5)) throw new ServiceError("BAD_PLACEMENT", "placement.width required (logo height follows the logo's own aspect ratio)");
  const hasXY = num(p.x, -1e5, 1e5) && num(p.y, -1e5, 1e5);
  const hasC = num(p.cx, -1e5, 1e5) && num(p.cy, -1e5, 1e5);
  if (!hasXY && !hasC) throw new ServiceError("BAD_PLACEMENT", "placement needs x,y (top-left) or cx,cy (center)");
  if (p.rotation !== undefined && !num(p.rotation, -360, 360)) throw new ServiceError("BAD_PLACEMENT", "rotation: -360..360 degrees");
}

const COLOR = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i;

/** 과금 전 입력 검증 (네트워크 호출 없음) */
export function prevalidateImage(service, req) {
  const def = OL_SERVICES[service];
  if (!def) throw new ServiceError("UNSUPPORTED", `Unsupported service: ${service}`);
  if (!req || typeof req !== "object") throw new ServiceError("BAD_INPUT", "requirement must be a JSON object");
  for (const [field, arg] of Object.entries(def.images)) {
    if (arg.endsWith("?") && req[field] === undefined) continue;
    checkUrl(req[field], field);
  }
  for (const m of def.masks) {
    const k = m.replace("?", "");
    if (!m.endsWith("?") && req[k] === undefined) throw new ServiceError("BAD_MASK", `${k}: required`);
    checkMask(req[k], k);
  }
  if (req.output_format !== undefined && !["png", "webp"].includes(req.output_format)) throw new ServiceError("BAD_INPUT", "output_format: png or webp (lossless only, so pixel checks stay valid)");
  if (req.delivery !== undefined && !["url", "inline"].includes(req.delivery)) throw new ServiceError("BAD_INPUT", "delivery: url or inline");
  if (def.op === "logo") checkPlacement(req.placement, def.basic);
  if (def.op === "recolor") {
    if (!COLOR.test(req.target_color || "")) throw new ServiceError("BAD_COLOR", "target_color: hex like #d6262b");
    if (req.source_color !== undefined && !COLOR.test(req.source_color)) throw new ServiceError("BAD_COLOR", "source_color: hex like #f2c422");
  }
  if (def.batch) {
    if (!Array.isArray(req.items) || req.items.length < 1 || req.items.length > 10) throw new ServiceError("BAD_BATCH", "items: 1-10 objects {target_url, placement}");
    for (const [i, it] of req.items.entries()) {
      checkUrl(it?.target_url, `items[${i}].target_url`);
      checkPlacement(it.placement, false);
    }
  }
  for (const k of ["opacity", "shade", "texture"]) if (req[k] !== undefined && !num(req[k], 0, 1)) throw new ServiceError("BAD_INPUT", `${k}: 0..1`);
  if (req.curve !== undefined && !num(req.curve, -1, 1)) throw new ServiceError("BAD_INPUT", "curve: -1..1");
  if (req.feather !== undefined && !num(req.feather, 0, 30)) throw new ServiceError("BAD_INPUT", "feather: 0..30 px");
  if (def.basic) for (const k of ["curve", "shade", "texture", "blend"]) if (req[k] !== undefined) throw new ServiceError("BAD_INPUT", `${k} is a Smart Logo Pro feature`);
  return true;
}

/** 엔진 실행 (동시 1건: e2-micro 메모리 보호) */
let queue = Promise.resolve();
export function runEngine(payload, { timeoutMs = 120000, python = PY, script = ENGINE } = {}) {
  const job = queue.then(
    () =>
      new Promise((resolve, reject) => {
        const p = spawn(python, [script], { stdio: ["pipe", "pipe", "pipe"] });
        let out = "";
        let err = "";
        const timer = setTimeout(() => p.kill("SIGKILL"), timeoutMs);
        p.stdout.on("data", (d) => (out += d));
        p.stderr.on("data", (d) => (err += d).length > 4000 && (err = err.slice(-4000)));
        p.on("error", () => reject(new ServiceError("ENGINE_UNAVAILABLE", "image engine not available (python3 + Pillow + numpy + opencv required)")));
        p.on("close", () => {
          clearTimeout(timer);
          try {
            resolve(JSON.parse(out));
          } catch {
            reject(new ServiceError("ENGINE_ERROR", `image engine failed${err ? ": " + err.split("\n").filter(Boolean).pop()?.slice(0, 200) : ""}`));
          }
        });
        p.stdin.end(JSON.stringify(payload));
      }),
  );
  queue = job.catch(() => {});
  return job;
}

async function download(dir, key, url, opts) {
  const { buf, format } = await fetchImage(url, { ...opts, name: key });
  const path = join(dir, `${key}.${format === "jpeg" ? "jpg" : format}`);
  writeFileSync(path, buf);
  return path;
}

async function maskToEngine(dir, key, spec, opts) {
  if (!spec) return undefined;
  const { template_url, mask_url, ...rest } = spec;
  if (template_url) rest.template = await download(dir, `${key}_template`, template_url, opts);
  if (mask_url) rest.image = await download(dir, `${key}_mask`, mask_url, opts);
  return rest;
}

const NOTES = {
  "original-check": "verdict PASS/FAIL with reasons. protect.pixel_match_ratio must be 1.0 for an untouched protected area. report_image: candidate greyed, changed pixels red, protected outline green, allowed edit area blue.",
  "original-lock": "Absolute preservation: protected pixels are copied from your original, never redrawn. pixel_match_ratio 1.0 and equal protect_sha256_original/result prove it.",
  "smart-logo-basic": "Your official logo file is placed as-is (scaled/rotated, aspect ratio locked). Letters and shapes are never redrawn. Pixels outside the logo footprint are unchanged.",
  "smart-logo-pro": "Natural composite: perspective, curvature, lighting and fabric texture are applied to your official logo file. Not pixel-identical by design; shape_ssim and color_mean_delta_e report how close it stays.",
  "selective-edit": "Only pixels inside region that match source_color change; unedited_pixels_unchanged_ratio 1.0 proves nothing else moved.",
  "brand-batch": "Same official logo applied to each image; per-item verification included.",
};

/** 실행: 다운로드 → 엔진 → 보관/전달. limits.fetch/resolver/store/python 주입 가능 (테스트) */
export async function runImageService(service, req, limits = {}) {
  prevalidateImage(service, req);
  const def = OL_SERVICES[service];
  const opts = { fetch: limits.fetch, resolver: limits.resolver };
  const work = mkdtempSync(join(tmpdir(), "ol-"));
  try {
    const payload = { op: def.op, out_dir: join(work, "out"), format: req.output_format || "png" };
    for (const [field, arg] of Object.entries(def.images)) {
      if (req[field] !== undefined) payload[arg.replace("?", "")] = await download(work, arg.replace("?", ""), req[field], opts);
    }
    for (const m of def.masks) {
      const k = m.replace("?", "");
      if (req[k] !== undefined) payload[k] = await maskToEngine(work, k, req[k], opts);
    }
    for (const p of def.params) if (req[p] !== undefined && p !== "output_format") payload[p] = req[p];
    if (def.op === "logo") payload.placement = placementOf(req.placement);
    if (def.basic) payload.blend = "normal";
    if (def.batch) {
      payload.max_items = 10;
      payload.items = [];
      for (const [i, it] of req.items.entries()) {
        payload.items.push({ op: "logo", target: await download(work, `target${i + 1}`, it.target_url, opts), placement: placementOf(it.placement) });
      }
    }
    const res = await runEngine(payload, { python: limits.python });
    if (!res.ok) throw new ServiceError(res.code || "ENGINE_ERROR", res.message || "image processing failed");

    // 결과 이미지 수집
    const files = {};
    const collect = (r, prefix = "") => {
      for (const [k, v] of Object.entries(r.outputs || {})) files[`${prefix}${k}`] = v;
    };
    if (def.batch) res.items.forEach((it, i) => it.ok && collect(it, `item${i + 1}_`));
    else collect(res);
    const store = limits.imageStore || createImageStore();
    const stored = store.put(limits.jobId || "job", files);
    const inline = req.delivery === "inline" || !store.publicBase;
    const budget = (limits.maxDeliverableBytes || 500000) * 0.85;
    const images = [];
    let used = 0;
    for (const f of stored.files) {
      const img = { name: f.name, bytes: f.bytes, sha256: f.sha256, expiresAt: stored.expiresAt };
      if (!inline && f.url) img.url = f.url;
      else {
        const b64 = readFileSync(f.path).toString("base64");
        if (used + b64.length > budget) throw new ServiceError("NEEDS_HOSTING", "result too large for inline delivery; image hosting (IMAGE_PUBLIC_BASE) is required");
        used += b64.length;
        img.dataUri = `data:image/${f.file.endsWith(".webp") ? "webp" : "png"};base64,${b64}`;
      }
      images.push(img);
    }
    const strip = (o) => {
      const { outputs, ok, ...rest } = o; // eslint-disable-line no-unused-vars
      return rest;
    };
    const verdict = res.verdict;
    return {
      notes: NOTES[service],
      summary: {
        service,
        verdict,
        passed: def.batch ? res.passed : undefined,
        total: def.batch ? res.total : undefined,
        pixelMatchRatio: res.verification?.pixel_match_ratio ?? res.checks?.protect?.pixel_match_ratio ?? null,
        images: images.length,
      },
      result: def.batch ? { verdict, passed: res.passed, total: res.total, items: res.items.map(strip) } : strip(res),
      images,
      privacy: { inputsDeleted: true, resultRetentionHours: Math.round(store.ttlMs / 3600000), externalAi: false },
    };
  } finally {
    rmSync(work, { recursive: true, force: true }); // 고객 입력 원본은 보관하지 않음
  }
}
