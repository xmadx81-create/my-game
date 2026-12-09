#!/usr/bin/env python3
"""OriginalLock 이미지 엔진 (결정론 픽셀 처리, 생성형 AI 미사용)

입력: stdin JSON  {"op": "...", ...}   (이미지 인자는 로컬 파일 경로)
출력: stdout JSON {"ok": true, ...} | {"ok": false, "code": "...", "message": "..."}

작업(op)
  check    원본 대비 결과물 검수 (보호영역 변경, 불필요 변경, 색상 변형, 로고 왜곡)
  lock     ① 절대 보존 모드: AI 편집본의 보호영역을 원본 픽셀로 복원 + 100% 일치 검증
  logo     ② 자연 합성 모드: 공식 로고를 크기·회전·원근·곡면·명암 반영해 합성 (로고 자체는 재해석하지 않음)
  recolor  선택 영역 색상만 변경 (나머지 픽셀 100% 동일 검증)
  batch    여러 작업을 한 번에 실행 (예: 동일 로고 10장 일괄 적용)

③ 외형 유지 모드(새 포즈·표정 생성)는 생성형 AI가 필요하므로 이 엔진의 범위 밖이며,
   생성 결과의 검수(check)만 이 엔진이 담당한다.
"""
import hashlib
import json
import math
import os
import sys
import time

import cv2
import numpy as np
from PIL import Image, ImageOps

ENGINE_VERSION = "1.0.0"
MAX_PIXELS = int(os.environ.get("OL_MAX_PIXELS", 16_000_000))  # e2-micro(1GB) 운영 시 4_200_000 권장 (4MP 처리 시 최대 약 360MB)
Image.MAX_IMAGE_PIXELS = MAX_PIXELS


class EngineError(Exception):
    def __init__(self, code, message):
        super().__init__(message)
        self.code = code


# ───────────────────────── 입출력 ─────────────────────────

def load_image(path, name="image"):
    if not path or not os.path.isfile(path):
        raise EngineError("MISSING_INPUT", f"{name}: file not found")
    try:
        im = Image.open(path)
        im = ImageOps.exif_transpose(im)
        im.load()
    except Image.DecompressionBombError:
        raise EngineError("IMAGE_TOO_LARGE", f"{name}: exceeds {MAX_PIXELS} pixels")
    except Exception as e:  # noqa: BLE001
        raise EngineError("BAD_IMAGE", f"{name}: cannot decode image ({type(e).__name__})")
    if im.width * im.height > MAX_PIXELS:
        raise EngineError("IMAGE_TOO_LARGE", f"{name}: exceeds {MAX_PIXELS} pixels")
    has_alpha = im.mode in ("RGBA", "LA", "PA") or (im.mode == "P" and "transparency" in im.info)
    return np.array(im.convert("RGBA")), has_alpha


def save_image(arr, path, keep_alpha=True, fmt="png"):
    os.makedirs(os.path.dirname(path) or ".", exist_ok=True)
    im = Image.fromarray(arr.astype(np.uint8), "RGBA")
    if not keep_alpha:
        im = im.convert("RGB")
    if fmt == "webp":
        im.save(path, "WEBP", lossless=True, quality=100, method=4)
    else:
        im.save(path, "PNG", optimize=False, compress_level=6)
    return path


def file_sha256(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def region_sha256(arr, mask):
    """보호영역 픽셀 지문: 좌표 순서대로 RGBA 바이트를 해시 → 원본·결과 값이 같으면 픽셀 동일 증명"""
    h = hashlib.sha256()
    h.update(np.ascontiguousarray(mask).tobytes())
    h.update(np.ascontiguousarray(arr[mask]).tobytes())
    return h.hexdigest()


def out_path(req, name):
    ext = "webp" if req.get("format") == "webp" else "png"
    return os.path.join(req.get("out_dir") or ".", f"{name}.{ext}")


# ───────────────────────── 마스크 ─────────────────────────

def _scale_pts(pts, w, h, ratio):
    return [(x * w, y * h) if ratio else (x, y) for x, y in pts]


def build_mask(spec, w, h, name="mask"):
    """마스크 사양 → bool 배열. 지원: rects, polygons, ellipses, image(흰색=선택), template(로고 자동탐지), invert, dilate, units"""
    if spec is None:
        return None
    if not isinstance(spec, dict):
        raise EngineError("BAD_MASK", f"{name}: must be an object")
    ratio = spec.get("units") == "ratio"
    m = np.zeros((h, w), np.uint8)
    used = False
    for r in spec.get("rects") or []:
        if len(r) != 4:
            raise EngineError("BAD_MASK", f"{name}: rect needs [x, y, w, h]")
        x, y, rw, rh = r
        if ratio:
            x, y, rw, rh = x * w, y * h, rw * w, rh * h
        x0, y0 = max(0, int(round(x))), max(0, int(round(y)))
        x1, y1 = min(w, int(round(x + rw))), min(h, int(round(y + rh)))
        if x1 > x0 and y1 > y0:
            m[y0:y1, x0:x1] = 255
        used = True
    for poly in spec.get("polygons") or []:
        if len(poly) < 3:
            raise EngineError("BAD_MASK", f"{name}: polygon needs >= 3 points")
        pts = np.array(_scale_pts(poly, w, h, ratio), np.float64).round().astype(np.int32)
        cv2.fillPoly(m, [pts], 255)
        used = True
    for e in spec.get("ellipses") or []:
        if len(e) != 4:
            raise EngineError("BAD_MASK", f"{name}: ellipse needs [cx, cy, rx, ry]")
        cx, cy, rx, ry = e
        if ratio:
            cx, cy, rx, ry = cx * w, cy * h, rx * w, ry * h
        cv2.ellipse(m, (int(round(cx)), int(round(cy))), (max(1, int(round(rx))), max(1, int(round(ry)))), 0, 0, 360, 255, -1)
        used = True
    if spec.get("image"):
        mi, _ = load_image(spec["image"], f"{name}.image")
        if mi.shape[:2] != (h, w):
            mi = cv2.resize(mi, (w, h), interpolation=cv2.INTER_NEAREST)
        # 알파가 있으면 알파, 없으면 밝기 기준 (흰색 = 선택)
        sel = mi[..., 3] > 127 if (mi[..., 3] < 255).any() and (mi[..., 3] > 0).any() and (mi[..., :3].std() < 1) else cv2.cvtColor(mi[..., :3], cv2.COLOR_RGB2GRAY) > 127
        m[sel] = 255
        used = True
    if spec.get("template_mask") is not None:
        m[spec["template_mask"]] = 255
        used = True
    if not used:
        raise EngineError("BAD_MASK", f"{name}: no shapes (use rects, polygons, ellipses, image or template)")
    d = int(spec.get("dilate") or 0)
    if d > 0:
        m = cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * d + 1, 2 * d + 1)))
    elif d < 0:
        m = cv2.erode(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (-2 * d + 1, -2 * d + 1)))
    mask = m > 0
    if spec.get("invert"):
        mask = ~mask
    return mask


