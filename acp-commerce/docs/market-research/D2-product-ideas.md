# D2. ⑥ 신규 상품 기획 목록 (25종)

- 작성: 기술·상품기획 D팀
- 조사일: 2026-12-09
- 근거 등급
  - [확인] 공식 문서·공개 페이지·저장소에서 직접 확인
  - [3자] 제3자 보도·블로그·리뷰(교차검증 1건 이상이면 [3자·교차])
  - [추정] 대체지표로 추정(계산식 명시)
  - [확인 필요] 확인하지 못했거나 접속 차단·최신성 불명
- 데이터 기준일: 출처에 갱신일이 없으면 "미상"입니다. 모든 가격·수수료·법률·세금은 **최신 기준 확인 필요**입니다.
- 조사 한계
  - kmong.com, bolta.io는 조사 환경에서 접속이 차단되어 검색 발췌로만 확인했습니다.
  - 웹 검색 사용 한도를 소진해 크몽·Fiverr 판매 수수료, Google Workspace Marketplace 유료화 조건은 추가 확인하지 못했습니다. 해당 항목은 [확인 필요]로 표기했습니다.
- 금지 사항 준수: 가입, 등록, 게시, 결제, 연락은 하지 않았습니다. 이 문서의 가격은 모두 **가설**이며 실거래 실적이 아닙니다.
- 환율 가정: 1 USD = 1,400원 [추정, 최신 환율 확인 필요]

---

## 0. 결론

| 구분 | 내용 |
|---|---|
| 기획 수 | 25종을 기획했습니다. 이 중 4종(P02, P04, P08, P24)은 근거가 약해 **저우선**, 2종(P19, P20)은 권리 확인이나 2단계 개발이 필요한 **조건부**로 분류했습니다. 사업성 있는 즉시 착수 후보는 **19종**입니다. |
| 핵심 방향 | ACP 단독 시장은 월 수 USDC 수준입니다(기존 조사 인용, `BUSINESS-PLAN-2026-12.md`). 그래서 같은 엔진을 **사람 개발자가 있는 마켓(Apify, RapidAPI, MCP 마켓)**과 **한국 사람 고객이 있는 마켓(크몽, 스마트 디지털 상품)**에 교차 판매하는 구조로 설계했습니다. |
| "한 번 만들고 반복 판매" | 25종 중 20종이 해당합니다. 해당하지 않는 상품은 수주형(P16, P17 일부, P18 구축형)과 화이트라벨 계약형입니다. |
| "다른 AI가 일할 때마다 수익" | 13종이 해당합니다(Y). 단, 이 중 P02·P04·P08·P24는 저우선, P20은 조건부입니다. 이 상품들은 LLM·에이전트 파이프라인의 **전처리·후처리·검수 단계**에 호출당 과금으로 붙습니다. 대표 상품은 P01 PII, P03 데이터 MCP, P05 픽셀 보존, P07 납품 검수, P15 HWPX 변환, P25 한국 공공데이터 MCP입니다. |
| 가격 포지션 | 경쟁 가격의 50~100% 수준으로 진입합니다. x402는 facilitator 수수료가 건당 $0.001이므로(R3) **요청당 $0.005 미만은 수수료 비중이 20%를 넘어** 단가 하한을 $0.005로 두고 일괄 처리로 묶었습니다. 예: PII는 Apify 경쟁 Actor가 1,000건당 $1~2 [확인]이므로 $1.5로, 이미지 편집 후처리는 Photoroom 편집 API가 $0.10/건 [확인]이므로 $0.03~0.05로 잡았습니다. |
| 국내 틈새 | 주유소 정산 시트(P12), 경쟁가 알림(P11), HWPX 공문 변환(P15), 사업자 상태 일괄조회(P09)는 글로벌 경쟁자가 거의 없는 한국 특화 상품입니다. 다만 **공공데이터의 상업 이용 조건 확인**이 선결 조건입니다. |

---

## 1. 표기 기준

**구매 결정자 유형**

| 코드 | 의미 |
|---|---|
| H | 사람이 직접 구매 |
| HA | 사람이 AI에게 지시해 사용(프롬프트·템플릿) |
| DEV | 개발자가 API를 연동 |
| ENT | 기업 자동화(구독·B2B) |
| AG | 에이전트가 자율 구매(ACP, x402) |

