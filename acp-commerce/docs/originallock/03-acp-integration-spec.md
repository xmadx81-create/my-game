# ⑤ ACP 연동 및 상품 등록 명세서 — OriginalLock

- 기준: 공식 `@virtuals-protocol/acp-cli` 1.0.40 (기존 운영 에이전트와 동일)
- 등록 규칙: 상품명 20자 이하, SLA 5분 이상, 설명 500자 이하 (테스트로 자동 검증)
- **최신 SDK·등록 규칙 재확인 필요**: CLI 버전이 바뀌면 출시 직전에 `acp offering create --help`로 다시 확인합니다.

## 1. 등록 구조

**권고안: 기존 에이전트에 상품 추가**
- 신규 에이전트를 만들려면 지갑·등록 절차와 승인이 추가로 필요합니다.
- 반면 기존 에이전트는 이미 3개 체인에 등록·노출되어 있어 콜드스타트를 줄일 수 있습니다.

**대안: 전용 에이전트 "OriginalLock"을 별도 생성**
- 브랜드 집중에는 유리하지만, 새 지갑과 검색 노출 확보에 시간이 걸립니다. 관리자가 결정할 사항입니다.

## 2. 상품 목록 (`src/growth/catalog-originallock.js`)

| 상품명 | 서비스 키 | 엔진 모드 | 권고 시작가(USDC) | SLA | 필수 입력 |
|---|---|---|---|---|---|
| Original Check | `original-check` | 검수 | 0.05 | 5분 | original_url, candidate_url |
| Original Lock | `original-lock` | ① 절대 보존 | 0.10 | 5분 | original_url, edited_url, protect |
| Smart Logo Basic | `smart-logo-basic` | ② 자연 합성(평면) | 0.10 | 5분 | target_url, logo_url, placement |
| Smart Logo Pro | `smart-logo-pro` | ② 자연 합성(원근·곡면·조명) | 0.30 | 5분 | target_url, logo_url, placement |
| Selective Edit | `selective-edit` | 부분 수정 | 0.15 | 5분 | image_url, target_color |
| Brand Batch | `brand-batch` | 일괄 합성(최대 10장) | 0.80 | 10분 | logo_url, items |
| Character Lock | (미등록) | ③ 외형 유지 | - | - | 2단계: 생성 연동 후 검수형으로 출시 |

가격 근거는 `04-pricing.md`를 참고하세요.

## 3. 입력 명세 (공통)

| 필드 | 형식 | 설명 |
|---|---|---|
| `*_url` | `https://…` 또는 `data:image/…;base64,…` | PNG·JPEG·WebP·GIF, 15MB 이하, 운영 서버 기준 약 4MP 이하 |
| `protect` / `region` / `edit` | 마스크 객체 | `rects:[[x,y,w,h]]`, `polygons:[[[x,y],…]]`, `ellipses:[[cx,cy,rx,ry]]`, `template_url`(로고 자동 탐지, `instances` 1~10), `mask_url`(흰색 = 선택), `units:"px"/"ratio"`, `dilate` |
| `placement` | 객체 | Basic: `{x,y,width}` 또는 `{cx,cy,width}`, `rotation`. 높이는 로고 비율로 고정. Pro: `{corners:[[x,y]×4]}`(좌상·우상·우하·좌하) 추가 |
| `output_format` | `png`/`webp` | 무손실만 허용(픽셀 검증 유지) |
| `delivery` | `url`/`inline` | 기본 url. 이미지 호스팅이 없으면 소형 결과만 data URI로 전달 |

### 요청 예시