def resolve_mask(spec, base_rgba, name):
    """template 사양이면 base 이미지에서 로고를 찾아 마스크로 변환"""
    if spec is None:
        return None, None
    h, w = base_rgba.shape[:2]
    found = None
    if isinstance(spec, dict) and spec.get("template"):
        logo, _ = load_image(spec["template"], f"{name}.template")
        found = find_template_multi(base_rgba, logo, int(spec.get("instances", 1)), float(spec.get("min_score", 0.6)))
        if not found:
            best = find_template(base_rgba, logo)["score"]
            raise EngineError("TEMPLATE_NOT_FOUND", f"{name}: template not found (best score {best:.2f})")
        spec = dict(spec)
        tm = np.zeros((h, w), bool)
        for f in found:
            tm |= f.pop("_mask")
        spec["template_mask"] = tm
    mask = build_mask(spec, w, h, name)
    return mask, found


# ───────────────────────── 분석 도구 ─────────────────────────

def to_gray(rgba):
    return cv2.cvtColor(rgba[..., :3], cv2.COLOR_RGB2GRAY)


def ssim(a, b, mask=None):
    a = a.astype(np.float64)
    b = b.astype(np.float64)
    c1, c2 = (0.01 * 255) ** 2, (0.03 * 255) ** 2
    blur = lambda x: cv2.GaussianBlur(x, (7, 7), 1.5)  # noqa: E731
    mu_a, mu_b = blur(a), blur(b)
    sa = blur(a * a) - mu_a ** 2
    sb = blur(b * b) - mu_b ** 2
    sab = blur(a * b) - mu_a * mu_b
    smap = ((2 * mu_a * mu_b + c1) * (2 * sab + c2)) / ((mu_a ** 2 + mu_b ** 2 + c1) * (sa + sb + c2))
    if mask is not None:
        if not mask.any():
            return None
        return float(smap[mask].mean())
    return float(smap.mean())


def delta_e(a_rgb, b_rgb):
    """CIE76 ΔE (Lab). 2.3 ≈ 육안 식별 한계"""
    la = cv2.cvtColor(a_rgb.astype(np.float32) / 255.0, cv2.COLOR_RGB2LAB)
    lb = cv2.cvtColor(b_rgb.astype(np.float32) / 255.0, cv2.COLOR_RGB2LAB)
    return np.sqrt(((la - lb) ** 2).sum(-1)), la, lb


def find_template(img_rgba, tpl_rgba, max_side=900, coarse_side=360):
    """다중 배율 템플릿 매칭 (알파 마스크 사용). 회전된 로고는 탐지 대상 아님
    1단계: 저해상도(360px)에서 전 배율 탐색 → 2단계: 상위 후보 주변만 작업 해상도에서 정밀 탐색"""
    ih, iw = img_rgba.shape[:2]
    th, tw = tpl_rgba.shape[:2]
    tgray = to_gray(tpl_rgba)
    talpha = tpl_rgba[..., 3]
    has_alpha = bool((talpha < 250).any())
    none = {"score": 0.0, "bbox": None, "scale": None, "_mask": np.zeros((ih, iw), bool)}
    gray = to_gray(img_rgba)
    k = min(1.0, max_side / max(ih, iw))
    img = cv2.resize(gray, (int(iw * k), int(ih * k)), interpolation=cv2.INTER_AREA) if k < 1 else gray
    kc = min(1.0, coarse_side / max(ih, iw))
    small = cv2.resize(gray, (max(1, int(iw * kc)), max(1, int(ih * kc))), interpolation=cv2.INTER_AREA)
    lo = max(20 / min(th, tw), 0.01)  # 원본 해상도 기준 최소 20px (작은 오탐 방지)
    hi = min(ih / th, iw / tw)
    if hi < lo:
        return none
    per = []
    for s in np.geomspace(lo, hi, 28):
        b = {"score": -1.0}
        _match_at(small, tgray, talpha, has_alpha, tw, th, s * kc, b)
        if b["score"] > -1 and min(b["size"]) >= 6:
            b["s0"] = s
            per.append(b)
    best = {"score": -1.0}
    for c in sorted(per, key=lambda b: -b["score"])[:3]:
        # 후보 위치 주변 ROI에서 원래 배율 ±15%를 정밀 탐색
        cx, cy = c["loc"][0] / kc * k, c["loc"][1] / kc * k
        cw, ch = c["size"][0] / kc * k, c["size"][1] / kc * k
        pad = 0.25 * max(cw, ch) + 6
        x0, y0 = max(0, int(cx - pad)), max(0, int(cy - pad))
        x1, y1 = min(img.shape[1], int(cx + cw * 1.2 + pad)), min(img.shape[0], int(cy + ch * 1.2 + pad))
        roi = img[y0:y1, x0:x1]
        local = {"score": -1.0}
        for s in np.geomspace(c["s0"] / 1.15, min(hi, c["s0"] * 1.15), 13):
            _match_at(roi, tgray, talpha, has_alpha, tw, th, s * k, local)
        if local["score"] > best["score"]:
            best = dict(local)
            best["loc"] = (local["loc"][0] + x0, local["loc"][1] + y0)
    if best["score"] < 0:
        return none
    x, y = best["loc"]
    nw, nh = best["size"]
    bx, by, bw, bh = x / k, y / k, nw / k, nh / k
    bbox = [int(round(bx)), int(round(by)), int(round(bw)), int(round(bh))]
    mask = np.zeros((ih, iw), bool)
    ta = cv2.resize(talpha, (max(1, bbox[2]), max(1, bbox[3])), interpolation=cv2.INTER_NEAREST) > 127 if has_alpha else np.ones((bbox[3], bbox[2]), bool)
    y0, x0 = max(0, bbox[1]), max(0, bbox[0])
    y1, x1 = min(ih, bbox[1] + bbox[3]), min(iw, bbox[0] + bbox[2])
    mask[y0:y1, x0:x1] = ta[y0 - bbox[1]:y1 - bbox[1], x0 - bbox[0]:x1 - bbox[0]]
    return {"score": round(best["score"], 4), "bbox": bbox, "scale": round(bw / tw, 4), "_mask": mask}