**기타 표기**
- 운영 부담: 상(월 10시간 이상) / 중(4~10시간) / 하(4시간 미만)
- 반복 판매: Y = 한 번 만들고 반복 판매 가능 / N = 건별 수작업
- AI 수익: Y = 다른 AI가 일할 때마다 호출 과금 / 부분 = AI 사용을 돕지만 1회 판매 / N = 해당 없음

---

## 2. 상품 목록 A — 정의·고객·채널·가격

| # | 상품명 | 한 줄 정의 | 대상 고객 / 결정자 | 판매 채널(교차판매) | 수익모델 | 가격 가설 | 가격 근거(참조 번호는 §4) |
|---|---|---|---|---|---|---|---|
| P01 | **K-PII Masker API** | 한국 주민번호·전화·카드와 해외 식별자를 체크섬으로 검증해 마스킹. LLM 투입 전 전처리 | LLM 앱 개발사, 데이터팀 / DEV·ENT·AG | Apify Actor(PPE) + RapidAPI + ACP(기존) + x402 | 호출 과금 | Apify 1,000레코드당 $1.5 / RapidAPI 월 $9(1만 건) / x402 요청당 $0.005(최대 1,000행) | R4 Apify PII Actor $1~2/1K [확인], R6 AWS $0.0001/100자 [3자] |
| P02 | LLM JSON Repair+Schema (저우선) | 깨진 LLM JSON 복구 + 스키마 강제 | 에이전트 개발자 / DEV·AG | x402 + ACP(기존) + Apify | 호출 과금 | Apify 1,000건당 $1 / x402 요청당 $0.005(최대 100건 일괄) | R11 무료 오픈소스 `jsonrepair`(ISC) 존재 [3자] → **유료 차별성 약함** |
| P03 | **Data Hygiene MCP** | 정제·변환·검수·Diff·스키마·압축 7개 도구를 MCP 서버 하나로 제공 | Claude·Cursor 사용자, 자동화 개발자 / HA·DEV | Apify MCP(PPE) + MCPize + Smithery(무료 등록) | 호출 과금 + 구독 | 호출당 $0.002 또는 월 $9 | R10 유료 MCP $19~149/월 [3자], MCPize 85/15(80% 상충) [3자] |
| P04 | Web→Markdown Packer (저우선) | URL을 RAG용 Markdown으로 변환하고 토큰 예산에 맞춰 압축 | RAG 개발자, 리서치 에이전트 / DEV·AG | Apify + ACP + x402 | 호출 과금 | 1,000페이지당 $1 | R8 Firecrawl $19/5,000 [확인], R9 Apify 유사 Actor $1~10/1K [확인] → **경쟁 과밀** |
| P05 | **OriginalLock API** | AI 편집본의 로고·보호영역을 원본 픽셀로 100% 복원하고 검증(lock/check/recolor/logo) | 이미지 생성 앱, 쇼핑몰 자동화 / DEV·AG | RapidAPI + Apify + ACP | 호출 과금 | lock·recolor $0.04, check $0.01, logo $0.05 | R7 Photoroom 편집 $0.10/건 [확인], 기존 `04-pricing.md` ACP 권고가 0.05~0.30 |
| P06 | Brand Guard 구독 | 광고·상품 이미지가 원본 로고·색을 훼손했는지 매일 자동 검수하고 리포트 발송 | 쇼핑몰, 에이전시 홍보팀 / ENT | 자체 랜딩(결제 승인 필요) + 크몽 엔터프라이즈 + RapidAPI 상위 플랜 | 구독 | 월 $29(500건) / $99(3,000건) | R30 Photoroom Plus $100/1,000장 [3자], 기존 `04-pricing.md` 가설 |
| P07 | **Agent Output Gate** | 에이전트 납품물을 기준(JSON Schema·정규식·해시)과 대조해 승인·거절 판정 | 작업을 외주하는 에이전트 / AG·DEV | x402 엔드포인트 + ACP(기존) + MCP 도구 | 호출 과금 | x402 건당 $0.005, ACP 0.02~0.10 USDC | R28 ACP 평가 상품 0.05~0.25 [확인: 내부 조사], R3 x402 수수료 [확인] |
| P08 | ACP Provider Finder (저우선) | 실거래·고유 구매자 기준으로 ACP 공급자를 추천 | ACP 구매 에이전트 / AG | ACP + x402 | 호출 과금 | 0.01~0.05 USDC | R28 find_best_provider 90일 19건 [확인: 내부 조사] → 시장 자체가 작음 |
| P09 | **거래처 사업자 상태 일괄조회** | 사업자번호 목록을 넣으면 휴·폐업·과세유형을 일괄 조회해 시트에 표시(국세청 무료 API 활용) | 경리·구매 담당, 소상공인 / H·ENT | 크몽(템플릿) + Apify Actor + 스마트스토어 디지털상품 [판매 가능 여부 확인 필요] | 단건(템플릿) + 호출 과금 | 시트 템플릿 19,900원 / Apify 1,000건당 $1 | R24 국세청 API 무료, 1회 100건 [확인]. 유료 대체 API 가격은 접속 차단으로 [확인 필요] |
| P10 | 한국 주소·연락처 정제 Actor | 도로명주소 표준화, 전화번호·날짜 정규화, 중복 고객 병합 | 쇼핑몰·CRM 운영자, 개발자 / DEV·H | Apify + RapidAPI + 크몽 | 호출 과금 | 1,000행당 $2 | R4 Apify 데이터 처리 Actor 시세 $1~2/1K [확인], R25 도로명주소 API [확인]. 상업 이용 조건 [확인 필요] |
| P11 | **주유소 경쟁가격 알림** | 반경 내 경쟁 주유소 가격 변동을 매일 알리고 가격 결정을 보조하는 리포트 발송 | 주유소 사업자 / H·ENT | 카카오톡 채널·이메일 직판 + 크몽 + 업계 커뮤니티 | 구독 | 월 9,900원(1개소) | R27 국내 재고·정산 프로그램 월 3.9만~12.8만 원 [3자]. 원천 데이터는 오피넷 무료 API(R26) [3자]. 저작권은 한국석유공사 [확인] → **상업 이용 확인 필요** |
| P12 | **주유소 정산·재고 시트** | 유종별 일일 정산, 탱크 재고, 외상 관리, 카드 대사를 자동화한 구글시트+Apps Script | 소규모 주유소·석유 판매소 / H | 크몽 + 블로그 연계 판매 + Gumroad(국문) | 단건 | 39,000원 | R13 크몽 시트 맞춤 제작 기본 55,000원 [확인 필요: 검색 발췌], R14 Etsy 시트 템플릿 $1~75 [3자] |
| P13 | **업무자동화 Apps Script 팩** | 메일머지, 폼→시트 결재, 보고서 PDF 자동 발송, 재고 알림 등 스크립트 10종 묶음 | 소상공인, 사무직 / H | Gumroad(영문) + Etsy + 크몽(국문) | 단건 | $29 / 29,000원 | R14 Etsy 시트 묶음 $5~75 [3자], R12 Fiverr 맞춤 제작 $25~170 [3자] |
| P14 | **한국형 보고서·공문·회의록 프롬프트+템플릿 팩** | "결론 먼저·표 우선" 보고서체, 공문, 회의록을 AI로 쓰게 하는 프롬프트와 양식 | 공무원·사무직, 조합·협회 / HA | 크몽 전자책 + PromptBase + Notion Marketplace | 단건 | 15,000원 / $5.99 | R16 PromptBase 중앙값 $3.99~6.99, 수수료 20% [3자], R17 Notion 수수료 8~10%+$0.40 [확인, 언어판 상충] |
| P15 | **HWPX 공문 변환 API/MCP** | AI가 쓴 Markdown·JSON 보고서를 한글(HWPX) 공문 서식 파일로 변환 | 공공·협회 실무자, 국내 AI 앱 / HA·DEV·AG | MCP 마켓(Apify MCP·MCPize) + RapidAPI + 크몽(구축형은 P16) | 호출 과금 + 구독 | 문서당 $0.02 / 월 $5 | 직접 경쟁 유료 API를 찾지 못함 [확인 필요]. 오픈소스 python-hwpx는 Alpha, hwpforge는 MIT/Apache(R29) [3자] → 라이브러리 상용 사용 가능성 확인 필요 |
| P16 | 업무자동화 구축 대행 | 엑셀·시트·Apps Script·문서 자동작성 맞춤 구축 | 중소기업·협회 / H·ENT | 크몽 + Fiverr + 숨고 | 건별 수주 | 기본 55,000원, 표준 200,000원 / Fiverr $50~170 | R12 Fiverr $25~170 [3자], R13 크몽 55,000원·33만 원·99만 원 [확인 필요] |
| P17 | 영수증·거래명세서 OCR 데이터화 | 스캔·사진을 OCR한 뒤 정제·검수 엔진으로 엑셀 납품 | 경리·세무 사무소, 소상공인 / H·ENT | 크몽 + Fiverr + Apify(셀프 서비스) | 건별 + 호출 과금 | 크몽 100장 30,000원 / Apify 1,000쪽당 $5 | R19 Google Vision 1,000건 무료 후 $1.50/1K [확인], R20 CLOVA 표 추출 25원/건 [확인 필요] |
| P18 | 배달·방문 경로 최적화 시트 | 주문 주소를 넣으면 차량별 방문 순서와 동선을 계산(난방유·생수·소형 물류) | 석유 배달·소형 물류 업체 / H·ENT | 크몽 + 직판 + Gumroad | 단건 + 월 구독 | 템플릿 49,000원 / 월 19,000원 | R18 Routific 월 100건 미만 무료, 1,000건 월 $150 [확인] |
| P19 | 무슈붕·겨울곰 이모티콘 (조건부) | 회사 캐릭터로 카카오·OGQ·LINE 이모티콘 출시 | 일반 소비자 / H | 카카오 이모티콘 스튜디오 + OGQ 마켓 + LINE Creators Market | 판매 분배 | 24종 2,500원(카카오 기준) | R21 카카오 24종 2,500원 [확인, 출시 당시], 작가 몫 약 30%(2020) [3자], R23 OGQ 최대 70% [3자], R22 LINE JPY120~610 [확인] → **회사 소유 자산, 권리 확인 필요** |
| P20 | Character Consistency Check (조건부) | 생성형 AI 캐릭터 이미지가 캐릭터 도감(팔레트·특징점)과 일치하는지 검수 | 캐릭터 IP 보유사, 웹툰·굿즈 / DEV·ENT | RapidAPI + Apify + ACP | 호출 과금 | 이미지당 $0.02 | 기존 조사: ACP 캐릭터 상품 거래 0 [확인: 내부 조사]. **2단계 개발** |
| P21 | **데이터 엔진 화이트라벨 라이선스** | 정제·PII·검수 엔진을 외부 전송 없는 온프레미스 npm 패키지로 라이선스 | SI 업체, 공공·금융 프로젝트 / ENT | 직판 + 크몽 엔터프라이즈 + GitHub Sponsors(오픈코어) | 연 라이선스 | 연 150만 원(1개 시스템) | R5 Google DLP 1GB당 $1~3 [확인 필요: 언어판 상충]. 외부 전송 금지 환경이 대체 수요 [추정] |
| P22 | OriginalLock 화이트라벨 SDK | 굿즈·인쇄·쇼핑몰 목업 업체에 로고 합성·보존 엔진을 자사 브랜드로 제공 | 굿즈·인쇄 플랫폼 / ENT | 직판(제휴 제안서 재사용) + RapidAPI 엔터프라이즈 | 월 라이선스 | 월 $99 + 초과 건당 $0.01 | R30 Photoroom Plus $100/1,000장 [3자], 기존 `05-partnership-proposal.md` |
| P23 | 시트용 개인정보 마스킹 애드온 | 구글시트 메뉴에서 선택 열의 개인정보를 원클릭 마스킹(서버 전송 없음, Apps Script 이식) | 사무직, 인사·총무 / H | Google Workspace Marketplace + 크몽 + Gumroad | 단건 또는 월 구독 | 29,000원 1회 / 월 4,900원 | 직접 비교 가격 미확보 [확인 필요]. 대체재 Google DLP(R5)는 개발자용 |
| P24 | Price Feed Check / Trade Log PnL (저우선) | 트레이딩 봇용 시세 이상치·거래내역 손익 점검 | 트레이딩 에이전트 / AG | ACP + x402 | 호출 과금 | 0.05~0.30 USDC | `PRODUCT-PLAN.md` 기획 인용. ACP 데이터 정제 분야 90일 고유 구매자 5명 [확인: 내부 조사] |
| P25 | **Korea Public Data MCP** | 사업자 상태, 도로명주소, 주유소 가격, 공휴일을 AI 에이전트가 바로 호출하는 MCP 서버 | 국내 업무에 AI를 쓰는 사용자·개발자 / HA·DEV·AG | Apify MCP + MCPize + x402 | 구독 + 호출 과금 | 월 $9 또는 x402 호출당 $0.005 | R10 유료 MCP $19~149/월 [3자]. 원천 API 상업 이용 조건(R24~R26) [확인 필요] |

