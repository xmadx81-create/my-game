# Apify Store 경쟁 Actor 가격 조사 (2026-12-25)

조사 방법: Apify 공개 Store API(`/v2/store?search=`)로 deduplicate, data cleaning, dataset merge, PII, anonymize, redact 6개 검색어의 상위 각 40개(중복 제외 219개) 수집 → 스크래퍼 제외 후 분류. 가격은 FREE 등급 이벤트 가격, 이용자 수는 조사 시점 Store 통계(30일 이용자). 수치는 변동되므로 등록 직전 재확인 필요.

## 1. 정리·중복 제거·병합

| Actor (판매자) | 30일 이용자 | 가격(주 이벤트) |
|---|---|---|
| Merge, Dedup & Transform Datasets - Limited permissions (lukaskrivka) | 566 | 무료 |
| Dataset Transformer: Filter, Dedupe, JSON to CSV (humble-echidna) | 86 | 결과 행당 $0.001 |
| Merge Datasets & Remove Duplicates (tidydata) | 78 | 결과 행당 $0.00025, 중복 제거 행 무료 |
| Merge, Dedup & Transform Datasets (gazidev) | 52 | 결과 행당 $0.0002 + 읽기 1천 행당 $0.002 |
| Dataset Merge & Dedup Datasets (saliga) | 47 | 행당 $0.0005 |
| Merge Dedup Datasets — Only New Items (apimy) | 43 | 행당 $0.00024 + 읽기 1천 행당 $0.0015 |
| Dataset Filter & Transform (nerolabs) | 22 | 남은 행당 $0.002 |
| 그 외 약 70개(대부분 30일 이용자 0~2) | 0~12 | 행당 $0.00001~$0.002 |
| 값 표준화형 정리(CSV Cleaner, Data Cleaner 등) | 0~1 | 행당 $0.0001~$0.0018 |

## 2. 개인정보(PII) 가림

| Actor (판매자) | 30일 이용자 | 가격 |
|---|---|---|
| PII Redactor (nibble) | 2 | 결과당 $0.002 |
| Dataset PII Redactor & GDPR Anonymizer (forgekit) | 0 | 행당 $0.0004 |
| PII Masker LGPD (adorable_partial) | 0 | 레코드당 $0.0005 |
| Dataset Cleaner + PII Redactor MCP (arcing_moonstone) | 0 | 1천 행당 $0.02 + 출력 행당 $0.00018 |
| 텍스트형 PII 가림 약 15개 | 0~1 | 텍스트당 $0.0015~$0.003 |

## 3. 시사점

- 중복 제거 수요는 있으나 무료 도구(566명)가 압도적이고, 유료 상위 5개 합계도 30일 이용자 약 300명 수준.
- 유료 상위는 **결과 행 기준 과금(중복으로 지운 행은 무료)**, 행당 $0.0002~$0.0005, 1천 행 $0.2~$0.5.
- 이름에 "Only New Items"(이전 실행 대비 새 항목만)를 내건 상품이 많음 → 반복 실행 수요.
- 값 표준화형 정리와 PII 가림은 이용자 0~2명으로 **수요가 확인되지 않음**.
- 우리 상품명 "Dataset Cleaner & Deduplicator"는 이미 같은 이름(egeusta)이 있고, 판매자 이름 `tidydata`도 선점됨 → 이름 변경 필요.