def _match_at(img, tgray, talpha, has_alpha, tw, th, s, best):
    if True:
        nw, nh = max(1, int(round(tw * s))), max(1, int(round(th * s)))
        if nw > img.shape[1] or nh > img.shape[0]:
            return
        t = cv2.resize(tgray, (nw, nh), interpolation=cv2.INTER_AREA)
        if t.std() < 1:
            return
        if has_alpha:
            ma = (cv2.resize(talpha, (nw, nh), interpolation=cv2.INTER_AREA) > 127).astype(np.uint8)
            if ma.sum() < 16:
                return
            res = cv2.matchTemplate(img, t, cv2.TM_CCOEFF_NORMED, mask=ma)
        else:
            res = cv2.matchTemplate(img, t, cv2.TM_CCOEFF_NORMED)
        res = np.nan_to_num(res, nan=-1.0, posinf=-1.0, neginf=-1.0)
        _, mx, _, loc = cv2.minMaxLoc(res)
        if mx > best["score"]:
            best.update({"score": float(mx), "loc": loc, "size": (nw, nh), "s": float(s)})


def find_template_multi(img_rgba, tpl_rgba, n=1, min_score=0.6):
    """같은 로고가 여러 곳(가슴·포스터 등)에 있을 때: 찾은 자리를 지우고 반복 탐색"""
    n = max(1, min(int(n), 10))
    work = img_rgba.copy()
    out = []
    for _ in range(n):
        f = find_template(work, tpl_rgba)
        if f["score"] < min_score or not f["bbox"]:
            break
        x, y, bw, bh = f["bbox"]
        region = work[max(0, y):y + bh, max(0, x):x + bw]
        region[...] = region.reshape(-1, 4).mean(0).astype(np.uint8)
        out.append(f)
    return out


def logo_fidelity(img_rgba, logo_rgba, bbox):
    """찾은 위치의 로고를 공식 로고와 비교: 구조(SSIM), 윤곽(엣지 IoU), 색상(ΔE)"""
    x, y, w, h = bbox
    ih, iw = img_rgba.shape[:2]
    if w < 4 or h < 4 or x < 0 or y < 0 or x + w > iw or y + h > ih:
        return None
    crop = img_rgba[y:y + h, x:x + w]
    ref = cv2.resize(logo_rgba, (w, h), interpolation=cv2.INTER_AREA)
    alpha = ref[..., 3] > 127
    if alpha.sum() < 16:
        return None
    # 투명 영역은 크롭 배경으로 채워 순수 로고 형태만 비교
    a = ref[..., 3:4].astype(np.float64) / 255
    ref_rgb = (ref[..., :3] * a + crop[..., :3] * (1 - a)).astype(np.uint8)
    g1, g2 = cv2.cvtColor(ref_rgb, cv2.COLOR_RGB2GRAY), cv2.cvtColor(crop[..., :3], cv2.COLOR_RGB2GRAY)
    s = ssim(g1, g2, alpha)
    e1, e2 = cv2.Canny(g1, 60, 160) > 0, cv2.Canny(g2, 60, 160) > 0
    k = np.ones((3, 3), np.uint8)
    e1d, e2d = cv2.dilate(e1.astype(np.uint8), k) > 0, cv2.dilate(e2.astype(np.uint8), k) > 0
    inter = (e1 & e2d).sum() + (e2 & e1d).sum()
    union = e1.sum() + e2.sum()
    edge_iou = float(inter / union) if union else 1.0
    de, _, _ = delta_e(ref_rgb, crop[..., :3])
    return {"ssim": round(s, 4), "edge_match": round(edge_iou, 4), "mean_delta_e": round(float(de[alpha].mean()), 2)}


def components(mask, min_px=16, limit=50):
    n, _, stats, _ = cv2.connectedComponentsWithStats(mask.astype(np.uint8), connectivity=8)
    out = []
    for i in range(1, n):
        x, y, w, h, a = (int(v) for v in stats[i])
        if a >= min_px:
            out.append({"bbox": [x, y, w, h], "pixels": a})
    out.sort(key=lambda r: -r["pixels"])
    return out[:limit], len(out)


def match_size(img, ref, warnings, name):
    h, w = ref.shape[:2]
    if img.shape[:2] != (h, w):
        warnings.append(f"{name} size {img.shape[1]}x{img.shape[0]} differs from original {w}x{h}; resized to original")
        img = cv2.resize(img, (w, h), interpolation=cv2.INTER_AREA if img.shape[0] > h else cv2.INTER_CUBIC)
    return img