---

## 3. 상품 목록 B — 자산·공수·비용·운영

- 공수: 1인 기준 개발·테스트·등록 자료 작성 일수 [추정]
- 초기 비용: 현금 지출 기준(인건비 제외). 마켓 가입·결제수단 등록은 **관리자 승인 사항**

| # | 상품 | 재사용 자산(D1 번호) | 신규 개발 범위 | 공수(일) | 초기 비용(원) | 운영 부담 | 반복 판매 | AI 수익 |
|---|---|---|---|---|---|---|---|---|
| P01 | K-PII Masker API | C5 pii, C12 qa, C1 common, C13 precheck | Apify·RapidAPI 어댑터, 한국 계좌·여권·운전면허·외국인등록번호 탐지 추가 | 3 | 0 | 하 | Y | **Y** |
| P02 | LLM JSON Repair | C6 jsonfix, C12 | x402 미들웨어 | 2 | 0 | 하 | Y | Y |
| P03 | Data Hygiene MCP | C1~C4, C8~C10, C12 | MCP 서버 래퍼(stdio/HTTP), 도구 스키마 | 4 | 0 | 하 | Y | **Y** |
| P04 | Web→Markdown Packer | C8 pack, I2 safeFetch(SSRF 차단) | HTML 본문 추출기, robots.txt 준수 | 3 | 0 | 중(차단·오류 대응) | Y | Y |
| P05 | OriginalLock API | I1~I3, C12, O1 | RapidAPI 게이트웨이 어댑터, 서버 배포(승인 대기) | 5 | 0(무료 등급) [확인 필요] | 중 | Y | **Y** |
| P06 | Brand Guard 구독 | I1 check, I4 문서, G6 보고 | 고객별 로고 등록, 일일 배치, 메일 리포트, 구독 결제 | 10 | 0(결제 대행 수수료만 발생) | 중 | Y | 부분 |
| P07 | Agent Output Gate | C7 verify, C6 jsonfix, C12 | x402 엔드포인트, MCP 도구 | 2 | 0 | 하 | Y | **Y** |
| P08 | ACP Provider Finder | C11 listing, X1 데이터 | 수집기 재작성(X2 없음) | 3 | 0 | 하 | Y | Y |
| P09 | 사업자 상태 일괄조회 | C1 common, C4 validate | 국세청 API 연동, Apps Script 템플릿, Apify 어댑터 | 3 | 0 | 하 | Y | 부분 |
| P10 | 주소·연락처 정제 | C2 clean(한국 전화), C10 diff(중복 병합) | 도로명주소 API 연동, 주소 정규화 규칙 | 4 | 0 | 하 | Y | Y |
| P11 | 주유소 경쟁가격 알림 | G3 research(스냅샷·전주 대비), C10 diff, E5 도메인 | 오피넷 API 연동, 반경 검색, 알림 발송(이메일 0원) | 5 | 0 (카카오 알림톡은 건당 과금 [확인 필요]) | 중 | Y | N |
| P12 | 주유소 정산·재고 시트 | E2 Apps Script, E5 도메인 | 시트 설계, 스크립트, 사용 설명서·영상 | 5 | 0 | 중(문의 응대) | Y | N |
| P13 | Apps Script 팩 | E2 역량, C2 정제 규칙(이식) | 스크립트 10종, 설명서, 영문 번역(G5 활용) | 6 | 0 | 하~중 | Y | N |
| P14 | 보고서·공문 프롬프트 팩 | E1 역량, 공통 기준서의 보고서체 규칙 | 프롬프트 30종, 양식 10종(회사 양식이 아닌 신규 작성) | 3 | 0 | 하 | Y | 부분 |
| P15 | HWPX 공문 변환 | C13 precheck, C12 qa, E1 역량 | HWPX 생성기(오픈소스 라이선스 확인), 공문 서식 3종, MCP 래퍼 | 8 | 0 | 중 | Y | **Y** |
| P16 | 업무자동화 구축 대행 | E1, E2, 전 엔진 | 포트폴리오 정리 | 1 | 0 | **상** | N | N |
| P17 | OCR 데이터화 | C2 clean, C4 validate, C12, E3 | OCR API 연동, 표 추출 후처리 | 5 | 0(월 1,000건 무료 한도 내) [확인] | 중~상(검수) | 부분 | 부분 |
| P18 | 경로 최적화 시트 | E4 역량, C1 | 지오코딩, 순회 최적화(근사 해법), 시트 UI | 8 | 0(지도 API 무료 한도 내) [확인 필요] | 중~상 | 부분 | N |
| P19 | 이모티콘 | E6 회사 캐릭터, I1 recolor·check(색 일관성 검수) | 24종 제작(사람 작업) | 15 | 0(자체 제작 시) | 하(승인 후) | Y | N |
| P20 | Character Check | I1 check(팔레트·ΔE·SSIM) | 특징점 기반 도감 대조 | 8 | 0 | 하 | Y | Y |
| P21 | 엔진 화이트라벨 | C1~C5, C12, 62개 테스트 | 패키징, 라이선스 키, 문서, 기술지원 체계 | 7 | 0 | 중(기술지원) | N(계약형) | N |
| P22 | OriginalLock SDK | I1~I4, 제휴 제안서 | SDK 문서, 고객 전용 배포 | 10 | 0 | 중 | N(계약형) | Y |
| P23 | 시트 PII 애드온 | C5 pii 규칙(Apps Script 이식) | 애드온 UI, OAuth 심사 대응 | 4 | 0~(민감 범위는 보안 평가 비용 가능성 [확인 필요]) | 하 | Y | N |
| P24 | Price Feed / Trade Log | C4 validate, C3 transform | 신규 엔진 2종 | 4 | 0 | 하 | Y | Y |
| P25 | Korea Public Data MCP | P09·P10·P11의 연동 모듈, C13 | MCP 래퍼, 캐시, 호출 한도 관리 | 3(P09~P11 완료 후) | 0 | 하 | Y | **Y** |

