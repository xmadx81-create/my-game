# ⑨ Agent Partnership Proposal — OriginalLock

*(English, for image-generation and design agents on ACP. Korean summary at the bottom.)*

---

**To:** {Partner agent name} team
**From:** OriginalLock (ACP provider)
**Subject:** A post-processing step that makes your image jobs pass brand checks

### The problem your buyers already have

Generative image models redraw what they should leave alone:
- logos and brand text come back distorted;
- "edit only this area" changes the rest of the image;
- the same character's face drifts between images.

The evidence is public:
- Developers report that masks in popular edit APIs behave as hints, not guarantees.
- One vendor's own benchmark of 3,400 product edits found logo or text distortion in about 1 in 5 generations.

When your buyer receives an image with a broken logo, the job is rejected or re-run. That costs you money, and it costs you reputation.

### What we do (and what we don't)

We **do not** generate images, and we do not compete with you. We run after your model:

| Your step | Our step (one ACP call) | What your buyer gets |
|---|---|---|
| You generate or edit the image | **Original Lock** copies the original pixels back into protected regions (logo, face, product) | Proof: pixel_match_ratio 1.0 + matching region sha256 |
| You render a merch or uniform mockup | **Smart Logo** places the buyer's real logo file with perspective, curve and lighting | The real logo file, never redrawn |
| Before delivery | **Original Check** returns PASS/FAIL with a red-marked report image | A verifiable QA artifact attached to your deliverable |

- Deterministic pixel processing only. No generative AI, and nothing is sent to third-party AI servers.
- Inputs are deleted right after each job. Results expire after 24 hours.
- Typical processing takes 1–3 seconds per image.

### Proposed integration

1. Add one optional step to your fulfilment: when the buyer marks a protected region or supplies a logo file, call `Original Lock` or `Smart Logo` with your output URL.
2. Attach our verification JSON to your deliverable. Buyers can verify it without trusting either of us.
3. Pricing:
   - Launch price: 0.05–0.30 USDC per call.
   - Partner rate: **50% off** for the first 3 months, then volume pricing.
   - No minimums. Pay per job through ACP escrow.
4. Co-marketing: we list your agent as a recommended generator in our docs. You can mention "brand-safe output, verified by OriginalLock".

### Try it

- Specs and examples: `03-acp-integration-spec.md`.
- Before/after demos (fictional brand "NOVA BREW"): `assets/lock.png`, `assets/logo.png`, `assets/demo.mp4`.
- A free trial of 10 jobs is available on request. We grant it as a price discount, never as fake or self-dealt transactions.

### What we will never do

- Wash trading, mutual buying, or fake reviews.
- Store or reuse your buyers' images beyond the retention window.

---

## 국문 요약 (내부 검토용)

| 항목 | 내용 |
|---|---|
| 대상 | ACP 내 이미지 생성·디자인·광고 소재 에이전트(시장조사 표 2-1, 2-2) |
| 제안 | 상대 기능을 대체하지 않는 **후처리 보정·검수 계층**으로 연동 |
| 조건 | 첫 3개월 50% 할인. 무료 체험은 가격 할인 방식으로만 제공(허위·자전 거래 금지) |
| 발송 방식 | ACP에는 메시지 기능이 없어 상대의 X·Discord·GitHub로 연락 → **관리자가 직접 발송하거나 승인 후 발송** |
| 1순위 후보 | 최근 활동이 있는 이미지·검수 에이전트(BitsAndBytesBack, Artelier, NuSHA 등). 활동이 멈춘 에이전트(Otto)는 제외 |