def auto_align(src, ref, exclude=None):
    """ORB 특징점 + RANSAC 호모그래피로 AI 결과물의 미세한 위치 어긋남 보정"""
    g1, g2 = to_gray(src), to_gray(ref)
    orb = cv2.ORB_create(4000)
    m2 = None if exclude is None else (~exclude).astype(np.uint8) * 255
    k1, d1 = orb.detectAndCompute(g1, None)
    k2, d2 = orb.detectAndCompute(g2, m2)
    if d1 is None or d2 is None or len(k1) < 20 or len(k2) < 20:
        return src, {"applied": False, "reason": "not enough features"}
    matches = cv2.BFMatcher(cv2.NORM_HAMMING, crossCheck=True).match(d1, d2)
    if len(matches) < 20:
        return src, {"applied": False, "reason": "not enough matches"}
    p1 = np.float32([k1[m.queryIdx].pt for m in matches])
    p2 = np.float32([k2[m.trainIdx].pt for m in matches])
    H, inl = cv2.findHomography(p1, p2, cv2.RANSAC, 3.0)
    if H is None:
        return src, {"applied": False, "reason": "no homography"}
    ninl = int(inl.sum())
    ratio = ninl / len(matches)
    sx = math.hypot(H[0, 0], H[1, 0])
    shift = math.hypot(H[0, 2], H[1, 2])
    if ninl < 25 or ratio < 0.25 or not (0.8 < sx < 1.25):
        return src, {"applied": False, "reason": "unreliable alignment", "inliers": ninl}
    if shift < 0.5 and abs(sx - 1) < 0.002 and abs(H[0, 1]) < 0.002:
        return src, {"applied": False, "reason": "already aligned", "inliers": ninl}
    h, w = ref.shape[:2]
    out = cv2.warpPerspective(src, H, (w, h), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
    return out, {"applied": True, "inliers": ninl, "inlier_ratio": round(ratio, 3), "shift_px": round(shift, 2), "scale": round(sx, 4)}


def overlay_report(base, changed, protect=None, edit=None, boxes=(), violation=None):
    """검수 이미지: 결과물을 흐리게 깔고 위반 변경(보호영역·허용영역 밖) 빨강, 허용된 변경 연노랑,
    보호영역 테두리 녹색, 허용 편집영역 파랑"""
    g = to_gray(base)
    vis = np.dstack([g, g, g]).astype(np.float32) * 0.55 + 255 * 0.45 * 0.35
    vis = vis.astype(np.uint8)
    bad = changed if violation is None else violation
    ok = changed & ~bad
    vis[ok] = (0.6 * vis[ok] + 0.4 * np.array([250, 214, 120])).astype(np.uint8)
    vis[bad] = (0.35 * vis[bad] + 0.65 * np.array([230, 30, 30])).astype(np.uint8)
    for m, col in ((protect, (20, 170, 60)), (edit, (40, 110, 230))):
        if m is not None and m.any():
            cs, _ = cv2.findContours(m.astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
            cv2.drawContours(vis, cs, -1, col, max(2, base.shape[1] // 500))
    for b in boxes:
        x, y, w, h = b["bbox"]
        cv2.rectangle(vis, (x, y), (x + w, y + h), (255, 200, 0), max(1, base.shape[1] // 800))
    return np.dstack([vis, np.full(vis.shape[:2], 255, np.uint8)])


# ───────────────────────── 작업: check ─────────────────────────

def op_check(req):
    t0 = time.time()
    warnings = []
    orig, _ = load_image(req.get("original"), "original")
    cand, _ = load_image(req.get("candidate"), "candidate")
    cand = match_size(cand, orig, warnings, "candidate")
    protect, ptpl = resolve_mask(req.get("protect"), orig, "protect")
    edit, _ = resolve_mask(req.get("edit"), orig, "edit")
    align = {"applied": False, "reason": "disabled"}
    if req.get("align") == "auto":
        cand, align = auto_align(cand, orig, None)
    noise = int(req.get("noise_tolerance", 10))
    diff = np.abs(orig.astype(np.int16) - cand.astype(np.int16)).max(-1)
    changed = diff > noise
    changed = cv2.morphologyEx(changed.astype(np.uint8), cv2.MORPH_OPEN, np.ones((2, 2), np.uint8)) > 0
    h, w = diff.shape
    total = h * w
    result = {"size": [w, h], "changed_ratio": round(float(changed.mean()), 6), "alignment": align}
    reasons = []

    if protect is not None:
        n = int(protect.sum())
        exact_changed = int((diff[protect] > 0).sum())
        visible = int(changed[protect].sum())
        threshold = float(req.get("protect_threshold", 1.0))
        match = 1 - exact_changed / n if n else 1.0
        result["protect"] = {
            "pixels": n,
            "pixel_match_ratio": round(match, 6),
            "changed_pixels": exact_changed,
            "visibly_changed_pixels": visible,
            "max_channel_diff": int(diff[protect].max()) if n else 0,
            "passed": match >= threshold,
        }
        if ptpl:
            result["protect"]["template"] = ptpl
        if match < threshold:
            reasons.append(f"protected region changed: {exact_changed} px ({(1 - match) * 100:.3f}%)")

    allowed = np.zeros_like(changed) if edit is None else edit
    unwanted = changed & ~allowed
    if protect is not None:
        unwanted_outside = unwanted & ~protect
    else:
        unwanted_outside = unwanted
    max_unwanted = float(req.get("max_unwanted_ratio", 0.005 if edit is not None else 1.0))
    uratio = float(unwanted_outside.sum() / max(1, total - (int(allowed.sum()))))
    regions, nreg = components(unwanted, int(req.get("min_region_px", 24)))
    result["unwanted_changes"] = {
        "ratio": round(uratio, 6),
        "limit": max_unwanted,
        "regions": regions,
        "region_count": nreg,
        "evaluated": edit is not None,
    }
    if edit is not None and uratio > max_unwanted:
        reasons.append(f"changes outside the allowed edit area: {uratio * 100:.2f}% of pixels in {nreg} regions")

    de, la, lb = delta_e(orig[..., :3], cand[..., :3])
    stable = ~allowed
    if stable.any():
        result["color"] = {
            "mean_delta_e_outside_edit": round(float(de[stable].mean()), 3),
            "p95_delta_e_outside_edit": round(float(np.percentile(de[stable], 95)), 3),
            "color_cast_ab": [round(float((lb[..., 1] - la[..., 1])[stable].mean()), 3), round(float((lb[..., 2] - la[..., 2])[stable].mean()), 3)],
        }
        if edit is not None and result["color"]["mean_delta_e_outside_edit"] > float(req.get("max_delta_e", 3.0)):
            reasons.append(f"global color shift outside edit area (mean dE {result['color']['mean_delta_e_outside_edit']})")

    if req.get("logo"):
        logo, _ = load_image(req["logo"], "logo")
        fo = find_template(orig, logo)
        fc = find_template(cand, logo)
        fo.pop("_mask")
        fc.pop("_mask")
        lres = {"in_original": fo, "in_candidate": fc}
        if fc["bbox"]:
            fid = logo_fidelity(cand, logo, fc["bbox"])
            lres["fidelity"] = fid
            base = logo_fidelity(orig, logo, fo["bbox"]) if fo["bbox"] else None
            lres["baseline_in_original"] = base
            # 기준: 절대 임계값 또는 원본 속 로고 품질 대비 하락폭 (원본 자체의 리샘플링 차이를 오탐하지 않도록)
            need = float(req.get("min_logo_ssim", 0.85))
            if base:
                need = min(need, base["ssim"] - 0.05)
            ok = fc["score"] >= 0.6 and fid and fid["ssim"] >= need and fid["edge_match"] >= 0.6
            lres["verdict"] = "OK" if ok else ("DISTORTED" if fc["score"] >= 0.4 else "MISSING")
        else:
            lres["verdict"] = "MISSING"
        if lres["verdict"] != "OK":
            reasons.append(f"logo {lres['verdict'].lower()} in candidate")
        result["logo"] = lres

    report = out_path(req, "check_report")
    violation = np.zeros_like(changed)
    if protect is not None:
        violation |= changed & protect
    if edit is not None:
        violation |= unwanted
    elif protect is None:
        violation = changed  # 기준 영역이 없으면 모든 변경을 표시
    save_image(overlay_report(cand, changed, protect, edit, regions[:20] if edit is not None or protect is None else [], violation), report)
    verdict = "PASS" if not reasons else "FAIL"
    return {
        "verdict": verdict,
        "reasons": reasons,
        "checks": result,
        "outputs": {"report_image": report},
        "warnings": warnings,
        "ms": int((time.time() - t0) * 1000),
    }


# ───────────────────────── 작업: lock (절대 보존) ─────────────────────────

def op_lock(req):
    t0 = time.time()
    warnings = []
    orig, has_alpha = load_image(req.get("original"), "original")
    edited, _ = load_image(req.get("edited"), "edited")
    edited = match_size(edited, orig, warnings, "edited")
    protect, ptpl = resolve_mask(req.get("protect"), orig, "protect")
    if protect is None or not protect.any():
        raise EngineError("BAD_MASK", "protect: empty mask")
    align = {"applied": False, "reason": "disabled"}
    if req.get("align", "auto") == "auto":
        edited, align = auto_align(edited, orig, None)
    # 잔여물 정리: AI가 로고를 번지게 다시 그리면 원래 로고 바깥에도 잉크가 남음 →
    # 보호영역 주변 halo_px 안에서 원본과 크게 다른 픽셀(halo_threshold 초과)도 원본으로 복원
    halo = int(req.get("halo_px", 8))
    residue_px = 0
    if halo > 0:
        ring = cv2.dilate(protect.astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * halo + 1, 2 * halo + 1))).astype(bool) & ~protect
        d = np.abs(orig.astype(np.int16) - edited.astype(np.int16)).max(-1)
        residue = ring & (d > int(req.get("halo_threshold", 40)))
        residue = cv2.morphologyEx(residue.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8)).astype(bool) & ring
        residue_px = int(residue.sum())
        protect = protect | residue
    result = edited.copy()
    result[protect] = orig[protect]
    feather = int(req.get("feather", 0))
    band = np.zeros_like(protect)
    if feather > 0:
        # 보호영역 바깥쪽으로만 경계를 부드럽게 (보호영역 내부 픽셀은 손대지 않음)
        dist = cv2.distanceTransform((~protect).astype(np.uint8), cv2.DIST_L2, 5)
        band = (~protect) & (dist <= feather)
        wgt = (1 - dist[band] / (feather + 1))[:, None]
        result[band] = (wgt * orig[band] + (1 - wgt) * edited[band]).round().astype(np.uint8)
    path = save_image(result, out_path(req, "locked"), keep_alpha=has_alpha or req.get("format") == "webp", fmt=req.get("format", "png"))
    # 저장된 파일을 다시 읽어 검증 (인코딩 손실 여부까지 확인)
    reread, _ = load_image(path, "result")
    if not has_alpha:
        reread[..., 3] = orig[..., 3]
    same = (reread[protect] == orig[protect]).all(-1)
    match = float(same.mean())
    outside = ~protect & ~band
    kept = float((reread[outside] == edited[outside]).all(-1).mean()) if outside.any() else 1.0
    ring = cv2.dilate(protect.astype(np.uint8), np.ones((5, 5), np.uint8)).astype(bool) & ~protect
    seam = float(np.abs(orig[ring, :3].astype(int) - edited[ring, :3].astype(int)).mean()) if ring.any() else 0.0
    if seam > 25 and feather == 0:
        warnings.append(f"visible seam likely at protected boundary (mean diff {seam:.1f}); consider feather 2-6 or align")
    verification = {
        "mode": "absolute_preservation",
        "protect_pixels": int(protect.sum()),
        "residue_pixels_restored": residue_px,
        "pixel_match_ratio": round(match, 6),
        "passed": match == 1.0,
        "protect_sha256_original": region_sha256(orig, protect),
        "protect_sha256_result": region_sha256(reread, protect),
        "edited_pixels_kept_ratio": round(kept, 6),
        "feather_px": feather,
        "seam_mean_diff": round(seam, 2),
        "alignment": align,
    }
    if ptpl:
        verification["template"] = ptpl
    if not verification["passed"]:
        raise EngineError("VERIFY_FAILED", f"protected pixels not identical ({match * 100:.4f}%)")
    mask_path = out_path(req, "protect_mask")
    save_image(np.dstack([protect.astype(np.uint8) * 255] * 3 + [np.full(protect.shape, 255, np.uint8)]), mask_path)
    return {
        "verdict": "PASS",
        "outputs": {"image": path, "mask": mask_path},
        "verification": verification,
        "result_sha256": file_sha256(path),
        "warnings": warnings,
        "ms": int((time.time() - t0) * 1000),
    }


# ───────────────────────── 작업: logo (자연 합성) ─────────────────────────

def _prepare_logo(logo, remove_bg):
    logo = logo.astype(np.float32)
    if remove_bg and (logo[..., 3] >= 255).all():
        rgb = logo[..., :3]
        if remove_bg == "white":
            key = np.array([255, 255, 255], np.float32)
        else:  # auto: 테두리 평균색
            edge = np.concatenate([rgb[0], rgb[-1], rgb[:, 0], rgb[:, -1]])
            key = np.median(edge, axis=0)
        dist = np.sqrt(((rgb - key) ** 2).sum(-1))
        logo[..., 3] = np.clip((dist - 12) / 30, 0, 1) * 255
    return logo


def _curve_logo(logo, curve):
    """원통 곡면(모자·컵·소매 등) 근사: 가장자리 수평 압축 + 아치형 수직 오프셋"""
    if abs(curve) < 1e-3:
        return logo
    h, w = logo.shape[:2]
    a = abs(curve) * (math.pi / 2.4)
    arch = curve * 0.12 * h
    pad = int(math.ceil(abs(arch))) + 1
    H = h + pad
    u = np.linspace(-1, 1, w, dtype=np.float32)
    src_u = np.arcsin(np.clip(u * math.sin(a), -1, 1)) / a
    map_x = np.tile(((src_u + 1) / 2 * (w - 1)).astype(np.float32), (H, 1))
    dy = (arch * (1 - u ** 2)).astype(np.float32)
    ys = np.arange(H, dtype=np.float32)[:, None]
    offset = pad if arch > 0 else 0
    map_y = ys - offset + dy[None, :]
    out = cv2.remap(logo, map_x, map_y, cv2.INTER_CUBIC, borderMode=cv2.BORDER_CONSTANT, borderValue=(0, 0, 0, 0))
    return out


def _quad(placement, lw, lh, W, H):
    if placement.get("corners"):
        q = np.float32(placement["corners"])
        if q.shape != (4, 2):
            raise EngineError("BAD_PLACEMENT", "corners must be 4 points [TL, TR, BR, BL]")
        if placement.get("units") == "ratio":
            q = q * np.float32([W, H])
        return q, "perspective"
    width = placement.get("width")
    if width is None:
        raise EngineError("BAD_PLACEMENT", "placement needs width (+x,y or cx,cy) or corners")
    ratio = placement.get("units") == "ratio"
    wpx = float(width) * (W if ratio else 1)
    hpx = wpx * lh / lw  # 비율 고정: 로고 형태를 늘이거나 찌그러뜨리지 않음
    if "cx" in placement:
        cx = float(placement["cx"]) * (W if ratio else 1)
        cy = float(placement["cy"]) * (H if ratio else 1)
    else:
        cx = float(placement.get("x", 0)) * (W if ratio else 1) + wpx / 2
        cy = float(placement.get("y", 0)) * (H if ratio else 1) + hpx / 2
    ang = math.radians(float(placement.get("rotation", 0)))
    c, s = math.cos(ang), math.sin(ang)
    pts = []
    for dx, dy in ((-wpx / 2, -hpx / 2), (wpx / 2, -hpx / 2), (wpx / 2, hpx / 2), (-wpx / 2, hpx / 2)):
        pts.append((cx + dx * c - dy * s, cy + dx * s + dy * c))
    return np.float32(pts), ("rotated" if abs(ang) > 1e-6 else "scaled")


def composite_logo(target, logo_rgba, spec):
    H, W = target.shape[:2]
    logo = _prepare_logo(logo_rgba, spec.get("remove_bg"))
    lh0, lw0 = logo_rgba.shape[:2]
    quad, kind = _quad(spec.get("placement") or {}, lw0, lh0, W, H)
    # 축소 배치면 먼저 면적평균 축소 (원근 워핑만으로 축소하면 계단·모아레 발생)
    placed = max(np.linalg.norm(quad[1] - quad[0]), np.linalg.norm(quad[2] - quad[3]))
    k = placed / lw0
    if k < 0.9:
        a = logo[..., 3:4] / 255.0
        pm = np.dstack([logo[..., :3] * a, logo[..., 3:4]]).astype(np.float32)
        nw, nh = max(2, int(round(lw0 * k))), max(2, int(round(lh0 * k)))
        pm = cv2.resize(pm, (nw, nh), interpolation=cv2.INTER_AREA)
        al = pm[..., 3:4] / 255.0
        logo = np.dstack([np.where(al > 0, pm[..., :3] / np.maximum(al, 1e-6), 0), pm[..., 3:4]]).astype(np.float32)
    sx, sy = logo.shape[1] / lw0, logo.shape[0] / lh0
    curve = float(spec.get("curve", 0))
    logo = _curve_logo(logo, curve)
    lh, lw = logo.shape[:2]
    if curve:
        # 곡면 변형 후 높이가 늘어난 만큼 배치 사각형도 비례 확장
        top, bot = quad[0:2], quad[2:4][::-1]
        ext = (lh - lh0 * sy) / (lh0 * sy)
        if curve > 0:
            top = top - (bot - top) * ext
        else:
            bot = bot + (bot - top) * ext
        quad = np.float32([top[0], top[1], bot[1], bot[0]])
    src = np.float32([[0, 0], [lw, 0], [lw, lh], [0, lh]])
    M = cv2.getPerspectiveTransform(src, quad)
    # 프리멀티플라이 알파로 워핑 → 가장자리 검은 테두리 방지
    a = logo[..., 3:4] / 255.0
    pm = np.dstack([logo[..., :3] * a, logo[..., 3:4]]).astype(np.float32)
    warped = cv2.warpPerspective(pm, M, (W, H), flags=cv2.INTER_LANCZOS4, borderMode=cv2.BORDER_CONSTANT, borderValue=(0, 0, 0, 0))
    alpha = np.clip(warped[..., 3] / 255.0, 0, 1)
    alpha[alpha < 1 / 255] = 0
    rgb = np.where(alpha[..., None] > 0, warped[..., :3] / np.maximum(alpha[..., None], 1e-6), 0)
    rgb = np.clip(rgb, 0, 255)
    foot = alpha > 0
    tgt = target[..., :3].astype(np.float32)
    lum = cv2.cvtColor(target[..., :3], cv2.COLOR_RGB2GRAY).astype(np.float32)
    shade = float(spec.get("shade", 0.0))
    texture = float(spec.get("texture", 0.0))
    if foot.any() and (shade > 0 or texture > 0):
        x, y, bw, bh = cv2.boundingRect(foot.astype(np.uint8))
        sigma = max(1.0, min(bw, bh) / 25)
        base = cv2.GaussianBlur(lum, (0, 0), sigma)
        mean_l = float(base[foot].mean()) or 1.0
        if shade > 0:
            light = np.clip(base / mean_l, 0.35, 1.6)
            rgb = rgb * (1 - shade + shade * light[..., None])
        if texture > 0:
            hp = lum - cv2.GaussianBlur(lum, (0, 0), 1.2)
            rgb = rgb + texture * hp[..., None]
        rgb = np.clip(rgb, 0, 255)
    blend = spec.get("blend", "normal")
    if blend == "multiply":
        rgb = tgt * rgb / 255.0
    opacity = float(spec.get("opacity", 1.0))
    A = (alpha * opacity)[..., None]
    out = target.astype(np.float32).copy()
    out[..., :3] = A * rgb + (1 - A) * tgt
    out[..., 3] = np.maximum(target[..., 3], (alpha * opacity * 255))
    out = np.clip(out.round(), 0, 255).astype(np.uint8)
    out[~foot] = target[~foot]  # 로고 영역 밖 픽셀은 원본 그대로 보장
    # 검증용 변환행렬은 공식 로고 원본 좌표계 기준으로 반환
    M0 = M @ np.diag([sx, sy, 1.0])
    return out, foot, M0, kind, quad


def verify_logo(out, target, logo_rgba, M, foot, spec, kind):
    """역변환으로 합성된 로고를 원래 좌표계로 되돌려 공식 로고와 비교"""
    outside_same = float((out[~foot] == target[~foot]).all(-1).mean()) if (~foot).any() else 1.0
    res = {"outside_pixels_unchanged_ratio": round(outside_same, 6), "transform": kind, "footprint_pixels": int(foot.sum())}
    if abs(float(spec.get("curve", 0))) < 1e-3:
        lh, lw = logo_rgba.shape[:2]
        q = cv2.perspectiveTransform(np.float32([[[0, 0], [lw, 0], [lw, lh], [0, lh]]]), M)[0]
        # 배치된 크기로 공식 로고를 축소한 뒤 비교 (리샘플링 차이를 왜곡으로 오인하지 않도록)
        s = min(1.0, max(np.linalg.norm(q[1] - q[0]), np.linalg.norm(q[2] - q[3])) / lw)
        sw, sh = max(8, int(round(lw * s))), max(8, int(round(lh * s)))
        ref = cv2.resize(logo_rgba, (sw, sh), interpolation=cv2.INTER_AREA)
        Ms = M @ np.diag([lw / sw, lh / sh, 1.0])
        back = cv2.warpPerspective(out, np.linalg.inv(Ms), (sw, sh), flags=cv2.INTER_LINEAR)
        alpha = cv2.erode((ref[..., 3] > 200).astype(np.uint8), np.ones((3, 3), np.uint8)) > 0
        a = ref[..., 3:4].astype(np.float64) / 255
        ref = ref.copy()
        ref[..., :3] = (ref[..., :3] * a + back[..., :3] * (1 - a)).round().astype(np.uint8)  # 투명부는 실제 배경으로
        if alpha.sum() > 16:
            de, _, _ = delta_e(ref[..., :3], back[..., :3])
            res["shape_ssim"] = round(ssim(to_gray(ref), to_gray(back), alpha) or 0.0, 4)
            res["color_mean_delta_e"] = round(float(de[alpha].mean()), 2)
        top = np.linalg.norm(q[1] - q[0])
        left = np.linalg.norm(q[3] - q[0])
        res["placed_aspect_ratio"] = round(float(top / left), 4) if left else None
        res["logo_aspect_ratio"] = round(lw / lh, 4)
    else:
        res["note"] = "curved placement: shape check uses footprint only"
    return res


def op_logo(req):
    t0 = time.time()
    warnings = []
    target, has_alpha = load_image(req.get("target"), "target")
    logo, logo_alpha = load_image(req.get("logo"), "logo")
    if not logo_alpha and not req.get("remove_bg"):
        warnings.append("logo has no transparency; pasted as a rectangle (set remove_bg: 'white' or 'auto', or send a PNG with alpha)")
    lw = logo.shape[1]
    pw = (req.get("placement") or {}).get("width")
    if pw and (req.get("placement") or {}).get("units") != "ratio" and float(pw) > lw * 1.5:
        warnings.append(f"logo upscaled {float(pw) / lw:.1f}x; send a larger or vector-rendered logo for crisp edges")
    out, foot, M, kind, quad = composite_logo(target, logo, req)
    path = save_image(out, out_path(req, "logo_applied"), keep_alpha=has_alpha, fmt=req.get("format", "png"))
    reread, _ = load_image(path, "result")
    if not has_alpha:
        reread[..., 3] = 255
        tcmp = target.copy()
        tcmp[..., 3] = 255
    else:
        tcmp = target
    ver = verify_logo(reread, tcmp, logo, M, foot, req, kind)
    ver["mode"] = "natural_composite"
    ver["quad"] = [[round(float(x), 1), round(float(y), 1)] for x, y in quad]
    ver["passed"] = ver["outside_pixels_unchanged_ratio"] == 1.0
    if not ver["passed"]:
        raise EngineError("VERIFY_FAILED", "pixels outside the logo footprint changed")
    return {"verdict": "PASS", "outputs": {"image": path}, "verification": ver, "result_sha256": file_sha256(path), "warnings": warnings, "ms": int((time.time() - t0) * 1000)}


# ───────────────────────── 작업: recolor (부분 수정) ─────────────────────────

def _hex(c):
    c = str(c).lstrip("#")
    if len(c) == 3:
        c = "".join(ch * 2 for ch in c)
    if len(c) != 6:
        raise EngineError("BAD_COLOR", f"invalid color: {c}")
    return np.array([int(c[i:i + 2], 16) for i in (0, 2, 4)], np.uint8)


def _hsv(rgb):
    return cv2.cvtColor(rgb.reshape(-1, 1, 3).astype(np.float32) / 255.0, cv2.COLOR_RGB2HSV).reshape(rgb.shape)


def op_recolor(req):
    t0 = time.time()
    warnings = []
    img, has_alpha = load_image(req.get("image"), "image")
    H, W = img.shape[:2]
    region, _ = resolve_mask(req.get("region"), img, "region")
    if region is None:
        region = np.ones((H, W), bool)
    protect, _ = resolve_mask(req.get("protect"), img, "protect")
    allowed = region & (~protect if protect is not None else True)
    hsv = _hsv(img[..., :3])
    h, s, v = hsv[..., 0], hsv[..., 1], hsv[..., 2]
    min_s = float(req.get("min_saturation", 0.18))
    min_v = float(req.get("min_value", 0.12))
    if req.get("source_color"):
        src = _hsv(_hex(req["source_color"]).reshape(1, 1, 3))[0, 0]
    else:
        cand = allowed & (s >= min_s) & (v >= min_v)
        if cand.sum() < 16:
            raise EngineError("NO_SELECTION", "no saturated pixels in region; pass source_color")
        hist, edges = np.histogram(h[cand], bins=72, range=(0, 360))
        k = int(hist.argmax())
        hc = (edges[k] + edges[k + 1]) / 2
        near = cand & (np.minimum(np.abs(h - hc), 360 - np.abs(h - hc)) < 10)
        src = np.array([hc, float(np.median(s[near])), float(np.median(v[near]))], np.float32)
    tgt_rgb = _hex(req.get("target_color") or "")
    tgt = _hsv(tgt_rgb.reshape(1, 1, 3))[0, 0]
    tol = float(req.get("hue_tolerance", 18))
    dh = (h - src[0] + 180) % 360 - 180
    sel = allowed & (np.abs(dh) <= tol) & (s >= min_s) & (v >= min_v)
    sel = cv2.morphologyEx(sel.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8)) > 0
    sel = cv2.morphologyEx(sel.astype(np.uint8), cv2.MORPH_OPEN, np.ones((2, 2), np.uint8)) > 0
    sel &= allowed
    if sel.sum() < 16:
        raise EngineError("NO_SELECTION", "no pixels matched source color in region (raise hue_tolerance or check region)")
    # 부드러운 가중치: 색상 거리 기반 + 1px 경계 완화, 단 허용 영역 밖은 0
    wgt = np.clip(1 - (np.abs(dh) - tol * 0.7) / (tol * 0.3 + 1e-6), 0, 1) * sel
    wgt = cv2.GaussianBlur(wgt.astype(np.float32), (3, 3), 0.7) * allowed
    s_ratio = (tgt[1] / src[1]) if src[1] > 1e-3 else 1.0
    v_ratio = (tgt[2] / src[2]) if src[2] > 1e-3 else 1.0
    nh = (tgt[0] + dh) % 360
    ns = np.clip(s * s_ratio, 0, 1)
    nv = np.clip(v * v_ratio, 0, 1)
    new_rgb = cv2.cvtColor(np.dstack([nh, ns, nv]).astype(np.float32), cv2.COLOR_HSV2RGB) * 255
    out = img.copy()
    m = wgt > 1e-4
    out[m, :3] = (wgt[m, None] * new_rgb[m] + (1 - wgt[m, None]) * img[m, :3]).round().clip(0, 255).astype(np.uint8)
    path = save_image(out, out_path(req, "recolored"), keep_alpha=has_alpha, fmt=req.get("format", "png"))
    reread, _ = load_image(path, "result")
    if not has_alpha:
        reread[..., 3] = img[..., 3]
    untouched = ~m
    same = float((reread[untouched] == img[untouched]).all(-1).mean()) if untouched.any() else 1.0
    pver = None
    if protect is not None:
        pver = float((reread[protect] == img[protect]).all(-1).mean()) if protect.any() else 1.0
    ver = {
        "mode": "selective_edit",
        "source_hsv": [round(float(x), 3) for x in src],
        "target_hsv": [round(float(x), 3) for x in tgt],
        "edited_pixels": int(m.sum()),
        "edited_ratio": round(float(m.mean()), 6),
        "unedited_pixels_unchanged_ratio": round(same, 6),
        "protect_pixel_match_ratio": None if pver is None else round(pver, 6),
        "passed": same == 1.0 and (pver is None or pver == 1.0),
    }
    if not ver["passed"]:
        raise EngineError("VERIFY_FAILED", "pixels outside the selection changed")
    if ver["edited_ratio"] > 0.6:
        warnings.append("more than 60% of the image was recolored; narrow the region or hue_tolerance")
    sel_path = out_path(req, "selection")
    save_image(np.dstack([(wgt * 255).astype(np.uint8)] * 3 + [np.full((H, W), 255, np.uint8)]), sel_path)
    return {"verdict": "PASS", "outputs": {"image": path, "selection": sel_path}, "verification": ver, "result_sha256": file_sha256(path), "warnings": warnings, "ms": int((time.time() - t0) * 1000)}


# ───────────────────────── 디스패처 ─────────────────────────

OPS = {"check": op_check, "lock": op_lock, "logo": op_logo, "recolor": op_recolor}


def op_batch(req):
    items = req.get("items") or []
    if not items or len(items) > int(req.get("max_items", 10)):
        raise EngineError("BAD_BATCH", f"items must contain 1-{req.get('max_items', 10)} jobs")
    results = []
    for i, it in enumerate(items):
        it = {**{k: v for k, v in req.items() if k not in ("items", "op")}, **it}
        it["out_dir"] = os.path.join(req.get("out_dir") or ".", f"item{i + 1:02d}")
        results.append(run(it))
    passed = sum(1 for r in results if r.get("ok"))
    return {"verdict": "PASS" if passed == len(results) else ("PARTIAL" if passed else "FAIL"), "passed": passed, "total": len(results), "items": results}


OPS["batch"] = op_batch


def run(req):
    op = req.get("op")
    fn = OPS.get(op)
    if not fn:
        return {"ok": False, "code": "UNKNOWN_OP", "message": f"unknown op: {op}"}
    try:
        res = fn(req)
        return {"ok": True, "op": op, "engine": ENGINE_VERSION, **res}
    except EngineError as e:
        return {"ok": False, "op": op, "code": e.code, "message": str(e)}
    except (cv2.error, ValueError, TypeError, KeyError, IndexError) as e:
        return {"ok": False, "op": op, "code": "PROCESSING_ERROR", "message": f"{type(e).__name__}: {str(e)[:200]}"}


def main():
    raw = sys.stdin.read()
    try:
        req = json.loads(raw)
    except json.JSONDecodeError:
        print(json.dumps({"ok": False, "code": "BAD_REQUEST", "message": "stdin must be JSON"}))
        return 2
    res = run(req)
    print(json.dumps(res, ensure_ascii=False))
    return 0 if res.get("ok") else 1


if __name__ == "__main__":
    sys.exit(main())