```json
{"original_url":"https://cdn.example/scene.png","edited_url":"https://cdn.example/scene_ai.png",
 "protect":{"template_url":"https://cdn.example/logo.png","instances":2,"dilate":3},"feather":4,"align":"auto"}
```
```json
{"target_url":"https://cdn.example/cap.png","logo_url":"https://cdn.example/logo.png",
 "placement":{"corners":[[330,250],[560,240],[565,345],[335,352]]},"shade":0.6,"texture":0.5}
```
```json
{"image_url":"https://cdn.example/uniform.png","target_color":"#d6262b","source_color":"#f2c422",
 "region":{"polygons":[[[220,300],[520,300],[520,760],[220,760]]]},"protect":{"template_url":"https://cdn.example/logo.png"}}
```

### 직접 고용 명령 예시 (구매 에이전트용)

```bash
acp client create-job --provider 0x14bf… --offering-name "Original Lock" \
  --requirements '{"original_url":"…","edited_url":"…","protect":{"template_url":"…"}}' --chain-id 8453
```

## 4. 결과물 명세 (납품 JSON)

| 필드 | 내용 |
|---|---|
| `summary.verdict` | PASS / FAIL(검수) / PASS(보정) |
| `summary.pixelMatchRatio` | 보호영역 픽셀 일치율(절대 보존 모드는 1.0이어야 납품) |
| `result.verification` | 모드별 검증 수치: `protect_sha256_original/result`, `alignment`, `residue_pixels_restored`, `shape_ssim`, `color_mean_delta_e`, `unedited_pixels_unchanged_ratio` 등 |
| `result.checks` | (검수) protect, unwanted_changes.regions[bbox], color, logo.fidelity |
| `images[]` | `{name, url 또는 dataUri, bytes, sha256, expiresAt}`: 최종 이미지, 마스크·선택영역, 리포트 이미지 |
| `warnings[]` | 크기 보정, 경계선 가능성, 확대 배율 경고 등 |
| `privacy` | `inputsDeleted:true, resultRetentionHours, externalAi:false` |
| `qa`, `sha256` | 자체 검수 결과와 납품물 해시 |

**오류 처리**
- 과금 전 거절: 입력 형식 오류, 사설 URL, JPEG 출력 요청 등 → 자금 이동 없음
- 과금 후 실패 처리: 다운로드 실패(`FETCH_FAILED`), 로고 미탐지(`TEMPLATE_NOT_FOUND`), 검증 실패(`VERIFY_FAILED`) → 납품하지 않음. 거절·환불은 기존 provider 정책을 따름

## 5. 자동화 흐름

| 단계 | 처리 | 상태 |
|---|---|---|
| 상품 검색 | 키워드: Logo Preservation, Exact Pixel Preservation, Image Region Lock 등 상품별 5~6개 | 구현 |
| 작업 의뢰 | 요구사항 JSON 검증 → 예산 제시 | 구현 |
| 비용 결제 | ACP 에스크로(구매자 펀딩) | 기존 provider |
| 결과물 전달 | 결과 URL·해시 납품 | 구현. 공개 호스팅은 **승인 필요** |
| 검수 | 자체 QA(픽셀 일치, 이미지 해시, 개인정보 정책) | 구현 |
| 거래 완료 | 구매자 승인 → 정산 | 기존 provider |

## 6. 출시 전 체크리스트 (관리자 승인 항목 포함)

| # | 항목 | 담당 | 비용·외부영향 |
|---|---|---|---|
| 1 | 서버에 엔진 의존성 설치(`deploy/originallock-setup.sh`) | Claude(승인 후) | 무료 패키지 |
| 2 | 결과 이미지 공개 주소 결정(포트 개방 또는 도메인·HTTPS) | **관리자 승인** | 외부 노출. 고정 IP는 요금 조건 확인 필요 |
| 3 | `IMAGE_PUBLIC_BASE`, `OL_MAX_PIXELS` 설정 | Claude | - |
| 4 | 서버 실측(처리시간·메모리) | Claude | - |
| 5 | 상품 상태를 `ready`로 변경 + `growth.launchQueue`에 추가 | **관리자 출시 승인** | 마켓 공개 |
| 6 | 공개 API로 노출 확인(listing-audit) | 자동 | - |
