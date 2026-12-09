# OriginalLock AI v1.0 — 총괄 보고

> 작성일: 2026-12-09 · 브랜치: `ccr-704e5dcf-originallock` · 상태: **개발·검증 완료, 출시 승인 대기**

## 1. 결론

| 구분 | 내용 |
|---|---|
| 프로그램 | 픽셀 보존 엔진과 ACP 판매 서비스 6종을 구현했습니다. 자동 테스트 72건이 모두 통과했습니다. |
| 핵심 성능 | 절대 보존 모드에서 보호 영역 **100% 일치**(SHA-256 동일)를 확인했습니다. 1200×800 기준 1건 0.4~1.6초가 걸립니다. |
| 시장 | ACP 이미지 실거래는 90일 15건으로 **사실상 수요가 없습니다**. 로고·브랜드·캐릭터 상품의 완료 거래는 0건입니다. |
| 전략 | ACP는 이미지 에이전트의 "후처리" 채널로 운영합니다. 주 매출은 2단계 외부 API·웹으로 검증합니다. |
| 가격 | 작업지시서 가설가보다 낮은 권고 시작가로 진입합니다. 예: Lock 0.30 → **0.10 USDC** |
| 출시 | 서버 설치, 이미지 공개 호스트, 마켓 등록은 모두 **관리자 승인 후** 진행합니다. 비용과 외부 거래는 발생하지 않았습니다. |

## 2. 산출물 10종

| 번호 | 산출물 | 파일 |
|---|---|---|
| ① | 시장조사 보고서 | [01-market-research.md](01-market-research.md) |
| ② | 벤치마킹 비교표 | [01-market-research.md](01-market-research.md) §3~4 |
| ③ | 기술 구현 계획서 | [02-technical-design.md](02-technical-design.md) |
| ④ | MVP 프로그램 | `imaging/originallock.py`, `src/services/originallock.js`, `src/imaging/*`, `src/bin/image-host.js`, `test/originallock.test.js` |
| ⑤ | ACP 연동·등록 사양서 | [03-acp-integration-spec.md](03-acp-integration-spec.md), `src/growth/catalog-originallock.js` |
| ⑥ | 가격·수익성 분석표 | [04-pricing.md](04-pricing.md) |
| ⑦ | 홍보 이미지·데모 영상 | `assets/*.png`, `assets/demo.mp4`(15초). 생성 스크립트: `imaging/make_demo.py` |
| ⑧ | 영문·국문 소개 페이지 | [index.html](index.html) (비공개 미리보기 게시) |
| ⑨ | 제휴 제안서 | [05-partnership-proposal.md](05-partnership-proposal.md) |
| ⑩ | 출시·운영 매뉴얼 | [06-operations-manual.md](06-operations-manual.md) |

## 3. 검증 수치 (가상 브랜드 "NOVA BREW" 샘플, 개발환경 실측)

| 항목 | 결과 |
|---|---|
| Original Lock 보호 영역 일치율 | 1.0 (26,939px, SHA-256 원본=결과) |
| AI 잔상 자동 복원 | 895px |
| 자동 정렬(AI 편집으로 생긴 이동) | 10.8px 이동, 배율 0.976 보정 |
| 로고 자동 탐지 | 2개 (일치 점수 0.90 / 0.90) |
| Original Check (AI 편집본) | FAIL을 정확히 판정 (보호 영역 99.996% 변경, 로고 왜곡) |
| Smart Logo 형태 유사도(SSIM) | 0.978 |
| 처리 시간 1200×800 | lock 1.06초, check 1.59초, recolor 0.42초, logo 0.48초 |
| 처리 시간 3.8MP | lock 2.13초(최대 258MB), check 2.61초(최대 356MB) |

## 4. 승인 필요 사항

| 번호 | 항목 | 비용·영향 | 비고 |
|---|---|---|---|
| A | 서버 설치 (`deploy/originallock-setup.sh`) | 무료 등급 서버, 추가 비용 0원(예상) | 메모리 상한 설정 포함 |
| B | 이미지 결과 공개 호스트(방화벽 포트 개방, `IMAGE_PUBLIC_BASE`) | 외부 접속 허용 | 미개방 시 결과를 인라인으로 전달(용량 제한) |
| C | 브랜치 병합 | 상품 6종은 `approval-required` 상태로, 자동 출시되지 않습니다 | |
| D | ACP 마켓 등록(출시) | 외부 거래 발생 | 권고 시작가 기준 |
| E | 홍보 게시(X·Reddit·Discord 등)와 제휴사 연락 | 대외 활동 | 사용자가 직접 진행하거나 승인 후 진행 |

## 5. 가정과 확인 필요 사항

| 구분 | 내용 |
|---|---|
| 가정 | 외부 API·구독(Brand Guard $29/$99)의 수요는 검증되지 않았습니다. |
| 가정 | 서버 처리 시간은 개발환경의 2~4배로 추정합니다. |
| 확인 필요 | ACP 수수료 20%와 등록 규칙(상품명 20자, SLA 5분 이상)은 최신 Virtuals 공지로 재확인해야 합니다. |
| 확인 필요 | 경쟁 서비스 가격(Photoroom 등)은 2026-12 조사 기준이며, 최신 가격을 확인해야 합니다. |
| 확인 필요 | 회사 자산(연합회·퀵오일 로고, 유니폼, 무슈붕·겨울곰 캐릭터)은 "회사 자산 사용 금지" 원칙과 충돌합니다. **관리자 PC에서만 로컬 실증**하고 저장소와 클라우드에는 올리지 않는 방식으로 정리했습니다. 이 방식이 맞는지 확정이 필요합니다. |
| 미착수 | Character Lock(외형 유지 모드)은 2단계로 이관했습니다. 픽셀 보존과 외형 일관성은 분리해 설계했습니다. |
