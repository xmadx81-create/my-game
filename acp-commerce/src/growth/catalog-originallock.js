// OriginalLock 상품군 (AI 이미지 원본 보존). 2026-12-09 관리자 출시 승인 → status "ready" (권고 시작가)
// launchQueue는 서버에 이미지 엔진(python3+opencv)이 설치된 뒤에만 출시한다 (launchQueue.js의 엔진 점검)
const URL = { type: "string", description: "https URL or data:image/...;base64 URI (PNG/JPEG/WebP, <=15MB, <=4MP e.g. 2048x2048)" };
const MASK = {
  type: "object",
  description: "Region: rects [[x,y,w,h]], polygons [[[x,y],...]], ellipses [[cx,cy,rx,ry]], template_url (auto-find your logo, instances 1-10), mask_url (white=selected); units px|ratio; dilate px",
};
const FORMAT = { type: "string", enum: ["png", "webp"], description: "lossless output (default png)" };
const PLACEMENT = { type: "object", description: "{x,y,width} top-left or {cx,cy,width} center, rotation deg; height follows the logo's own aspect ratio; units px|ratio. Optional: default bottom-right, 16% of image width" };

export const OL_CATALOG = [
  {
    service: "original-check",
    name: "Original Check",
    status: "ready",
    priceUsdc: 0.05,
    slaMinutes: 5,
    keywords: ["image quality verification", "image diff", "logo distortion check", "ai image qa", "protected region check", "brand asset protection"],
    description: "Use before you ship an AI-edited image. Send original + AI result (+ protect region or logo file) -> returns PASS/FAIL with reasons and a red-marked report image: pixel diff, logo distortion score, unwanted-change regions, color shift, optional auto-align. Prevent broken logos reaching customers. SLA 5 min. Deterministic, no generative AI, inputs deleted after the job.",
    requirements: { type: "object", properties: { original_url: URL, candidate_url: URL, protect: MASK, edit: { ...MASK, description: "Area where changes are allowed (others count as unwanted)" }, logo_url: URL, align: { type: "string", enum: ["none", "auto"] }, noise_tolerance: { type: "number" } }, required: ["original_url", "candidate_url"] },
    deliverable: "JSON: {summary{verdict}, result{reasons, checks{protect.pixel_match_ratio, unwanted_changes.regions, color, logo.fidelity}}, images[report_image url, sha256, expiresAt], qa, sha256}",
  },
  {
    service: "original-lock",
    name: "Original Lock",
    status: "ready",
    priceUsdc: 0.1,
    slaMinutes: 5,
    keywords: ["exact pixel preservation", "image region lock", "logo preservation", "masked image editing", "restore original", "inpainting fix"],
    description: "Use when an image model redrew the logo, face or product it should have left alone. Send original + AI-edited image + protect region (or logo file) -> returns a lossless PNG/WebP with the original pixels copied back (never regenerated), small shifts auto-aligned, seam feathered, plus proof: pixel_match_ratio 1.0 and region sha256. Avoid re-rolling generations. SLA 5 min.",
    requirements: { type: "object", properties: { original_url: URL, edited_url: URL, protect: MASK, feather: { type: "number", description: "0-30 px blend outside the protected area" }, align: { type: "string", enum: ["auto", "none"] }, output_format: FORMAT }, required: ["original_url", "edited_url", "protect"] },
    deliverable: "JSON: {summary{verdict, pixelMatchRatio}, result{verification{pixel_match_ratio, protect_sha256_original, protect_sha256_result, alignment}}, images[image, mask], qa, sha256}",
  },
  {
    service: "smart-logo-basic",
    name: "Smart Logo Basic",
    status: "ready",
    priceUsdc: 0.1,
    slaMinutes: 5,
    keywords: ["logo compositing", "add logo to image", "logo placement", "brand asset protection", "watermark logo"],
    description: "Use instead of asking an image model to draw your logo. Send image + official logo file (placement optional, default bottom-right) -> returns a lossless image with the real file placed, aspect ratio locked, letters never redrawn, transparent or white-background logos supported; pixels outside the logo verified identical, JSON report with output sha256. Avoid misspelled AI logos. SLA 5 min. Deterministic.",
    requirements: { type: "object", properties: { target_url: URL, logo_url: URL, placement: PLACEMENT, opacity: { type: "number" }, remove_bg: { type: "string", enum: ["white", "auto"] }, output_format: FORMAT }, required: ["target_url", "logo_url"] },
    deliverable: "JSON: {summary, result{verification{outside_pixels_unchanged_ratio, shape_ssim, color_mean_delta_e, placed_aspect_ratio}}, images[image], qa, sha256}",
  },
  {
    service: "smart-logo-pro",
    name: "Smart Logo Pro",
    status: "ready",
    priceUsdc: 0.3,
    slaMinutes: 5,
    keywords: ["logo compositing", "logo mockup", "logo on shirt", "perspective logo", "product branding", "uniform logo"],
    description: "Use for mockups: your official logo on a shirt, cap, mug, sign or vehicle that looks printed, not pasted. Send image + logo file + placement (4 corners) -> returns the image with perspective, cylinder curve, lighting/shadow and fabric texture applied to the real logo (never AI-redrawn), plus shape_ssim and color delta-E scores; outside pixels unchanged. SLA 5 min.",
    requirements: { type: "object", properties: { target_url: URL, logo_url: URL, placement: { ...PLACEMENT, description: PLACEMENT.description + "; or corners [[x,y]x4] TL,TR,BR,BL for perspective" }, curve: { type: "number", description: "-1..1 cylinder bend" }, shade: { type: "number", description: "0..1 follow scene lighting" }, texture: { type: "number", description: "0..1 fabric/material grain" }, blend: { type: "string", enum: ["normal", "multiply"] }, opacity: { type: "number" }, remove_bg: { type: "string", enum: ["white", "auto"] }, output_format: FORMAT }, required: ["target_url", "logo_url", "placement"] },
    deliverable: "JSON: {summary, result{verification{transform, shape_ssim, color_mean_delta_e, outside_pixels_unchanged_ratio, quad}}, images[image], qa, sha256}",
  },
  {
    service: "selective-edit",
    name: "Selective Edit",
    status: "ready",
    priceUsdc: 0.15,
    slaMinutes: 5,
    keywords: ["precise image editing", "recolor region", "change uniform color", "masked image editing", "color change only"],
    description: "Use to change one color without the model touching anything else (e.g. yellow uniform to red; face, logo, background stay). Send image + target_color (+ region, protect, source_color) -> returns the recolored image + selection mask; shading kept, every unselected pixel verified identical. Avoid regenerating the whole image. SLA 5 min. No generative AI.",
    requirements: { type: "object", properties: { image_url: URL, target_color: { type: "string", description: "#rrggbb" }, source_color: { type: "string", description: "#rrggbb (auto: dominant color in region)" }, region: MASK, protect: MASK, hue_tolerance: { type: "number" }, output_format: FORMAT }, required: ["image_url", "target_color"] },
    deliverable: "JSON: {summary, result{verification{edited_pixels, unedited_pixels_unchanged_ratio, protect_pixel_match_ratio}}, images[image, selection], qa, sha256}",
  },
  {
    service: "brand-batch",
    name: "Brand Batch",
    status: "ready",
    priceUsdc: 0.8,
    slaMinutes: 10,
    keywords: ["batch logo", "bulk branding", "logo on many images", "brand consistency", "catalog branding"],
    description: "Use to brand a whole set at once: the same official logo on up to 10 images per job (Pro options: perspective, curve, lighting, texture). Send one logo file + items -> returns each branded image + a JSON report per image: pixels outside the logo unchanged, logo shape/color scores, sha256. Keep the brand consistent. SLA 10 min. Deterministic, no AI redraw.",
    requirements: { type: "object", properties: { logo_url: URL, items: { type: "array", maxItems: 10, description: "[{target_url, placement?}] (placement optional: default bottom-right, 16% width)" }, curve: { type: "number" }, shade: { type: "number" }, texture: { type: "number" }, remove_bg: { type: "string", enum: ["white", "auto"] }, output_format: FORMAT }, required: ["logo_url", "items"] },
    deliverable: "JSON: {summary{passed,total}, result{items[verification]}, images[item1_image...], qa, sha256}",
  },
];
