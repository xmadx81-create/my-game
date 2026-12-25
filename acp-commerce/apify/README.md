# Apify Store 시범 Actor 운영 안내

작성 2026-12-25, 같은 날 경쟁 조사(`COMPETITORS-2026-12-25.md`) 반영 개정. Tidy Data Desk 엔진(결정론적 규칙, LLM 없음)을 Apify Store용 Actor 2개로 옮긴 시범 운영 패키지입니다.

## 1. 구성

| Actor | 폴더 | 과금 이벤트 | 하는 일 |
|---|---|---|---|
| Dataset Merge, Dedup & Normalize — Only New Items | `apify/dataset-merge-dedup` | `row-output` (**결과 행** 1개당, 중복·이미 본 행 무료) | 여러 데이터셋 병합, 중복 제거, 이전 실행 대비 새 항목만 전달, 값 표준화(날짜·숫자·이메일·전화·참거짓), 품질 보고 |
| PII Masker for Datasets | `apify/pii-masker` | `row-scanned` (입력 행 1개당) | 이메일·전화·카드·IBAN·주민번호 등 국가별 신분번호·IP·이름·주소 마스킹, 중첩 필드 포함 |

| 파일 | 역할 |
|---|---|
| `apify/shared/runner.js` | 두 Actor 공용 실행 로직(입력 읽기·병합, 새 항목 기억, 예산 한도, 저장, 과금) |
| `<actor>/src/lib/*.js` | 엔진 복사본. `node scripts/build-apify.mjs`로 생성하며, 직접 수정하지 않음 |
| `<actor>/.actor/actor.json`, `input_schema.json` | Apify 등록 정보와 입력 화면 |
| `<actor>/README.md` | Store 상품 페이지(영문) |
| `test/apify.test.js` | 가짜 Apify 객체로 전체 흐름을 시험(`npm test`에 포함) |

엔진을 고친 뒤에는 `node scripts/build-apify.mjs`를 실행해야 합니다. 복사본이 낡으면 시험이 실패합니다.

## 2. 검증 결과 (2026-12-25)

| 항목 | 결과 |
|---|---|
| 실제 Apify SDK 4.0.0으로 로컬 실행 | 정리 4행 → 2행(중복 1, 빈 행 1 제거), 새 항목만: 2회차에 이미 본 1행 건너뛰고 새 1행만 전달, 마스킹 1,200행(1,000행 단위 페이지를 넘겨 읽기) 정상 |
| 과금 | 로컬에서는 "pay-per-event 미사용"으로 건너뜀(정상). 플랫폼에서만 실제 과금 |
| 원본 개인정보 잔존 | 출력·보고서 모두 0건(시험으로 고정) |
| 처리 속도(10만 행) | 정리 0.9초, 마스킹 2.2초, 메모리 약 316MB |
| `npm test` | 155건 모두 통과 |
| Apify 클라우드 실제 실행(2026-12-25, 비공개 Actor, 빌드 0.1.4) | 견본 4행 → 2행, 새 항목만 2회차 0행, 데이터셋 2개 병합 3행, 다른 실행의 데이터셋 5,000행 읽어 중복 제거 3,000행, PII 가림, 입력 없음 시 견본 시연(미과금) 모두 성공. 시험 비용 합계 약 0.003달러(무료 크레딧) |
| 제한 권한 대응 | 데이터셋 입력 필드에 `resourceType: dataset`, `resourcePermissions: ["READ"]` 선언(없으면 다른 실행의 데이터셋 읽기가 403으로 실패) |

## 3. 비용 추정과 권장 가격 (확인 필요)

| 항목 | 정리 | 마스킹 |
|---|---|---|
| 10만 행 연산 비용(1GB 메모리, 시작 시간 포함 추정) | 약 0.0003달러 | 약 0.0004달러 |
| 10만 행 데이터셋 쓰기 비용(1,000건당 0.005달러) | 약 0.5달러 | 약 0.5달러 |
| 권장 가격(경쟁 조사 반영) | **결과 1,000행당 0.20달러**(행당 0.0002달러, 중복 무료) | **1,000행당 0.30달러**(행당 0.0003달러) |
| 경쟁 비교 | 유료 상위 결과 행당 0.0002~0.0005달러, 무료 도구가 1위 | 데이터셋형 행당 0.0004~0.0005달러, 이용자 거의 없음 |
| 결과 10만 행 1회 판매 시 수익 | 20달러 × 80% − 약 0.6달러 ≈ **15.4달러** | 30달러 × 80% − 약 0.6달러 ≈ **23.4달러** |

- 수익은 **유료 플랜 이용자** 실행분만 계산됩니다. 무료 플랜 이용자의 실행은 수익이 0입니다.
- 가격을 정하기 전에 Store에서 같은 기능 Actor의 가격을 확인해야 합니다. 가격 변경은 이용자 통지 후 14일 뒤 적용됩니다.

## 4. 등록 절차 (관리자)

API 토큰을 채팅에 붙여 넣을 필요가 없는 방식입니다.

1. https://console.apify.com 에 가입합니다. 법인 명의 정산을 원하면 정산 단계에서 법인 정보를 입력합니다.
2. **Actors → Develop new → Link Git repository**를 고르고, 아래 주소를 입력합니다. Apify 빌드는 전용 브랜치 `apify-release`를 사용합니다. 작업 브랜치에서 검증을 마친 뒤 이 브랜치로 반영하고 다시 빌드합니다. 원본 저장소가 공개라 별도 키가 필요 없습니다.
   - 병합·중복 제거: `https://github.com/xmadx81-create/my-game.git#apify-release:acp-commerce/apify/dataset-merge-dedup`
   - 마스킹: `https://github.com/xmadx81-create/my-game.git#apify-release:acp-commerce/apify/pii-masker`
3. **Build**를 누르고 빌드 성공을 확인한 뒤, 기본 입력으로 **Start**해 결과(Dataset, OUTPUT)를 확인합니다.
4. **Publication** 탭에서 아이콘, 카테고리(Developer tools 또는 Integrations), SEO 제목·설명을 입력합니다. README는 자동으로 표시됩니다.
5. **Monetization**에서 Pay per event를 선택하고 이벤트를 등록합니다. 기본(Primary) 이벤트는 `row-output` 또는 `row-scanned`이고, 가격은 3장의 표를 참고합니다. 이어서 정산 정보(PayPal 권장, 최소 20달러), 본인 확인(KYC)을 마칩니다.
6. **Publish to Store**를 누릅니다.

## 5. 게시 전 점검표

- [ ] 기본 입력으로 실행 성공(Store 자동 품질 시험 대비)
- [ ] 최대 비용 한도를 걸고 실행했을 때 한도 안에서만 처리되는지 확인
- [ ] 이벤트 이름이 코드와 같은지(`row-output`, `row-scanned`)
- [ ] Apify 판매자 이름: `tidydata`는 선점됨 → 예: `tidy-data-desk`
- [ ] 같은 이름의 Actor 확인(구 이름 "Dataset Cleaner & Deduplicator"는 이미 존재해 변경함)
- [ ] 경쟁 Actor 가격 조사 후 가격 확정
- [ ] 정산 정보, 본인 확인 완료

## 6. 시범 운영 판정 (6주)

| 기준 | 판단 |
|---|---|
| 유료 이용자 처리 행 수 월 50만 행 이상, 또는 유료 이용자 5명 이상 | 확대(시세 점검·영수증 검수 Actor 추가) |
| 미달 | 유지만 하고 크몽 등 국내 채널에 집중 |
