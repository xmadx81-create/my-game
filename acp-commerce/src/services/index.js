// 서비스 레지스트리: 오퍼링 이름 → 처리기. 요구사항 구조로 서비스 추론(이벤트에 오퍼링명이 없을 때 대비)
import { runClean } from "./clean.js";
import { runTransform } from "./transform.js";
import { runValidate } from "./validate.js";
import { runSchemaInfer } from "./schema.js";
import { runDiff } from "./diff.js";
import { runPiiMask } from "./pii.js";
import { runJsonRepair } from "./jsonfix.js";
import { runVerify } from "./verify.js";
import { runPack } from "./pack.js";
import { runListingAudit, prevalidateListing } from "./listing.js";
import { runTradeLog } from "./tradelog.js";
import { runCryptoRecords, CRYPTO_SERVICES } from "./receipt.js";
import { runListen } from "./listen.js";
import { runReceiptQa } from "./receiptqa.js";
import { runPriceFeedCheck } from "./pricefeed.js";
import { runExplorerExport } from "./explorer.js";
import { runKdart, prevalidateKdart, DART_SERVICES } from "./kdart.js";
import { OL_SERVICES, runImageService, prevalidateImage } from "./originallock.js";
import { qaCheck, buildDeliverable } from "./qa.js";
import { ServiceError } from "./common.js";
import { applyPreset } from "../growth/catalog.js";

export const SERVICE_VERSION = "1.0.0";

export const SERVICES = {
  "data-clean": runClean,
  "data-transform": runTransform,
  "data-validate": runValidate,
  "schema-infer": runSchemaInfer,
  "data-diff": runDiff,
  "pii-mask": runPiiMask,
  "json-repair": runJsonRepair,
  "deliverable-verifier": runVerify,
  "context-pack": runPack,
  "listing-audit": runListingAudit,
  "trade-log-normalize": runTradeLog,
  "listen-ready": runListen,
  "receipt-qa": runReceiptQa,
  "price-feed-check": runPriceFeedCheck,
  "explorer-export": runExplorerExport,
};
// Crypto Records Desk (같은 엔진, 3개 상품)
for (const [name, kind] of Object.entries(CRYPTO_SERVICES)) SERVICES[name] = (req, limits) => runCryptoRecords(kind, req, limits);
// K-공시 데스크 (비동기: OpenDART 조회)
for (const name of DART_SERVICES) SERVICES[name] = (req, limits) => runKdart(name, req, limits);
// OriginalLock 이미지 서비스 (비동기: Python 픽셀 엔진)
for (const name of Object.keys(OL_SERVICES)) SERVICES[name] = (req, limits) => runImageService(name, req, limits);

/** 외부 조회가 필요한 비동기 서비스: 예산 제시 전에는 입력 검증만 (실행은 펀딩 후 1회) */
const PREVALIDATE = { "listing-audit": prevalidateListing };
for (const name of Object.keys(OL_SERVICES)) PREVALIDATE[name] = (req) => prevalidateImage(name, req);
for (const name of DART_SERVICES) PREVALIDATE[name] = prevalidateKdart(name);
export const IMAGE_SERVICES = new Set(Object.keys(OL_SERVICES));

/** 프리셋 상품 레지스트리: service → {engine, preset} (기존 엔진 재사용 상품) */
const PRESETS = new Map();
export function registerOfferings(offerings) {
  for (const o of offerings) if (o.engine && SERVICES[o.engine]) PRESETS.set(o.service, { engine: o.engine, preset: o.preset || {} });
}
export function engineOf(service) {
  return SERVICES[service] ? service : PRESETS.get(service)?.engine ?? null;
}
function runnerFor(service) {
  if (SERVICES[service]) return SERVICES[service];
  const p = PRESETS.get(service);
  if (!p) return null;
  return (req, limits) => SERVICES[p.engine](applyPreset(req, p.preset), limits);
}