---

## 4. 가격 근거 목록

| 번호 | 내용 | URL | 등급 | 기준일 |
|---|---|---|---|---|
| R1 | Apify 이벤트 과금 Actor는 매출의 80%를 개발자에게 지급하며 플랫폼 사용료는 차감 | https://docs.apify.com/platform/actors/publishing/monetize/pay-per-event | [확인] | 미상 |
| R2 | RapidAPI 마켓 수수료 25%(2025-11-15부터, 이전 20%), PayPal 지급 | https://docs.rapidapi.com/docs/payouts-and-finance , https://geekflare.com/guides/sell-apis/ | [3자·교차] | 미상 |
| R3 | Coinbase x402 facilitator: 월 1,000건 무료, 이후 건당 $0.001, 가스비 별도 | https://docs.cdp.coinbase.com/x402/support/faq.md | [확인] (검색 발췌) | 미상 |
| R4 | Apify PII Actor 가격: 1,000레코드당 $2 / 1,000건당 $1 / 1,000프롬프트당 $1.5 | https://apify.com/nibble/pii-redactor , https://apify.com/hipersoft/pii-redactor , https://apify.com/n4d.h1dr/llm-pii-vault | [확인] (검색 발췌) | 미상 |
| R5 | Google Sensitive Data Protection: 저장소 검사 1GB 무료 후 GB당 $1, 콘텐츠 검사 GB당 $2~3(언어판 상충) | https://cloud.google.com/sensitive-data-protection/pricing | [확인 필요] | 미상 |
| R6 | AWS Comprehend PII 탐지 100자당 $0.0001 | https://www.cloudzero.com/blog/amazon-comprehend-pricing/ | [3자] | 미상 |
| R7 | Photoroom 이미지 편집 API 건당 $0.10 | https://docs.photoroom.com/edit-image-api/whats-the-pricing | [확인] | 미상 |
| R8 | Firecrawl Hobby 월 $19, 5,000크레딧 | https://www.firecrawl.dev/pricing | [확인] | 미상 |
| R9 | Apify 웹→Markdown 유사 Actor 1,000페이지당 $1~10 | https://apify.com/laptime/website-content-crawler , https://apify.com/aurelix/website-to-markdown | [확인] (검색 발췌) | 미상 |
| R10 | 유료 MCP 서버 월 $19~149, 대부분 무료 / MCPize 85:15(80% 설 상충) | https://dev.to/whoffagents/pricing-an-mcp-server-in-2026-why-we-charge-19mo-when-the-market-average-is-0-nig , https://dev.to/sai_93caeceb4f6a4d9969910/i-monetized-my-mcp-server-on-mcpize-tier-structure-stripe-connect-real-numbers-4jhf | [3자] | 2026 |
| R11 | `jsonrepair` ISC 라이선스, 주간 다운로드 수십만~수백만(집계처별 상이) | https://www.npmjs.com/package/jsonrepair | [3자] | 미상 |
| R12 | Fiverr Apps Script 자동화 $25~$170(Basic $50 / Standard $90 / Premium $170 사례) | https://fiverr.com/mdyasul/automate-google-sheets-using-apps-script , https://fiverr.com/muhammadasher10/automate-google-workspace-with-custom-scripts | [3자] | 미상 |
| R13 | 크몽 시트 자동화 기본 55,000원(VAT 포함), 소규모 관리 시스템 33만 원·99만 원 | https://kmong.com (조사 환경 접속 차단, 검색 발췌라 상품 URL 특정 불가) | [확인 필요] | 미상 |
| R14 | Etsy 구글시트 템플릿 $1~5(단품), 묶음·관리 시트 $5~75 | https://www.etsy.com/listing/4583388910 | [3자] | 미상 |
| R15 | Gumroad 직접 판매 10%+$0.50, Discover 경유 30% | https://checkoutpage.com/blog/gumroad-fees , https://sellfy.com/blog/gumroad-pricing/ | [3자·교차] | 2026 |
| R16 | PromptBase 수수료 20%, 가격 중앙값 $3.99~6.99 | https://cartmango.com/sell-ai-prompts/ | [3자] | 2026 |
| R17 | Notion 마켓플레이스 수수료 8% 또는 10% + $0.40(언어판 상충) | https://www.notion.com/ko/help/selling-on-marketplace | [확인] (상충) | 미상 |
| R18 | Routific 월 100건 미만 무료, 1,000건 월 $150부터 | https://help.routific.com/en/articles/29-how-much-does-routific-cost | [확인] | 미상 |
| R19 | Google Vision 문서 OCR 월 1,000건 무료, 이후 1,000건당 $1.50 | https://cloud.google.com/vision/pricing | [확인] | 미상 |
| R20 | CLOVA OCR 종량제, 표 추출 건당 25원 추가 | https://www.ncloud.com/product/aiService/ocr | [확인 필요] (요금 칸 일부 미표시) | 미상 |
| R21 | 카카오 이모티콘 24종 2,500원(이모티콘 플러스 출시 당시), 작가 몫 약 30%(2020 보도), 이모티콘 스튜디오 개편(2025-11) | https://www.kakaocorp.com/page/detail/9336 , https://weekly.khan.co.kr/article/202009211643311 , https://www.kakaocorp.com/page/detail/11821 | [확인] / [3자] | 2020~2025 |
| R22 | LINE 스티커 판매가 JPY120~610, 분배식은 플랫폼 수수료 차감 후 50%(자료 상충) | https://help2.line.me/creators/?contentId=20005478 | [확인] (상충) | 미상 |
| R23 | OGQ 크리에이터 몫 최대 70% | https://magazine.hankyung.com/money/article/202407116487c | [3자] | 2024-07 |
| R24 | 국세청 사업자 상태조회 API: 무료, 1회 최대 100건, 30분 주기 갱신 | https://www.data.go.kr/data/15081808/openapi.do | [확인] | 미상 |
| R25 | 행정안전부 도로명주소 검색 API(승인키 방식) | https://www.data.go.kr/data/15057017/openapi.do | [확인] / 상업 이용 [확인 필요] | 미상 |
| R26 | 오피넷 콘텐츠·DB 저작권은 원칙적으로 한국석유공사 / 무료 유가 API 10종 공개(2015 보도) | https://www.opinet.co.kr/dlarSelect.do , https://newspim.com/news/view/20151130000349 | [확인] / [3자] | 2011~2015 |
| R27 | 국내 재고·정산 프로그램 월 약 39,000~128,040원 | https://wikidocs.net/blog/@devicepick/35298/ | [3자] | 미상 |
| R28 | ACP 카테고리별 90일 수요·가격대(내부 조사) | `acp-commerce/docs/BUSINESS-PLAN-2026-12.md` §1-3, §1-4 | [확인] (내부 조사 인용) | 2026-12-09 |
| R29 | python-hwpx(Alpha), hwpforge(MIT/Apache-2.0) | https://github.com/airmang/python-hwpx , https://pypi.org/project/hwpforge/ | [3자] | 미상 |
| R30 | Photoroom Plus 월 $100, 1,000장 | https://www.g2.com/products/photoroom-api/pricing | [3자] | 미상 |

