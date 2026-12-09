#!/usr/bin/env python3
"""홍보·테스트용 가상 브랜드 샘플 생성 (실존 브랜드·회사 자산 미사용)

가상 브랜드: "NOVA BREW" (커피) — 이 저장소에서 직접 그린 도형·글자만 사용
생성물:
  logo.png              공식 로고 (투명 배경)
  scene.png             원본 장면 (노란 유니폼 + 가슴 로고 + 포스터 + 머그)
  scene_ai.png          "생성형 AI가 수정한 것처럼" 훼손된 장면 (로고 왜곡, 위치 3px 어긋남, 색감 변화)
  mug.png               로고가 없는 제품 사진 (로고 합성용)
  cap.png               로고가 없는 모자 (곡면 합성용)
사용: python3 make_samples.py <out_dir>
"""
import math
import os
import sys

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

FONT = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"


def font(size):
    try:
        return ImageFont.truetype(FONT, size)
    except OSError:
        return ImageFont.load_default()


def make_logo(size=400):
    im = Image.new("RGBA", (int(size * 2.1), size), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    r = size * 0.42
    cx, cy = size * 0.48, size * 0.5
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(24, 46, 92, 255))
    pts = []
    for i in range(10):
        a = -math.pi / 2 + i * math.pi / 5
        rr = r * (0.78 if i % 2 == 0 else 0.33)
        pts.append((cx + rr * math.cos(a), cy + rr * math.sin(a)))
    d.polygon(pts, fill=(245, 176, 38, 255))
    d.text((size * 1.0, size * 0.2), "NOVA", font=font(int(size * 0.3)), fill=(24, 46, 92, 255))
    d.text((size * 1.02, size * 0.56), "BREW", font=font(int(size * 0.26)), fill=(196, 64, 40, 255))
    return im


def gradient(w, h, top, bottom):
    t = np.linspace(0, 1, h)[:, None, None]
    arr = (np.array(top)[None, None] * (1 - t) + np.array(bottom)[None, None] * t).repeat(w, 1)
    return Image.fromarray(arr.astype(np.uint8), "RGB").convert("RGBA")


def make_scene(logo, w=1200, h=800):
    im = gradient(w, h, (226, 222, 214), (186, 180, 170))
    d = ImageDraw.Draw(im)
    # 포스터
    d.rectangle([760, 90, 1110, 470], fill=(250, 248, 240, 255), outline=(60, 60, 60, 255), width=4)
    d.text((790, 380), "OPEN 7AM", font=font(44), fill=(40, 40, 40, 255))
    im.alpha_composite(logo.resize((300, 150), Image.LANCZOS), (785, 150))
    # 인물: 얼굴 + 노란 유니폼 (음영 포함)
    d.ellipse([300, 110, 440, 270], fill=(232, 190, 160, 255))
    d.ellipse([335, 170, 350, 185], fill=(40, 30, 30, 255))
    d.ellipse([390, 170, 405, 185], fill=(40, 30, 30, 255))
    d.arc([340, 200, 400, 240], 20, 160, fill=(120, 50, 50, 255), width=4)
    shirt = Image.new("L", (w, h), 0)
    ImageDraw.Draw(shirt).polygon([(220, 300), (520, 300), (600, 420), (540, 450), (520, 380), (520, 760), (220, 760), (220, 380), (200, 450), (140, 420)], fill=255)
    shade = np.linspace(1.08, 0.72, w)[None, :] * np.linspace(1.0, 0.85, h)[:, None]
    yellow = np.clip(np.array([242, 196, 34])[None, None] * shade[..., None], 0, 255).astype(np.uint8)
    im.paste(Image.fromarray(yellow, "RGB"), (0, 0), shirt)
    d.line([(370, 300), (370, 760)], fill=(170, 130, 20, 255), width=3)
    # 가슴 로고
    im.alpha_composite(logo.resize((150, 75), Image.LANCZOS), (395, 340))
    # 머그
    d.rounded_rectangle([700, 560, 860, 740], 18, fill=(255, 255, 255, 255), outline=(150, 150, 150, 255), width=3)
    d.arc([835, 600, 905, 690], 270, 90, fill=(150, 150, 150, 255), width=10)
    return im


