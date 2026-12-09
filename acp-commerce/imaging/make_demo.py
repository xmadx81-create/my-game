#!/usr/bin/env python3
"""홍보용 전후 비교 이미지 + 15초 시연 영상 생성 (가상 브랜드 NOVA BREW만 사용)

사용: python3 make_demo.py <out_dir>
생성물: lock.png, check.png, recolor.png, logo.png, hero.png, demo.mp4 (ffmpeg 있을 때)
"""
import json
import os
import shutil
import subprocess
import sys
import tempfile

from PIL import Image, ImageDraw, ImageFont

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import make_samples  # noqa: E402
import originallock as ol  # noqa: E402

BOLD = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
REG = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
INK, MUTED, BG = (22, 27, 38), (96, 104, 118), (247, 246, 242)
RED, GREEN = (200, 48, 40), (22, 140, 70)


def f(size, bold=True):
    return ImageFont.truetype(BOLD if bold else REG, size)


def run(req):
    r = ol.run(req)
    if not r.get("ok"):
        raise SystemExit(json.dumps(r))
    return r


def tile(path, w, h):
    im = Image.open(path).convert("RGBA")
    im.thumbnail((w, h), Image.LANCZOS)
    canvas = Image.new("RGBA", (w, h), (235, 233, 228, 255))
    canvas.alpha_composite(im, ((w - im.width) // 2, (h - im.height) // 2))
    canvas = canvas.convert("RGB")
    return canvas


def panel(title, items, w=1800, cell=(560, 380)):
    """items: [(image_path, caption, badge_text, badge_color)]"""
    pad = 30
    H = 110 + cell[1] + 110
    c = Image.new("RGB", (w, H), BG)
    d = ImageDraw.Draw(c)
    d.text((pad, 28), title, font=f(40), fill=INK)
    for i, (p, cap, badge, col) in enumerate(items):
        x = pad + i * (cell[0] + pad)
        c.paste(tile(p, *cell), (x, 100))
        d.text((x, 100 + cell[1] + 16), cap, font=f(24, False), fill=MUTED)
        if badge:
            tw = d.textlength(badge, font=f(24))
            d.rounded_rectangle([x + 12, 112, x + 36 + tw, 152], 10, fill=col)
            d.text((x + 24, 117), badge, font=f(24), fill=(255, 255, 255))
    return c


def main(out):
    os.makedirs(out, exist_ok=True)
    tmp = tempfile.mkdtemp(prefix="oldemo-")
    s = os.path.join(tmp, "in")
    make_samples.main(s)
    S = lambda n: os.path.join(s, n)  # noqa: E731
    o = lambda n: os.path.join(tmp, n)  # noqa: E731
    lock = run({"op": "lock", "original": S("scene.png"), "edited": S("scene_ai.png"), "protect": {"template": S("logo.png"), "instances": 2, "dilate": 3}, "feather": 4, "out_dir": o("lock")})
    chk_bad = run({"op": "check", "align": "auto", "noise_tolerance": 24, "original": S("scene.png"), "candidate": S("scene_ai.png"), "protect": {"template": S("logo.png"), "instances": 2, "dilate": 2}, "logo": S("logo.png"), "out_dir": o("chk_bad")})
    chk_ok = run({"op": "check", "original": S("scene.png"), "candidate": lock["outputs"]["image"], "protect": {"template": S("logo.png"), "instances": 2, "dilate": 2}, "logo": S("logo.png"), "out_dir": o("chk_ok")})
    shirt = [[220, 300], [520, 300], [600, 420], [540, 450], [520, 380], [520, 760], [220, 760], [220, 380], [200, 450], [140, 420]]
    rec = run({"op": "recolor", "image": S("scene.png"), "region": {"polygons": [shirt], "dilate": 3}, "source_color": "#f2c422", "target_color": "#d6262b", "protect": {"template": S("logo.png"), "dilate": 0}, "out_dir": o("rec")})
    mug = run({"op": "logo", "target": S("mug.png"), "logo": S("logo.png"), "placement": {"cx": 450, "cy": 390, "width": 300}, "curve": 0.35, "shade": 0.8, "texture": 0.6, "out_dir": o("mug")})
    cap = run({"op": "logo", "target": S("cap.png"), "logo": S("logo.png"), "placement": {"corners": [[330, 250], [560, 240], [565, 345], [335, 352]]}, "shade": 0.6, "texture": 0.5, "out_dir": o("cap")})

    pm = lock["verification"]["pixel_match_ratio"]
    panel("Original Lock: the AI redrew the logo. We put the original pixels back.", [
        (S("scene.png"), "1. Original (official logo)", "ORIGINAL", INK),
        (S("scene_ai.png"), "2. After a generative AI edit", "LOGO BROKEN", RED),
        (lock["outputs"]["image"], f"3. OriginalLock: logo pixels {pm * 100:.0f}% identical", "100% MATCH", GREEN),
    ]).save(os.path.join(out, "lock.png"))
    panel("Original Check: catch what changed before you ship it", [
        (chk_bad["outputs"]["report_image"], f"AI edit: {chk_bad['verdict']}, logo {chk_bad['checks']['logo']['verdict'].lower()}", chk_bad["verdict"], RED),
        (chk_ok["outputs"]["report_image"], f"After Lock: {chk_ok['verdict']} (yellow = allowed changes)", chk_ok["verdict"], GREEN),
        (S("logo.png"), "Reference: your official logo file", "REFERENCE", INK),
    ]).save(os.path.join(out, "check.png"))
    rv = rec["verification"]
    panel("Selective Edit: yellow uniform to red. Nothing else moves.", [
        (S("scene.png"), "Before", "BEFORE", INK),
        (rec["outputs"]["image"], f"After: {rv['edited_ratio'] * 100:.1f}% of pixels changed", "AFTER", GREEN),
        (rec["outputs"]["selection"], f"Mask: rest {rv['unedited_pixels_unchanged_ratio'] * 100:.0f}% identical", "MASK", INK),
    ]).save(os.path.join(out, "recolor.png"))
    panel("Smart Logo: your real logo file, printed on the product", [
        (S("logo.png"), "Official logo file (never redrawn)", "LOGO FILE", INK),
        (mug["outputs"]["image"], "Mug: cylinder curve + lighting + texture", "PRO", GREEN),
        (cap["outputs"]["image"], f"Cap: perspective, shape SSIM {cap['verification']['shape_ssim']:.2f}", "PRO", GREEN),
    ]).save(os.path.join(out, "logo.png"))

    # 랜딩페이지 비교 슬라이더용 개별 이미지
    Image.open(S("scene_ai.png")).convert("RGB").save(os.path.join(out, "ai.png"))
    Image.open(lock["outputs"]["image"]).convert("RGB").save(os.path.join(out, "locked.png"))
    Image.open(chk_bad["outputs"]["report_image"]).convert("RGB").save(os.path.join(out, "report.png"))

    # 히어로 이미지 (랜딩페이지 상단)
    hero = Image.new("RGB", (1600, 640), BG)
    d = ImageDraw.Draw(hero)
    hero.paste(tile(S("scene_ai.png"), 620, 420), (60, 160))
    hero.paste(tile(lock["outputs"]["image"], 620, 420), (920, 160))
    d.text((60, 40), "Let AI create. Keep your originals intact.", font=f(52), fill=INK)
    d.text((60, 108), "AI output (logo redrawn)", font=f(26, False), fill=RED)
    d.text((920, 108), "OriginalLock (pixel-exact original logo)", font=f(26, False), fill=GREEN)
    d.polygon([(720, 340), (820, 370), (720, 400)], fill=INK)
    hero.save(os.path.join(out, "hero.png"))

    # 15초 시연 영상: 장면별 정지 이미지 + 자막 → ffmpeg 연결
    if shutil.which("ffmpeg"):
        scenes = [
            ("Why does AI keep redrawing your logo?", S("scene.png"), "Original"),
            ("Generative edits change what must not change", S("scene_ai.png"), "AI edit: logo distorted"),
            ("Original Check finds every changed pixel", chk_bad["outputs"]["report_image"], "Verdict: FAIL"),
            ("Original Lock restores the real pixels", lock["outputs"]["image"], "Protected region: 100% identical"),
            ("Selective Edit: change only the uniform", rec["outputs"]["image"], "Face, logo, background untouched"),
            ("Smart Logo: the real file, on any product", mug["outputs"]["image"], "Let AI create. Keep your originals intact."),
        ]
        fr = os.path.join(tmp, "frames")
        os.makedirs(fr)
        lst = []
        for i, (title, img, sub) in enumerate(scenes):
            c = Image.new("RGB", (1280, 720), BG)
            dd = ImageDraw.Draw(c)
            c.paste(tile(img, 1000, 520), (140, 110))
            dd.text((60, 30), title, font=f(44), fill=INK)
            dd.text((140, 648), sub, font=f(30, False), fill=GREEN if i >= 3 else (RED if i in (1, 2) else MUTED))
            dd.text((1060, 660), "OriginalLock", font=f(24), fill=MUTED)
            p = os.path.join(fr, f"{i:02d}.png")
            c.save(p)
            lst.append(f"file '{p}'\nduration 2.5")
        lst.append(f"file '{p}'")
        with open(os.path.join(fr, "list.txt"), "w") as fh:
            fh.write("\n".join(lst))
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", os.path.join(fr, "list.txt"),
                        "-vf", "fps=24,format=yuv420p", "-c:v", "libx264", "-crf", "26", "-movflags", "+faststart", os.path.join(out, "demo.mp4")], check=True)
    with open(os.path.join(out, "demo-metrics.json"), "w") as fh:
        json.dump({
            "lock": lock["verification"],
            "check_ai_edit": {"verdict": chk_bad["verdict"], "reasons": chk_bad["reasons"], "logo": chk_bad["checks"]["logo"]},
            "check_after_lock": {"verdict": chk_ok["verdict"], "logo": chk_ok["checks"]["logo"]},
            "recolor": rec["verification"],
            "logo_mug": mug["verification"],
            "logo_cap": cap["verification"],
        }, fh, indent=1)
    shutil.rmtree(tmp, ignore_errors=True)
    print(out)


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "demo")