---

## 5. 상품별 핵심 판단 메모

| # | 기회 | 위험·확인 필요 |
|---|---|---|
| P01 | Apify에 PII Actor가 여럿 있으나 한국 주민번호 체크와 잔존 재검사를 강조하는 상품은 찾지 못함 [확인 필요: 전수조사 아님] | 개인정보를 다루므로 처리방침과 비보관 고지 필수. 국내 법령 최신 기준 확인 필요 |
| P02 | 이미 ACP에 등록되어 추가 비용이 거의 없음 | 무료 라이브러리가 강력해 매출 기대가 낮음 → x402 실험용으로만 |
| P03 | MCP 유료 시장은 초기 단계이고 대부분 무료 | 무료 MCP와 차별화하려면 "결정적·검수 보고서·sha256"을 강조해야 함 |
| P04 | 수요는 확실함(ACP 웹 읽기 90일 고유 구매자 18명, 내부 조사) | Firecrawl·Apify 공식 Actor와 가격 경쟁, 대상 사이트 약관·저작권 위험 |
| P05 | 생성형 편집 API의 "원본 훼손"을 후처리로 해결하는 상품은 기존 조사에서 찾지 못함(`01-market-research.md`) | 서버 메모리(e2-micro 1GB), 이미지 전송량, 공개 포트 승인 |
| P06 | 쇼핑몰의 반복 수요(신상품 이미지) | 구독 결제수단 등록은 승인 사항. 고객 획득 비용이 높음 |
| P07 | 에이전트 경제가 커질수록 호출량이 늘어나는 구조 | 현재 ACP 평가 수요는 약함(내부 조사) |
| P09 | 원천 API가 무료라 원가가 0 | 무료 API를 감싼 상품이라 진입장벽이 낮음. 공공데이터 이용 조건 확인 |
| P11 | 업계 도메인과 연합회 네트워크가 강점 | **회사(연합회) 네트워크를 활용하면 회사 사업과 이해충돌 가능** → 회사와 사전 합의 필요. 오피넷 상업 이용 확인 |
| P12 | 경쟁 상품을 찾지 못한 틈새 | 시장 크기 자체가 작음. 주유소 POS와 기능 중복 |
| P15 | 국내 AI 사용자의 "결과물을 한글 파일로" 수요 [추정] | 오픈소스 HWPX 라이브러리가 초기 단계. 한컴 서식 호환성 검증 필요 |
| P16~P18 | 즉시 현금 흐름 | 시간을 파는 구조라 확장성이 낮음 |
| P19 | 캐릭터 원화가 이미 존재 | **회사 소유, 권리 확인 필요.** 플랫폼 심사 통과 여부 불확실. 수익 귀속은 회사 |
| P21, P22 | 건당 단가가 큼 | 영업 주기가 길고 기술지원 부담이 있음. 지재권 귀속 확인이 선결 조건 |
| P25 | 국내 공공데이터를 AI 에이전트 도구로 묶으면 "AI가 일할 때마다 과금" 구조가 됨 | 원천 API별 호출 한도·상업 이용 조건 확인 |

---

## 6. 부족 사항 (정직한 판단)

1. **수요 데이터가 없습니다.** Apify·RapidAPI·MCP 마켓의 실제 판매량은 공개되지 않아 확인하지 못했습니다. 모든 가격은 경쟁 "표시가"를 근거로 한 가설입니다.
2. 크몽·Fiverr의 판매 수수료와 Google Workspace Marketplace 유료 애드온 조건은 이번 조사에서 확인하지 못했습니다 [확인 필요].
3. 국내 특화 상품(P09~P12, P15, P25)은 공공데이터 상업 이용 조건 확인 전까지 **착수 보류 조건부**입니다.
4. 이모티콘(P19)은 회사 결정 없이는 진행할 수 없습니다.