def damage_like_ai(scene, logo_boxes):
    """생성형 AI 재생성에서 흔한 훼손을 흉내: 로고 글자 왜곡, 전체 색감·위치 변화, 미세 블러"""
    arr = np.array(scene).astype(np.float32)
    for (x, y, w, h) in logo_boxes:
        roi = arr[y:y + h, x:x + w].copy()
        yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
        mx = xx + 4.5 * np.sin(yy / 7.0)
        my = yy + 3.0 * np.sin(xx / 11.0)
        arr[y:y + h, x:x + w] = cv2.remap(roi, mx, my, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
    arr[..., 0] *= 1.04
    arr[..., 2] *= 0.95
    arr = np.clip(arr, 0, 255)
    M = np.float32([[1, 0, 3], [0, 1, 2]])
    arr = cv2.warpAffine(arr, M, (arr.shape[1], arr.shape[0]), borderMode=cv2.BORDER_REPLICATE)
    out = Image.fromarray(arr.astype(np.uint8), "RGBA").filter(ImageFilter.GaussianBlur(0.6))
    return out


def make_mug(w=900, h=700):
    im = gradient(w, h, (70, 80, 96), (34, 38, 46))
    a = np.array(im).astype(np.float32)
    x0, x1, y0, y1 = 250, 650, 170, 600
    xs = np.linspace(-1, 1, x1 - x0)
    light = (0.55 + 0.45 * np.cos((xs - 0.35) * 1.6)).clip(0.2, 1.0)
    body = (np.array([236, 233, 226])[None, :] * light[:, None])
    a[y0:y1, x0:x1, :3] = body[None, :, :]
    noise = np.random.default_rng(7).normal(0, 3, (y1 - y0, x1 - x0, 1))
    a[y0:y1, x0:x1, :3] += noise
    im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), "RGBA")
    d = ImageDraw.Draw(im)
    d.ellipse([x0, y0 - 30, x1, y0 + 30], fill=(214, 210, 202, 255), outline=(150, 146, 140, 255), width=3)
    d.ellipse([x0 + 18, y0 - 20, x1 - 18, y0 + 20], fill=(70, 44, 30, 255))
    d.arc([x1 - 60, 260, x1 + 110, 480], 280, 80, fill=(210, 206, 198, 255), width=34)
    return im


def make_cap(w=900, h=700):
    im = gradient(w, h, (232, 234, 238), (200, 204, 210))
    d = ImageDraw.Draw(im)
    d.chord([200, 160, 700, 620], 180, 360, fill=(30, 36, 48, 255))
    d.ellipse([170, 360, 730, 470], fill=(22, 26, 36, 255))
    a = np.array(im).astype(np.float32)
    xs = np.linspace(-1, 1, w)
    light = (1.15 - 0.45 * xs ** 2)[None, :, None]
    mask = (a[..., :3].sum(-1) < 200)[..., None]
    a[..., :3] = np.where(mask, a[..., :3] * light, a[..., :3])
    rng = np.random.default_rng(3)
    a[..., :3] += np.where(mask, rng.normal(0, 4, a[..., :3].shape), 0)
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), "RGBA")


def main(out):
    os.makedirs(out, exist_ok=True)
    logo = make_logo()
    logo.save(os.path.join(out, "logo.png"))
    scene = make_scene(logo)
    scene.convert("RGB").save(os.path.join(out, "scene.png"))
    damage_like_ai(scene, [(395, 340, 150, 75), (785, 150, 300, 150)]).convert("RGB").save(os.path.join(out, "scene_ai.png"))
    make_mug().convert("RGB").save(os.path.join(out, "mug.png"))
    make_cap().convert("RGB").save(os.path.join(out, "cap.png"))
    print(out)


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "samples")
