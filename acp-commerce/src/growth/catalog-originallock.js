// OriginalLock 상품군 (AI 이미지 원본 보존). status "approval-required":
// 이미지 결과물 공개 호스팅(IMAGE_PUBLIC_BASE)과 출시 승인 전에는 자동 출시 대상이 아님 (growth cycle·launchQueue는 "ready"만 출시)
const URL = { type: "string", description: "https URL or data:image/...;base64 URI (PNG/JPEG/WebP, <=15MB, <=4MP e.g. 2048x2048)" };
const MASK = {
  type: "object",
  description: "Region: rects [[x,y,w,h]], polygons [[[x,y],...]], ellipses [[cx,cy,rx,ry]], template_url (auto-find your logo, instances 1-10), mask_url (white=selected); units px|ratio; dilate px",
};
const FORMAT = { type: "string", enum: ["png", "webp"], description: "lossless output (default png)" };
const PLACEMENT = { type: "object", description: "{x,y,width} top-left or {cx,cy,width} center, rotation deg; height follows the logo's own aspect ratio; units px|ratio" };

export const OL_CATALOG = [
  {
    service: "original-check",
    name: "Original Check",
    status: "approval-required",
    priceUsdc: 0.05,
    slaMinutes: 5,
    keywords: ["image quality verification", "image diff", "logo distortion check", "ai image qa", "protected region check", "brand asset protection"],
    description: "Before you ship an AI-edited image: did it change what it must not? Send original + AI result (+ protect region or your logo file). Pixel diff, logo distortion score, unwanted-change regions, color shift, optional auto-align. PASS/FAIL with reasons + red-marked report image. Deterministic, no generative AI, inputs deleted after the job.",
    requirements: { type: "object", properties: { original_url: URL, candidate_url: URL, protect: MASK, edit: { ...MASK, description: "Area where changes are allowed (others count as unwanted)" }, logo_url: URL, align: { type: "string", enum: ["none", "auto"] }, noise_tolerance: { type: "number" } }, required: ["original_url", "candidate_url"] },
    deliverable: "JSON: {summary{verdict}, result{reasons, checks{protect.pixel_match_ratio, unwanted_changes.regions, color, logo.fidelity}}, images[report_image url, sha256, expiresAt], qa, sha256}",
  },
  {
    service: "original-lock",
    name: "Original Lock",
    status: "approval-required",
    priceUsdc: 0.1,
    slaMinutes: 5,
    keywords: ["exact pixel preservation", "image region lock", "logo preservation", "masked image editing", "restore original", "inpainting fix"],
    description: "Your image model redrew the logo, face or product it should have left alone? Send original + AI-edited image + protect region (or logo file to auto-find). We copy the original pixels back (never regenerated), auto-align small shifts, feather the seam outside the region, and prove it: pixel_match_ratio 1.0 + matching region sha256. Lossless PNG/WebP.",
    requirements: { type: "object", properties: { original_url: URL, edited_url: URL, protect: MASK, feather: { type: "number", description: "0-30 px blend outside the protected area" }, align: { type: "string", enum: ["auto", "none"] }, output_format: FORMAT }, required: ["original_url", "edited_url", "protect"] },
    deliverable: "JSON: {summary{verdict, pixelMatchRatio}, result{verification{pixel_match_ratio, protect_sha256_original, protect_sha256_result, alignment}}, images[image, mask], qa, sha256}",
  },
  {
    service: "smart-logo-basic",
    name: "Smart Logo Basic",
    status: "approval-required",
    priceUsdc: 0.1,
    slaMinutes: 5,
    keywords: ["logo compositing", "add logo to image", "logo placement", "brand asset protection", "watermark logo"],
    description: "Stop asking image models to draw your logo. Send the image + your official logo file + position/width (+rotation). We place the real file, aspect ratio locked, letters never redrawn; transparent PNG or white background removal. Pixels outside the logo stay identical (verified). Lossless output.",
    requirements: { type: "object", properties: { target_url: URL, logo_url: URL, placement: PLACEMENT, opacity: { type: "number" }, remove_bg: { type: "string", enum: ["white", "auto"] }, output_format: FORMAT }, required: ["target_url", "logo_url", "placement"] },
    deliverable: "JSON: {summary, result{verification{outside_pixels_unchanged_ratio, shape_ssim, color_mean_delta_e, placed_aspect_ratio}}, images[image], qa, sha256}",
  },
  {
    service: "smart-logo-pro",
    name: "Smart Logo Pro",
    status: "approval-required",
    priceUsdc: 0.3,
    slaMinutes: 5,
    keywords: ["logo compositing", "logo mockup", "logo on shirt", "perspective logo", "product branding", "uniform logo"],
    description: "Put your official logo on a shirt, cap, mug, sign or vehicle so it looks printed, not pasted: 4-corner perspective, cylinder curve, lighting/shadow follow, fabric texture. The logo file itself is transformed, never re-drawn by AI; shape_ssim and color delta-E show how close it stays. Pixels outside the logo unchanged.",
    requirements: { type: "object", properties: { target_url: URL, logo_url: URL, placement: { ...PLACEMENT, description: PLACEMENT.description + "; or corners [[x,y]x4] TL,TR,BR,BL for perspective" }, curve: { type: "number", description: "-1..1 cylinder bend" }, shade: { type: "number", description: "0..1 follow scene lighting" }, texture: { type: "number", description: "0..1 fabric/material grain" }, blend: { type: "string", enum: ["normal", "multiply"] }, opacity: { type: "number" }, remove_bg: { type: "string", enum: ["white", "auto"] }, output_format: FORMAT }, required: ["target_url", "logo_url", "placement"] },
    deliverable: "JSON: {summary, result{verification{transform, shape_ssim, color_mean_delta_e, outside_pixels_unchanged_ratio, quad}}, images[image], qa, sha256}",
  },
  {
    service: "selective-edit",
    name: "Selective Edit",
    status: "approval-required",
    priceUsdc: 0.15,
    slaMinutes: 5,
    keywords: ["precise image editing", "recolor region", "change uniform color", "masked image editing", "color change only"],
    description: "Change one color without the model touching anything else: e.g. yellow uniform to red while face, logo and background stay. Send image + target_color (+region, +protect, optional source_color). Shading kept, hue/sat/value remapped; every unselected pixel verified identical. Selection mask returned. No generative AI.",
    requirements: { type: "object", properties: { image_url: URL, target_color: { type: "string", description: "#rrggbb" }, source_color: { type: "string", description: "#rrggbb (auto: dominant color in region)" }, region: MASK, protect: MASK, hue_tolerance: { type: "number" }, output_format: FORMAT }, required: ["image_url", "target_color"] },
    deliverable: "JSON: {summary, result{verification{edited_pixels, unedited_pixels_unchanged_ratio, protect_pixel_match_ratio}}, images[image, selection], qa, sha256}",
  },
  {
    service: "brand-batch",
    name: "Brand Batch",
    status: "approval-required",
    priceUsdc: 0.8,
    slaMinutes: 10,
    keywords: ["batch logo", "bulk branding", "logo on many images", "brand consistency", "catalog branding"],
    description: "Same official logo on up to 10 images in one job (Pro options: perspective, curve, lighting, texture). Each item verified: pixels outside the logo unchanged, logo shape/color scores. One logo file, no AI redraw, consistent brand across a whole set.",
    requirements: { type: "object", properties: { logo_url: URL, items: { type: "array", maxItems: 10, description: "[{target_url, placement}]" }, curve: { type: "number" }, shade: { type: "number" }, texture: { type: "number" }, remove_bg: { type: "string", enum: ["white", "auto"] }, output_format: FORMAT }, required: ["logo_url", "items"] },
    deliverable: "JSON: {summary{passed,total}, result{items[verification]}, images[item1_image...], qa, sha256}",
  },
];
