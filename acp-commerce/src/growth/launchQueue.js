// 출시 대기열: 저장소 설정(policy.growth.launchQueue)에 적은 카탈로그 상품을 서버가 자동 출시
// → 서버 접속 없이 코드 배포만으로 신상품 출시 가능. 'auto-launch' 승인 필수, 이미 마켓에 같은 이름이 있으면 등록 없이 기록만(중복 방지)
import { CATALOG, toOffering } from "./catalog.js";
import { registerOfferings, IMAGE_SERVICES } from "../services/index.js";
import { spawnSync } from "node:child_process";
import { DART_SERVICES, kdartReady } from "../services/kdart.js";
import { usageFirstPrice } from "./usageFirst.js";

// 이미지 상품은 엔진 의존성이 서버에 있어야 주문을 처리할 수 있다 → 없으면 출시 보류 (설치 후 다음 기동 때 출시)
let engineOk = null;
export function imageEngineReady(check = () => spawnSync(process.env.OL_PYTHON || "python3", ["-c", "import cv2, numpy, PIL"], { timeout: 20000 }).status === 0) {
  if (engineOk === null) engineOk = check();
  return engineOk;
}

export async function processLaunchQueue({ cfg, store, guard, ops, log = () => {} }) {
  const queue = cfg.policy.growth?.launchQueue || [];
  const results = [];
  for (const service of queue) {
    if (cfg.offerings.some((o) => o.service === service)) continue;
    const c = CATALOG.find((x) => x.service === service && x.status === "ready");
    if (!c) { results.push({ service, result: "not ready in catalog" }); continue; }
    if (IMAGE_SERVICES.has(service)) {
      if (!imageEngineReady()) { results.push({ service, result: "pending image engine (run originallock-setup)" }); continue; }
    }
    if (DART_SERVICES.includes(service) && !(await kdartReady())) { results.push({ service, result: "pending OPENDART_API_KEY (sudo acpctl setkey opendart)" }); continue; }
    if (!guard.isApproved("auto-launch")) { results.push({ service, result: "pending approval (auto-launch)" }); continue; }
    const offering = toOffering(c);
    offering.priceUsdc = usageFirstPrice(service, cfg.policy) ?? offering.priceUsdc; // 사용량 우선 모드: 지정가로 첫 등록
    let id = null;
    const existing = (await ops.listOfferings().catch(() => [])).find((o) => o.name === offering.name);
    if (existing) id = existing.id ?? null;
    else id = (await ops.createOffering(offering))?.id ?? null;
    cfg.offerings.push(offering);
    registerOfferings([offering]);
    (store.state.launched ??= []).push({ service, name: offering.name, id, priceUsdc: offering.priceUsdc, at: new Date().toISOString(), score: null, by: existing ? "launch-queue (already listed)" : "launch-queue" });
    store.save();
    results.push({ service, result: existing ? "recorded (already listed)" : "launched", id });
    log(`[launch-queue] ${offering.name} ${offering.priceUsdc} USDC → ${existing ? "already listed, recorded" : "launched"} (${id})`);
  }
  return results;
}
