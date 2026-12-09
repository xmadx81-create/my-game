# ⑩ 출시 및 운영 매뉴얼 — OriginalLock

## 1. 출시 절차

승인이 필요한 단계는 **굵게** 표시했습니다.

| 단계 | 작업 | 명령·방법 | 승인 |
|---|---|---|---|
| 1 | 브랜치 검토 후 운영 브랜치에 병합 | PR 검토 | **관리자** |
| 2 | 서버 의존성 설치·엔진 자체점검 | `sudo bash deploy/originallock-setup.sh` | **관리자**(서버 변경) |
| 3 | 결과 이미지 공개 주소 확정 | 방화벽 `tcp:8090` 개방 또는 도메인·HTTPS | **관리자**(외부 노출·요금 확인) |
| 4 | 환경변수 설정 | `/etc/acp-commerce.env`에 `IMAGE_PUBLIC_BASE=…`, `OL_MAX_PIXELS=4200000` | - |
| 5 | 서버 실측 | 샘플 4종 처리시간·메모리 기록 | - |
| 6 | 상품 출시 | 카탈로그 `status:"ready"`, `growth.launchQueue`에 서비스 키 추가 → push | **관리자 출시 승인** |
| 7 | 노출 확인 | 공개 API 검색에서 상품명 확인(listing-audit) | 자동 |

## 2. 일상 운영

| 항목 | 주기 | 방법 |
|---|---|---|
| 결과물 만료 삭제 | 15분 | `acp-image-host` 서비스가 자동 수행 |
| 판매·실패 현황 | 주 1회 | 기존 주간 보고 메일(판매·거절·실패 사유) |
| 엔진 오류 | 발생 시 | 로그에서 `ENGINE_ERROR`, `VERIFY_FAILED` 확인 → 입력 유형별 원인 분류 |
| 디스크 사용량 | 주 1회 | `du -sh /opt/acp-commerce/data/images` (24시간 보관이라 평소 수십 MB 이하) |
| 가격 조정 | 실적 발생 후 | `04-pricing.md` 5절 규칙. 기존 가격가드 자동 적용 |

## 3. 장애 대응

| 증상 | 원인 | 조치 |
|---|---|---|
| `ENGINE_UNAVAILABLE` | python3·opencv 미설치 | 설치 스크립트 재실행 |
| `IMAGE_TOO_LARGE` | 4.2MP 초과 | 정상 거절(과금 전). 큰 이미지 수요가 많으면 서버 상향 검토(**비용 승인**) |
| `TEMPLATE_NOT_FOUND` | 로고가 회전됐거나 너무 작음 | 구매자에게 사각형·다각형 마스크 사용 안내(오류 메시지에 포함) |
| `NEEDS_HOSTING` | 공개 주소 미설정 상태에서 큰 결과 | 1-3단계 완료 필요 |
| 메모리 부족·재시작 | 동시 처리 과다 | 동시 1건 큐가 기본. `OL_MAX_PIXELS` 하향 |

## 4. 개인정보·데이터 정책 (고객 고지문)

**EN**

> Inputs are downloaded only to process your job and are deleted immediately after it.
> Results are stored under an unguessable link for 24 hours and then deleted.
> No image is sent to any third-party AI service.
> Do not submit images you do not have the right to edit.

**KO**

> 입력 이미지는 작업 처리에만 사용하며 작업 직후 삭제합니다.
> 결과물은 추측할 수 없는 링크로 24시간 보관한 뒤 삭제합니다.
> 이미지를 외부 AI 서비스로 전송하지 않습니다.
> 편집 권한이 없는 이미지는 제출하지 마십시오.

## 5. 실증 테스트 (회사 보유 자산)

| 원칙 | 내용 |
|---|---|
| 충돌 사항 | 본 프로젝트 v1.0 원칙은 "기존 회사 자산·내부 데이터 사용 금지"이고, 작업지시서 9항은 "기존 이미지 자산 활용"입니다 |
| 처리 | 이 저장소(공개)와 클라우드 환경에는 회사 자산을 **올리지 않습니다**. 실증은 **관리자 PC에서 로컬로** 실행합니다 |
| 실행 방법 | `pip install pillow numpy opencv-python-headless` → 아래 명령(파일 경로만 교체) |
| 외부 홍보 | 사용 권한이 확보된 이미지나 가상 브랜드(NOVA BREW)만 사용 |

```bash
# 로고 보존 (AI 편집본의 공식 로고를 원본 픽셀로 복원)
echo '{"op":"lock","original":"원본.png","edited":"AI결과.png","protect":{"template":"공식로고.png","instances":2,"dilate":3},"feather":4,"out_dir":"결과"}' | python3 imaging/originallock.py
# 유니폼 색상만 변경 (로고 보호)
echo '{"op":"recolor","image":"유니폼.png","target_color":"#d6262b","protect":{"template":"공식로고.png"},"out_dir":"결과"}' | python3 imaging/originallock.py
# 검수
echo '{"op":"check","original":"원본.png","candidate":"AI결과.png","logo":"공식로고.png","align":"auto","out_dir":"결과"}' | python3 imaging/originallock.py
```

**실증 대상** (작업지시서 9항)

| 대상 | 사용 작업 |
|---|---|
| 독도사랑주유소연합회 로고 | lock·logo |
| 퀵오일 로고 | logo·batch |
| 조합 유니폼 | recolor |
| 무슈붕·겨울곰 원화 보존 | lock·check |
| 포스터 지정영역 수정 | lock(수정 영역 외 보호 = `invert`) |

## 6. 성과관리 지표

| 지표 | 산출 | 목표(초기) |
|---|---|---|
| 실제 유료 거래 / 고유 구매자 | 주간 보고 | 4주 내 구매자 2명 이상 |
| 반복 구매율 | 2회 이상 구매자 비율 | 30% |
| 제휴 에이전트 수 | 연동 확인된 에이전트 | 1곳 |
| 거래 완료율 | 완료 / 펀딩 | 95% 이상 |
| **절대 보존 픽셀 일치율** | `pixel_match_ratio` | **100%(미달 시 자동 납품 차단)** |
| 건당 평균 처리시간 | 엔진 `ms` | 10초 이하(서버) |
| 건당 평균 순이익 | 판매가 × 0.8 − 변동비 | 판매가의 80% |
| 월 운영비 | 서버·전송 | 0원 유지(무료 등급) |
| 채널별 유입·전환 | 랜딩페이지 UTM·문의 | 2단계 |