/** 서비스 식별: ① 요구사항의 service 필드 ② 온체인 오퍼링명(job description) ③ 구조 추론 */
export function resolveService(requirement, offeringName, offerings) {
  if (requirement && typeof requirement.service === "string" && runnerFor(requirement.service)) return requirement.service;
  if (offeringName) {
    const o = offerings.find((x) => x.name === offeringName);
    if (o) return o.service;
  }
  if (requirement && typeof requirement === "object") {
    if (typeof requirement.wallet === "string" && requirement.data === undefined) return "listing-audit";
    if (typeof requirement.company === "string" && (requirement.year !== undefined || requirement.period !== undefined || requirement.basis !== undefined)) return "korea-financials";
    if (requirement.original_url !== undefined && requirement.edited_url !== undefined) return "original-lock";
    if (requirement.original_url !== undefined && requirement.candidate_url !== undefined) return "original-check";
    if (requirement.logo_url !== undefined && Array.isArray(requirement.items)) return "brand-batch";
    if (requirement.target_url !== undefined && requirement.logo_url !== undefined) {
      const p = requirement.placement || {};
      return p.corners || requirement.curve || requirement.shade || requirement.texture || requirement.blend ? "smart-logo-pro" : "smart-logo-basic";
    }
    if (requirement.image_url !== undefined && requirement.target_color !== undefined) return "selective-edit";
    if (requirement.deliverable !== undefined) return "deliverable-verifier";
    if (requirement.explorer !== undefined) return "explorer-export";
    if (requirement.prices !== undefined || requirement.quotes !== undefined || requirement.candles !== undefined || requirement.ohlc !== undefined) return "price-feed-check";
    if (Array.isArray(requirement.documents) || requirement.receipt !== undefined || requirement.invoice !== undefined || Array.isArray(requirement.receipts) || Array.isArray(requirement.invoices)) return "receipt-qa";
    if (requirement.ledger !== undefined) return "crypto-trade-receipt";
    if (requirement.snapshot !== undefined || requirement.options?.snapshot !== undefined) return "deemed-cost-snapshot";
    if (requirement.data !== undefined && (requirement.taxYears === true || requirement.options?.taxYearTimezone !== undefined || requirement.options?.longTermDays !== undefined)) return "crypto-gains-schedule";
    if (requirement.data !== undefined && (requirement.method === "fifo" || requirement.method === "average" || requirement.trades === true)) return "trade-log-normalize";
    if (typeof requirement.document === "string" || (typeof requirement.text === "string" && (requirement.tts === true || requirement.maxChunkChars !== undefined || requirement.player !== undefined || requirement.ssml !== undefined))) return "listen-ready";
    if (typeof requirement.text === "string" && requirement.data === undefined) return "json-repair";
    if (requirement.base !== undefined && requirement.compare !== undefined) return "data-diff";
    if (requirement.schema !== undefined || requirement.maxErrors !== undefined) return "data-validate";
    if (Array.isArray(requirement.operations) || (requirement.outputFormat && !requirement.options)) return "data-transform";
    if (requirement.data !== undefined) return "data-clean";
  }
  return null;
}

/** 요구사항 사전 검증 (예산 제시 전 실행 → 처리 불가 주문은 자금 이동 전 차단). 비동기 서비스는 Promise 반환 */
export function precheck(service, requirement, limits, { full = false } = {}) {
  const fail = (e) => ({ ok: false, code: e.code || "INTERNAL", message: e.message });
  try {
    const run = runnerFor(service);
    if (!run) throw new ServiceError("UNSUPPORTED", `Unsupported service: ${service}`);
    const pv = PREVALIDATE[engineOf(service)];
    if (pv && !full) {
      pv(requirement);
      return { ok: true, result: null };
    }
    const result = run(requirement, limits);
    if (result && typeof result.then === "function") return result.then((r) => ({ ok: true, result: r }), fail);
    return { ok: true, result };
  } catch (e) {
    return fail(e);
  }
}

function finish(jobId, service, pre, limits) {
  if (!pre.ok) return pre;
  const qa = qaCheck(engineOf(service) || service, pre.result, limits);
  if (!qa.passed) return { ok: false, code: "QA_FAILED", message: "Self-QA failed", qa };
  const deliverable = buildDeliverable({ jobId, service, version: SERVICE_VERSION, result: pre.result, qa });
  return { ok: true, deliverable, qa, summary: pre.result.summary };
}

/** 처리 + 검수 + 납품물 생성. 비동기 서비스는 Promise 반환 (호출부는 await) */
export function fulfil(jobId, service, requirement, limits) {
  const pre = precheck(service, requirement, limits, { full: true });
  if (pre && typeof pre.then === "function") return pre.then((p) => finish(jobId, service, p, limits));
  return finish(jobId, service, pre, limits);
}
