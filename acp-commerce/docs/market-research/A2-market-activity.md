# A2. 마켓별 실제 거래 활성도 분석표 + 핵심 마켓 10개 (시장조사 A팀)

- 조사일: **2026-12-09**. 대상 마켓 목록과 기본 현황은 `A1-market-overview.md`에 있습니다.
- 표기: [확인] / [확인\*](공식 문서·공시를 검색엔진 발췌로 확인, 원문 미열람) / [3자] / [3자·교차] / [추정](계산식 명시) / [확인 필요]. 출처 `[S번호]`는 문서 하단 링크로 연결되며 A1과 번호가 같습니다.
- 원칙: **추정치는 실적으로 쓰지 않습니다.** 판매량이 비공개인 마켓은 대체지표(구매자 수, 구매자당 지출, 지급액, 후기·다운로드)를 쓰고 [추정]으로 표기했습니다. 공식 발표는 판매자 후기와 교차검증했습니다.
- 수수료·세금·가격은 **최신 기준 확인 필요**입니다.

---

## 0. 결론 (먼저 읽기)

| # | 결론 |
|---|---|
| 1 | **돈이 확실히 움직이는 곳은 "사람이 사는" 기존 마켓입니다.** Etsy(분기 GMS 26.5억 달러), Upwork(분기 GSV 9.14억 달러), Shopify 앱(2025년 지급 13억 달러), Fiverr(연 약 9억 달러 추정)가 공시로 확인됩니다 [확인\*]. |
| 2 | **AI 에이전트 간 결제 시장은 "건수는 크고 돈은 작다"입니다.** x402는 누적 1.385억 건이지만 거래의 약 50~64%가 허수로 추정되고 [3자·교차], 실제 에이전트 결제는 월 약 5천~1.1만 달러로 추정됩니다 [3자]. Olas는 누적 거래액이 약 10.8만 달러입니다 [3자]. ACP는 최근 7일 거래액이 2.56 USDC입니다 [확인]. |
| 3 | **대형 프리랜서 마켓은 돈은 크지만 줄고 있습니다.** Fiverr 구매자 -25.8%, Upwork 활성 고객 -10%. 구매자당 지출은 늘어 **소수 고액 구매자 쏠림**이 커지고 있습니다 [확인\*]. |
| 4 | **신규 판매자 수익은 어디서나 극단적으로 쏠려 있습니다.** Gumroad 판매자 중앙값 월 72달러, 44%는 누적 0달러 [추정·3자]. Apify는 회사 발표로 상위가 월 1만 달러 이상이지만, 공개된 신규 사례는 3개월 차 월 약 200달러입니다 [3자]. |
| 5 | **AI 생성물 규제가 강해지는 중입니다.** Etsy는 2026-10-22부터 AI 생성 레시피·도안·설명서를 금지했습니다 [3자·교차]. 카카오 이모티콘은 생성형 AI 입점 제한을 유지 중입니다(2026년 변경 미확인). Adobe Stock·Freepik은 표시 조건으로 허용하지만 기여자 수익 감소 보고가 많습니다 [3자]. |
| 6 | **핵심 마켓 10개(우리 회사 기준):** Apify Store, 크몽, Fiverr, Adobe Stock, Upwork, Shopify App Store, Etsy(디지털), AWS Marketplace, Gumroad, 카카오 이모티콘. x402·ACP는 매출원이 아니라 **관찰 대상**입니다. |

---

## 1. 활성도 판정 기준

| 등급 | 정의 |
|---|---|
| **A** | 공시나 공식 발표로 연간 수억 달러(또는 수백억 원) 이상 거래가 확인되고, 다수 판매자에게 지급이 발생함 |
| **B** | 실거래와 지급이 확인되지만 규모가 작거나, 일부 판매자에게 몰려 있거나, 공개 수치가 제한적임 |
| **C** | 유료 거래는 있으나 소액·포화·감소, 또는 판매자 후기로 볼 때 신규 진입자 수익이 거의 없음 |
| **D** | 유료 거래가 거의 없음, 허수 비중이 큼, 결제 기능이 없음, 종료 중 |
| **판단 불가** | 공개 자료가 없어 판정하지 못함 [확인 필요] |

8개 질문: ① 유료 거래가 실제로 발생하는가 ② 반복 구매자가 있는가 ③ 상위 판매자에 집중되는가 ④ 신규 판매자도 수익이 나는가 ⑤ 신규 상품이 팔리는가 ⑥ 일회성인가 반복형인가 ⑦ 성장 중인가 ⑧ 판매 대금을 출금할 수 있는가 (기호: O 예 / △ 일부·조건부 / X 아니오 / ? 확인 불가)

---

## 2. 마켓별 활성도 분석표

### 2-1. 질문 ①~④

| # | 마켓 | ① 유료 거래 | ② 반복 구매자 | ③ 상위 집중 | ④ 신규 판매자 수익 |
|---|---|---|---|---|---|
| 1 | Virtuals ACP | △ 90일 완료 2,184건. 최근 7일 거래액 2.56 USDC [확인][S1] | △ 소수 봇형 구매자가 몰아서 발주 [확인][S1] | O 이미지 분야 139건 중 115건이 단일 구매자 [확인][S2] | X 우리 9개 상품 판매 0건. 90일 카테고리 고유 구매자 5명 [확인][S1] |
| 4 | x402 / Bazaar | △ 표면 거래는 큼. 허수 평균 63.94%(최고 90.21%) [3자][S7]. 약 절반이 허수 [3자][S6]. 실제 에이전트 결제 월 약 5천~1.1만 달러 [3자][S5] | △ 활성 지갑의 약 90%가 30일 안에 재충전 [3자][S4]. 봇 자동 충전일 가능성 [추정] | O 거래액의 95%가 1달러 이상 거래 [3자][S10]. Polygon 활동이 특정 스크래핑 facilitator에 집중 [3자][S7] | ? 공개 자료 없음 |
| 3 | Olas Mech | △ 누적 거래액 107,808달러, 수수료 546달러(2026-08-14) [3자][S14]. 월평균 약 6.2천 달러 [추정: 107,808 ÷ 약 17.5개월(2025-02-27 출시~2026-08-14)] | ? 예측 에이전트의 반복 호출로 보임 [추정] | O 거래의 96.3%가 Gnosis 체인 [3자][S14] | ? |
| 2 | Fetch.ai Agentverse | ? 거래액 비공개 [확인 필요] | ? | ? | ? |
| 5~6 | Nevermined · Skyfire | ? 고객 사례 발표만 있음 [3자][S17][S18] | ? | ? | ? |
| 7 | GPT Store | △ 미국 빌더에게 이용량 기반 지급(규모 비공개) [확인\*][S19] | 해당 없음 | O 상위 1%가 수익의 78%라는 주장(경쟁사 글) [3자][S19c] | X 한국 거주자는 지급 대상 아님 [확인\*][S19b] |
| 8 | ChatGPT Apps | X 자체 수익화 미정. 외부 링크 결제만 가능 [3자][S20b] | ? | ? | X |
| 9 | Poe | O 메시지당 가격, 구독 유도 보상 지급 [확인\*][S21] | ? | O 롱테일. 대부분 소액 [3자][S21c] | ? 국가 제한 |
| 10 | Smithery | X 자체 결제 없음 [3자·교차][S22] | - | - | X |
| 11 | MCPize 등 유료 MCP | △ 유료 서버는 전체의 3~6%이고 대부분 0달러 [3자][S22] | ? | ? | △ 소액 사례만 공개 [3자][S23] |
| 12 | Salesforce AgentExchange | O 기업 구매(사설 오퍼, 통합 청구) [확인\*][S29] | O 기업 계약 | ? | ? 법인·심사 장벽 |
| 13 | RapidAPI | ? 2026년 자료 없음 [확인 필요] | ? | ? | ? |
| 14 | Apify Store | O 개발자 지급 월 50만 달러 이상(2025 말) [확인\*][S25] | O 사용량 과금, 월 활성 사용자 기반 [3자][S25e] | O 상위 크리에이터 월 1만 달러 이상 [확인\*][S25b] | △ 3개월 차 사례: 사용자 64명(월 활성 13명), 최근 30일 약 200달러 [3자][S25e] |
| 15 | n8n Creator Hub | △ 유료 템플릿 "판매 0건" 후기. 구매자는 설치 대행을 원함 [3자][S26b] | X | ? | X |
| 17 | AWS Marketplace | O 기업 구매(AWS 청구서). 총액 비공개 [확인\*][S11] | O 1~36개월 계약·구독 | ? | △ 소규모 신규 판매자는 영업 장벽이 높음 [추정] |
| 19 | Shopify App Store | O 2025년 지급 13억 달러 [확인\*][S30] | O 월 구독형 앱 | ? 비공개. 상위 앱 집중으로 추정 [추정] | △ 첫 100만 달러까지 수수료 0%(신규 우대) [확인\*][S30b]. 개별 실적 자료 없음 |
| 20 | Chrome Web Store | △ 외부 결제로만 가능 [확인\*][S31] | △ 구독형 가능 | ? | △ "공급은 많고 실제 채택은 적다" [3자][S31c] |
| 21 | Figma Community | △ 기존 승인 판매자만 [확인\*][S32] | ? | ? | X 신규 승인 중단 |
| 24 | Envato Market | O 감소 중 | ? | O | X "새 상품은 판매가 0에 가깝다", "30일 판매 0건" [3자][S34c] |
| 25 | Notion 템플릿 | O 소액 | X 대부분 일회성 | O 상위 10% 누적 7,560달러 이상, 중앙값 520달러 미만 [추정·3자][S35] | △ 첫 3개월 300~1,200달러(판매 도구 업체 주장) [3자][S35b] |
| 26 | Gumroad | O 추정 총매출 2.06억 달러 [추정·3자][S36] | X 일회성 위주 | O 상위 1%가 77~99%(같은 출처 안에서도 상충) [추정·3자][S36] | X 판매자 중앙값 월 72달러, 44%는 누적 0달러 [추정·3자][S36][S35] |
| 27 | Etsy (디지털) | O 분기 GMS 26.5억 달러(디지털 비중 비공개) [확인\*][S37] | O 구매자당 연 126달러(+3.9%) [확인\*][S37] | ? | △ AI 상품 확산으로 일부 카테고리 매출 30~50% 감소 주장 [3자][S37c] |
| 28 | Creative Market | O | ? | ? | △ 수수료 50%로 판매자 몫 축소 [3자][S38] |
| 29 | PromptBase | O 소액(2.99~9.99달러) [3자][S39b] | ? | O | △ 신규는 4.99달러 가격 상한 [3자][S39b] |
| 30 | Lemon Squeezy | 종료 중 | - | - | X 신규 마감 |
| 32 | 카카오 이모티콘 | O | O 이모티콘 플러스 구독 250만 이상 [확인\*][S42] | O 상위 100개 IP를 "올해의 작가"로 선정 [확인\*][S42c] | △ 심사 통과가 관건(통과율 비공개) [확인 필요] |
| 33 | LINE Creators Market | O | ? | O 대만 상위 10명 매출 16억 엔 [확인\*][S43] | ? |
| 34 | OGQ 마켓 | O | ? | ? | ? [확인 필요] |
| 35 | Adobe Stock | O 회사 발표로 지급 사상 최고(날짜 미상) [확인\*][S45] | O 구독 구매자의 다운로드 | ? | △ 회사는 "신규 기여자 수익 가속"이라고 하나 포럼에는 2026년 다운로드 최대 80% 감소 보고 [3자][S45b] |
| 37 | Freepik | O 다운로드당 약 0.04~0.07달러 [3자][S47b] | O 구독 다운로드 | ? | △ 6개월간 6,365다운로드에 265.76유로를 번 사례 [3자][S47b] |
| 38 | CGTrader | O | ? | ? | △ AI 생성 모델은 업로드의 1/6이지만 판매의 2.6% [3자][S49] |
| 40 | Fab | O 2025년 지급 2,400만 달러 이상(원출처 미확인) [3자][S48b] | ? | O 할인 이벤트가 월매출의 평균 50% [확인\*][S48] | ? 판매자 2만 명으로 2배 증가(경쟁 심화) [확인\*][S48] |
| 41~42 | KDX · 금융데이터거래소 | ? 공개 실적 없음 [확인 필요] | ? | ? | ? |
| 43 | Datarade | ? [확인 필요] | ? | ? | ? |
| 44 | AWS Data Exchange | O 유료 구독 존재(규모 비공개) [확인\*][S52] | O 1~36개월 구독 | ? | ? |
| 45 | Kaggle | X 무료 공유 플랫폼 | - | - | - |
| 46 | 크몽 | O 2025년 흑자 전환 [3자][S53c] | O 기업 반복 발주 [추정] | O 상위 10% 월평균 663만 원 [확인\*][S53] | ? 하위 판매자 자료 없음 |
| 47 | 숨고 | O 고수가 견적 발송 비용 지불 [3자][S54] | △ | ? | △ 견적 비용 부담 불만 [3자][S54] |
| 48 | Fiverr | O 연 구매자 지출 약 8.95억 달러 [추정: 활성 구매자 240만 × 구매자당 373달러][S55] | O 구매자당 지출 +12.9% [확인\*][S55] | O 고액 구매자 비중 증가 [확인\*][S55] | △ 구매자 -25.8%로 신규 노출 경쟁 심화 [추정] |
| 49 | Upwork | O 분기 GSV 9.14억 달러 [확인\*][S56] | O 고객당 GSV 5,418달러(+8%, 기존 고객 중심) [확인\*][S56] | O "고액 고객 중심으로 고객 구성 변화" [확인\*][S56b] | △ 신규 고객 유치·유지 모두 감소 [확인\*][S56b] |
| 51 | 클래스101 | O 구독(월 19,000원) [3자][S58b] | O 구독 | ? | ? |
| 53 | 아이디어스 | O 연 약 2천억 원 추정(비공식) [3자][S60b] | ? | O 상위 10% 작가 월 약 2천만 원(2024 회사 발표) [확인\*][S60] | △ 작가당 평균 매출 +98%(회사 발표) [확인\*][S60] |
| 54 | 텀블벅 | O 누적 5,000억 원(2026-06-29) [확인\*][S61] | ? | ? | ? |
| 55 | 와디즈 | O 2026 상반기 메이커 5,100명, 프로젝트 1.24만 건 [3자][S62] | ? | ? | ? |
| 50·52·56·57 | 스마트스토어 디지털, 탈잉, 리디, 교보·유페이퍼 | ? 공개 실적 없음 [확인 필요] | ? | ? | ? |

### 2-2. 질문 ⑤~⑧ + 활성도 등급

| # | 마켓 | ⑤ 신규 상품 판매 | ⑥ 일회성 vs 반복 | ⑦ 성장 | ⑧ 출금 | **등급** |
|---|---|---|---|---|---|---|
| 1 | Virtuals ACP | X 이미지·로고 신규 상품 완료 0건 [확인][S2] | 반복(봇 발주) | **감소** 월 10,311건에서 517건(-95%) [확인][S1] | O USDC | **D** |
| 4 | x402 / Bazaar | ? | 반복(호출당 결제) | 건수 증가, 금액 정체. 2025-11 최고 515만 달러에서 2026-05 119만 달러(-77%)라는 보도 [3자][S8][확인 필요: 원문 대조 못함] | O USDC 즉시 | **C~D** |
| 3 | Olas Mech | ? | 반복 | 주간 64,757건이지만 금액은 미미 [3자][S14] | O 온체인 | **D** |
| 2 | Fetch.ai | ? | ? | 등록 수만 증가 | △ FET·USDC | **판단 불가** |
| 5~6 | Nevermined · Skyfire | ? | 반복(과금 인프라) | 인프라 단계 | ? | **판단 불가** (인프라라 마켓 아님) |
| 7 | GPT Store | ? | - | 정체 | X (한국) | **D** |
| 8 | ChatGPT Apps | - | - | 초기 | X | **D (관찰)** |
| 9 | Poe | ? | 반복(메시지) | ? | ? 국가 제한 | **C** |
| 10 | Smithery | - | - | 등록만 증가 | X | **D** (무료 등록 플랫폼) |
| 11 | MCPize 등 | △ | 반복(구독·호출) | 초기 | △ Stripe Connect(한국 [확인 필요]) | **C~D** |
| 12 | AgentExchange | ? | 반복(계약) | 확대(2026-04 통합) | O | **판단 불가 / 진입 장벽 높음** |
| 13 | RapidAPI | ? | 반복(구독) | 정체 추정 | ? | **판단 불가** |
| 14 | Apify Store | △ 신규 Actor도 수익 발생(소액) [3자][S25e] | **반복**(사용량 과금) | 성장. 누적 400만 달러, 월 50만 달러 이상 [확인\*][S25] | O 매월 [확인\*][S25c] | **B** |
| 15 | n8n | X | 일회성 | - | ? | **D** |
| 17 | AWS Marketplace | ? | **반복**(계약) | 성장. AI 에이전트 카테고리 1년 만에 3,400개 이상 [3자][S12] | O | **A** (신규 진입 난이도 높음) |
| 19 | Shopify App Store | ? | **반복**(월 구독) | 성장. 약 10억 달러에서 13억 달러로 [확인\*][S30][S30c] | O | **A** |
| 20 | Chrome Web Store | ? | 반복 가능 | 포화 | 외부 결제 | **C** |
| 21 | Figma Community | X | - | 축소 | - | **D** (신규 불가) |
| 24 | Envato Market | X [3자][S34c] | 일회성 | **감소** | O | **C** |
| 25 | Notion 템플릿 | △ | 일회성 | 포화 | 판매 채널별 | **C** |
| 26 | Gumroad | △ | 일회성 | 정체 | O PayPal [확인\*][S36c] | **C** |
| 27 | Etsy (디지털) | ? | 일회성 + 재구매 | 회복 GMS +8.8%, 구매자 +1% [확인\*][S37] | O (지원 국가만, 한국 [확인 필요]) | **A** |
| 28 | Creative Market | ? | 일회성 | 판매자 몫 축소 | ? | **C** |
| 29 | PromptBase | △ (가격 상한) | 일회성 | 정체 [추정] | ? | **C~D** |
| 30 | Lemon Squeezy | - | - | 종료 | 2027-03-31까지 | **D** (종료) |
| 32 | 카카오 이모티콘 | O 누적 70만 개에서 85만 개로 [확인\*][S42][S42b] | 일회성 구매 + 구독 | 안정·성장. 발신 2,800억 건에서 3천억 건으로 [확인\*][S42b] | O | **B** (거래액 비공개) |
| 33 | LINE Creators Market | ? | 일회성 + 구독 [확인 필요] | 대만 성장 [확인\*][S43] | O [확인 필요: 한국 계좌 절차] | **B** |
| 34 | OGQ | ? | 일회성 | ? | O | **판단 불가** |
| 35 | Adobe Stock | △ AI 포화 [3자][S45b] | 반복(구독) | **상충**(회사 "최고" 대 기여자 "급감") | O Payoneer [확인\*][S45c] | **B** |
| 37 | Freepik | △ | 반복(구독) | 단가 하락 | O 최소 25달러 [확인\*][S47] | **C** |
| 38 | CGTrader | △ (AI 모델은 판매 비중 낮음) | 일회성 | 지급 +13%라는 주장 [3자][S48b] | O | **C** |
| 40 | Fab | ? | 일회성(이벤트 판매 비중 큼) | 성장(상품 3배, 판매자 2배) [확인\*][S48] | O | **B** |
| 41~43 | KDX · 금융데이터 · Datarade | ? | 반복(B2B) | ? | ? | **판단 불가** |
| 44 | AWS Data Exchange | ? | 반복 | ? | O | **판단 불가** |
| 45 | Kaggle | - | - | - | - | **무료 공유 플랫폼** |
| 46 | 크몽 | ? | 혼합(단건 + 기업 반복) | 성장(흑자 전환) [3자][S53c] | O | **A** |
| 47 | 숨고 | ? | 단건 | ? | O | **C** [확인 필요] |
| 48 | Fiverr | △ | 혼합 | **감소** 매출 -15.8%, 구매자 -25.8% [확인\*][S55] | O | **A (감소)** |
| 49 | Upwork | △ | **반복**(기존 고객) | **감소** GSV -10.1% [확인\*][S56] | O | **A (감소)** |
| 51 | 클래스101 | ? | 반복(구독) | 회복 [3자][S58] | O | **B** [확인 필요] |
| 53 | 아이디어스 | ? | 일회성 + 재구매 | ? | O | **B** |
| 54 | 텀블벅 | O (신규 프로젝트 지속) | 일회성(프로젝트) | 성장. 연평균 약 667억 원 [추정: (5,000억 − 1,000억) ÷ 약 6년, 2020년 1,000억 원 달성 기준][S61] | O | **B** |
| 55 | 와디즈 | O | 일회성 + 스토어 재구매 | 성장. 5월 MAU 1,082만 [3자][S62] | O | **B** |
| 50·52·56·57 | 스마트스토어 디지털, 탈잉, 리디, 교보·유페이퍼 | ? | ? | ? | O | **판단 불가** |

> 등급 분포 [추정·정성]: A 6 / B 9 / C 9 / C~D 3 / D 8 / 판단 불가 17 / 무료·결제 기능 없음 5 = **57개** (묶음 행은 개별로 셈).
> 표에 행이 없는 마켓: Make·Zapier, Postman, Google Workspace, WordPress.org는 "무료·결제 기능 없음"입니다(A1 1-A 참조). Payhip은 마켓이 아니라 판매 도구라 자체 유입이 필요하고, Shutterstock·TurboSquid는 "판단 불가 [확인 필요]"입니다.

---

## 3. 교차검증 노트 (공식 발표 vs 판매자 후기·온체인)

| 마켓 | 공식·홍보 주장 | 반대 증거·교차검증 | 판단 |
|---|---|---|---|
| x402 | Base 누적 1.385억 건(Chainalysis) [3자][S4], 전체 2억 건 이상(Major Matters 추적기, 집계 방식 상이) [3자][확인 필요] | 허수 평균 63.94% [3자][S7], 약 절반이 인위적 [3자][S6], 실제 에이전트 결제 월 약 5천~1.1만 달러 [3자][S5]. 2025년 말 밈코인 열풍이 초기 건수를 부풀림 [3자][S4] | **건수 지표는 신뢰 불가.** 테스트·자기거래·스크래핑 봇 결제가 다수 |
| Olas Mech | "AI 에이전트 바자" [S15] | 누적 1,903만 건인데 금액은 10.8만 달러로 건당 평균 약 0.6센트 [추정: 107,808 ÷ 19,030,637] [3자][S14] | 스테이킹 보상을 받기 위한 활동 요건 충족용 요청일 가능성이 높음 [추정]. **보상성 거래** 의심 |
| Virtuals ACP | 누적 aGDP 4.79억 달러 이상(회사) [3자][S65] | v2 월 거래 -95%, 7일 거래액 2.56 USDC, 테스트 거래(164건)가 실거래(15건)보다 많음 [확인][S1][S2] | 누적 지표와 최근 실거래가 크게 다름 |
| Fetch.ai | 등록 에이전트 약 300만 | 거래액 공개 없음. "에이전트 수만으로는 경제 활동을 알 수 없다"는 보도 지적 [3자][S16] | 판단 불가 |
| Apify | 상위 월 1만 달러 이상, 월 50만 달러 이상 지급 [확인\*][S25] | 개인 개발자 3개월 차 월 약 200달러 [3자][S25e] | 돈은 실제로 움직임. **신규는 소액부터 시작** |
| Adobe Stock | 제출·라이선스·지급 사상 최고 [확인\*][S45] | 2026년 포럼에 다운로드 최대 80% 감소, AI 반려 증가 보고 [3자][S45b] | 총액은 늘어도 **개인당 수익은 감소** 가능성 |
| Gumroad | 직접 판매 수수료 10% | 판매자 중앙값 월 72달러, 44%는 0달러 [추정·3자][S36] | 판매 도구에 가깝고 **자체 유입이 필요**함 |
| Etsy | GMS +8.8% [확인\*][S37] | AI 상품 확산으로 일부 카테고리 매출 30~50% 감소, 2026-10 AI 규정 강화 [3자][S37c] | 플랫폼은 성장하나 **AI 디지털 상품은 역풍** |
| n8n | 인증 크리에이터 유료 판매 가능 [확인\*][S26] | "유료 템플릿 판매 0건", 구매자는 설치 대행을 원함 [3자][S26b] | 템플릿보다 **설치·대행 서비스**에 수요 |
| Envato | 저자 누적 수익 13억 달러 이상 [확인\*][S34] | "30일 판매 0건", 2026-07 수수료 50% 일괄 [3자][S34c][S34b] | 축소 시장 |
| MCP 마켓 | "MCP는 새로운 SaaS" | 서버 1.5만~1.7만 개 중 유료는 3~6%이고 대부분 0달러 [3자][S22] | 아직 돈이 거의 안 움직임 |

---

## 4. 핵심 마켓 10개 선정 (우리 회사 기준)

### 4-1. 선정 기준 (100점, 정성 평가 [추정])

| 기준 | 배점 | 설명 |
|---|---|---|
| 실거래 확인 | 30 | 공시·공식 지급액 확인 정도(2절 ①⑦) |
| 한국 거주자 판매·출금 | 20 | 1-B표와 2절 ⑧ |
| 우리 역량 적합 | 25 | ACP 엔진(웹→마크다운, 토큰 점검, 공급자 추천), 이미지·원본 보존 검수, 캐릭터, 디지털 상품 |
| AI 생성물·자동화 허용 | 15 | AI 생성물 규정, API 연동 |
| 진입 비용·장벽 | 10 | 심사, 법인 요건, 개발 부담 |

### 4-2. 점수와 선정 결과

| 순위 | 마켓 | 실거래(30) | 한국(20) | 적합(25) | AI(15) | 진입(10) | **합계** | 선정 근거 (한 줄) |
|---|---|---|---|---|---|---|---|---|
| 1 | **Apify Store** | 22 | 15 | 25 | 15 | 9 | **86** | 월 50만 달러 이상 개발자 지급 [확인\*], 사용량 과금, MCP 연동. ACP 엔진을 그대로 Actor로 옮길 수 있음 |
| 2 | **크몽** | 22 | 20 | 20 | 13 | 9 | **84** | 국내 최대 서비스 마켓(회원 455만, 상위 10% 월 663만 원) [확인\*]. AI 이미지·자동화 대행 즉시 판매 가능 |
| 3 | **Fiverr** | 25 | 16 | 18 | 13 | 8 | **80** | 연 약 9억 달러 구매 [추정]. AI 서비스 카테고리. 단, 구매자 -25.8% |
| 4 | **Adobe Stock** | 18 | 18 | 18 | 15 | 10 | **79** | AI 생성물 공식 허용, 한국은 Payoneer 출금 [확인\*]. 이미지 엔진 재사용 가능. 개인 수익 감소 보고 |
| 5 | **Upwork** | 27 | 16 | 15 | 13 | 6 | **77** | 분기 GSV 9.14억 달러, 고객당 5,418달러 [확인\*]. 고단가 프로젝트형 |
| 6 | **Shopify App Store** | 30 | 14 | 12 | 15 | 4 | **75** | 2025년 지급 13억 달러, 첫 100만 달러 수수료 0% [확인\*]. 개발·심사 부담 큼 |
| 7 | **Etsy (디지털)** | 28 | 8 | 18 | 10 | 8 | **72** | 분기 GMS 26.5억 달러, 구매자 8,750만 [확인\*]. 한국 입점 가능 여부와 AI 규정 [확인 필요] |
| 8 | **AWS Marketplace** | 22 | 10 | 22 | 15 | 3 | **72** | AI 에이전트 4천 개 이상, 2026-11부터 x402 에이전트 구매 지원 [확인\*]. 기업 예산이 실재. 진입 장벽 높음 |
| 9 | **Gumroad** | 12 | 18 | 18 | 12 | 10 | **70** | PayPal로 한국 출금 가능 [확인\*]. 프롬프트·템플릿·가이드 직접 판매. 자체 유입 필요 |
| 10 | **카카오 이모티콘** | 22 | 20 | 15 | 3 | 7 | **67** | 국내 최대 캐릭터 디지털 상품(85만 개, 구독 250만 이상) [확인\*]. **AI 생성물 제한**, 무슈붕·겨울곰은 **권리 확인 필요** |
| 차순위 | LINE Creators Market | 20 | 16 | 14 | 7 | 9 | 66 | 대만 상위 10명 16억 엔 [확인\*]. AI 규정 [확인 필요] |
| 차순위 | x402 / Bazaar | 5 | 12 | 25 | 15 | 9 | 66 | 적합도는 최고지만 실거래가 작아 **관찰 대상**(같은 엔진을 x402로도 노출) |
| 차순위 | 텀블벅·와디즈 | 22 | 20 | 8 | 7 | 6 | 63 | 돈은 크지만 실물·IP 프로젝트형이라 우리 상품과 맞지 않음 |
| 차순위 | Fab | 18 | 14 | 8 | 8 | 8 | 56 | 3D·게임 에셋이 주력이라 적합도 낮음 |
| 차순위 | Envato | 15 | 14 | 14 | 3 | 7 | 53 | 감소 추세, AI 제한 |

> 해석: 점수는 정성 평가이며 실적이 아닙니다 [추정]. B팀(수수료·정산)의 결과에 따라 한국 출금 점수는 조정이 필요합니다.

---

## 5. 최종 결론

### 5-1. 지금 실제로 돈이 움직이는 시장 Top 10 (돈의 규모와 근거 등급 기준, 적합도 무관)

| 순위 | 마켓 | 돈이 움직이는 근거 | 등급 |
|---|---|---|---|
| 1 | Etsy | 2026 3분기 GMS 26.47억 달러(+8.8%), 활성 구매자 8,750만, 판매자 580만 [확인\*][S37] | A |
| 2 | Upwork | 2026 3분기 GSV 9.141억 달러(-10.1%), 활성 고객 71.7만 [확인\*][S56] | A (감소) |
| 3 | Shopify App Store | 2025년 파트너 지급 13억 달러 [확인\*][S30] | A |
| 4 | Fiverr | 활성 구매자 240만 × 구매자당 373달러 ≈ 연 8.95억 달러 [추정][S55] | A (감소) |
| 5 | AWS Marketplace | 상품 약 4만 개, 기업 구매가 AWS 청구서로 정산. 총액 비공개 [3자][S12][확인\*][S11] | A |
| 6 | 크몽 | 회원 455만, 상위 10% 월 663만 원 [확인\*][S53], 2025년 흑자 전환 [3자][S53c] | A |
| 7 | 텀블벅·와디즈 | 텀블벅 누적 5,000억 원(연평균 약 667억 원 [추정]) [확인\*][S61]. 와디즈 MAU 1,082만 [3자][S62] | B |
| 8 | 카카오 이모티콘 | 누적 85만 개, 발신 3천억 건, 구독 250만 이상, 누적 10억 원 이상 작가 존재 [확인\*][S42] | B |
| 9 | LINE Creators Market | 대만 상위 10명 매출 16억 엔(2026-07) [확인\*][S43] | B |
| 10 | Apify Store | 개발자 지급 월 50만 달러 이상, 누적 400만 달러 이상 [확인\*][S25] | B |

차순위: Envato(누적은 크나 감소), Adobe Stock(회사 발표와 기여자 후기가 상충), Fab(2025년 지급 2,400만 달러 이상 [3자]), 아이디어스(연 약 2천억 원 추정 [3자]).

### 5-2. 존재하지만 돈이 거의 안 움직이는 시장

| 마켓 | 근거 |
|---|---|
| Virtuals ACP | 최근 7일 거래액 2.56 USDC, v2 월 거래 -95% [확인][S1] |
| x402 / Bazaar (실거래 기준) | 허수 50~64%, 실제 에이전트 결제 월 약 5천~1.1만 달러 [3자·교차][S5][S6][S7] |
| Olas Mech Marketplace | 누적 거래액 약 10.8만 달러, 수수료 546달러. 보상성 거래 의심 [3자][S14] |
| Fetch.ai Agentverse | 에이전트 약 300만 개 등록, 거래액 비공개 [3자][S16] |
| Nevermined · Skyfire | 결제 인프라. 공개된 거래 규모 없음 [3자][S17][S18] |
| GPT Store | 수익배분이 미국 한정이고 확대 소식 없음 [확인\*][S19] |
| ChatGPT Apps | 개발자 수익화 미정 [3자][S20b] |
| Smithery 및 MCP 마켓 전반 | 자체 결제 없음. 유료 서버 3~6%, 대부분 0달러 [3자][S22] |
| n8n·Make·Zapier 템플릿 | 판매 0건 후기, 판매형 마켓 없음 [3자][S26b][확인\*][S27] |
| Chrome Web Store · Google Workspace | 자체 결제 없음 [확인\*][S31][S33] |
| Figma Community 유료 | 신규 판매자 승인 중단 [확인\*][S32] |
| Postman API Network · Kaggle · WordPress.org | 무료 공유 플랫폼 |
| Lemon Squeezy | 2027-03-31 종료 [3자·교차][S40] |
| PromptBase · Notion 템플릿 | 저가·포화. 중앙값 수익 낮음 [3자][S39][S35] |
| KDX · 금융데이터거래소 · Datarade | 공개된 거래 실적 없음 [확인 필요] |

### 5-3. 우리 회사에 대한 함의

1. **ACP와 x402는 매출원이 아니라 "에이전트 결제 실적·평판 확보용"입니다.** 같은 엔진을 Apify Store(사용량 과금)와 AWS Marketplace(x402 에이전트 구매)에 함께 등록하는 것이 돈이 움직이는 곳과 에이전트 결제를 동시에 잡는 경로입니다.
2. **즉시 매출 경로는 국내 서비스 마켓(크몽)과 해외 프리랜서 마켓(Fiverr·Upwork)입니다.** 템플릿보다 "설치·대행·결과물 납품"에 수요가 있다는 교차 근거가 있습니다(n8n 후기, 크몽 상위 10% 실적).
3. **이미지·캐릭터는 AI 규정을 먼저 확인해야 합니다.** Adobe Stock·Freepik은 AI를 허용하지만 단가가 하락 중입니다. 카카오는 AI를 제한합니다. 회사 캐릭터(무슈붕·겨울곰)와 로고는 **권리 확인 필요**입니다.
4. 모든 수수료·출금·세무 조건은 **최신 기준 확인 필요**입니다(B팀 정산 조사와 대조).

---

## 6. 조사 한계

- WebFetch가 다수 도메인(trmlabs.com, glenbrook.com, olas.network, kakaocorp.com, x402scan.com, dev.to)에서 차단되어, 공식 수치는 검색엔진 발췌로 확인했습니다([확인\*]). 외부 공유 전에 원문 대조가 필요합니다.
- 조사 도중 세션 웹 검색 한도에 도달해 숨고·스마트스토어·TurboSquid·Zapier·Kaggle·리디·교보의 세부 정책과 카카오 2026 정산 정책을 추가 확인하지 못했습니다.
- 온체인 대시보드(x402scan, Dune, Olas)를 직접 조회하지 못해 3자 분석(Chainalysis, TRM Labs, Artemis 기반, RootData)으로 대체했습니다.
- 가입, 등록, 결제, 게시, 연락은 하지 않았습니다. 과금 도구는 사용하지 않았습니다.

---

## 출처 (A1과 번호 동일, 데이터 기준일은 A1 출처 목록 참조)

- S1: `acp-commerce/docs/BUSINESS-PLAN-2026-12.md` (기존 조사, 2026-12-09)
- S2: `origin/ccr-704e5dcf-originallock:acp-commerce/docs/originallock/01-market-research.md` (기존 조사, 2026-12-09)
- S10: [TFTC – Chainalysis: x402 결제 가치의 95%가 1달러 이상 거래](https://www.tftc.io/agentic-payments-x402-above-one-dollar-chainalysis/) (2026)

[S4]: https://crypto.news/ai-agents-made-138-million-crypto-payments-what-did-they-buy/
[S5]: https://www.trmlabs.com/trm-tech-blog/whos-actually-paying-measuring-ai-agent-payments-onchain
[S6]: https://forkast.news/half-of-x402s-transaction-volume-is-artificial-the-infrastructure-layer-keeps-building-anyway/
[S7]: https://4pillars.io/en/comments/x402-on-polygon-real-or-gamed
[S8]: https://cryptobriefing.com/solana-x402-market-share-dominance/
[S10]: https://www.tftc.io/agentic-payments-x402-above-one-dollar-chainalysis/
[S11]: https://aws.amazon.com/blogs/awsmarketplace/aws-marketplace-helps-humans-and-agents-buy-deploy-and-transact/
[S12]: https://letsdatascience.com/news/aws-marketplace-ai-agent-category-passes-3400-listings-a636e937
[S14]: https://www.rootdata.com/projects/detail/Autonolas?k=Nzk2NA%3D%3D
[S15]: https://olas.network/mech-marketplace
[S16]: https://cryptobriefing.com/fetch-ai-agent-marketplace-3-million-agents/
[S17]: https://financialit.net/news/payments/nevermined-unlocks-autonomous-agent-card-payments-x402-opening-new-market-publishers
[S18]: https://stellagent.ai/insights/skyfire-kyapay-know-your-agent
[S19]: https://openai.com/index/introducing-the-gpt-store/
[S19b]: https://community.openai.com/t/guidance-for-gpt-store-builders-outside-the-us/1357911
[S19c]: https://dev.to/uandai/gpt-store-vs-ai-agent-marketplaces-where-developers-actually-earn-money-in-2026-4mhj
[S20]: https://openai.com/index/developers-can-now-submit-apps-to-chatgpt/
[S20b]: https://martech.org/openai-expands-chatgpt-into-an-app-platform-and-a-new-channel-for-marketers/
[S21]: https://creator.poe.com/docs/creator-monetization
[S21c]: https://plisio.net/ai/poe-ai
[S22]: https://dev.to/kirothebot/the-state-of-mcp-monetization-in-2026-where-builders-actually-get-paid-34k9
[S23]: https://dev.to/sai_93caeceb4f6a4d9969910/i-monetized-my-mcp-server-on-mcpize-tier-structure-stripe-connect-real-numbers-4jhf
[S25]: https://natlawreview.com/press-releases/apify-bets-1m-independent-developers-building-ais-missing-tools
[S25b]: https://help.apify.com/en/articles/8684010-how-does-actor-monetization-work
[S25c]: https://docs.apify.com/actors/publishing/monetize/monthly-payouts.md
[S25e]: https://dev.to/boo_n/3-months-shipping-my-first-apify-actor-64-users-200mo-and-everything-i-got-wrong-52i7
[S26]: https://docs.n8n.io/contribute/create-templates
[S26b]: https://community.n8n.io/t/do-people-actually-pay-for-n8n-templates-or-only-for-someone-to-set-them-up/326627
[S27]: https://www.make.com/en/affiliate
[S29]: https://www.salesforce.com/it/news/press-releases/2026/04/17/nasce-agentexchange-il-marketplace-unificato-per-limpresa-agentica/
[S30]: https://www.shopify.com/uk/plus/partners
[S30b]: https://shopify.dev/docs/apps/launch/distribution/revenue-share.md
[S30c]: https://shopify.dev/changelog/update-to-shopifys-app-developer-revenue-share
[S31]: https://groups.google.com/a/chromium.org/g/chromium-extensions/c/LUeUGdbQVHk
[S31c]: https://konabayev.com/blog/extension-monetization-statistics-2026/
[S32]: https://help.figma.com/hc/en-us/articles/12067637274519-About-selling-Community-resources
[S33]: https://developers.google.com/workspace/marketplace/release-notes
[S34]: https://investor.shutterstock.com/node/13786
[S34b]: https://freemius.com/blog/envato-alternatives-wordpress-sellers/
[S34c]: https://forums.envato.com/t/100-drop-in-sales-i-need-advice/488973
[S35]: https://insightraider.com/en/answers/is-selling-notion-templates-profitable
[S35b]: https://www.sendowl.com/blog/tips-and-advice/best-selling-notion-template-categories
[S36]: https://insightraider.com/en/state-of-gumroad-2026
[S36c]: https://gumroad.com/help/article/13-getting-paid
[S37]: https://www.sec.gov/Archives/edgar/data/0001370637/000137063726000090/q326shareholderletter.htm
[S37c]: https://digitalcommerce360.com/2026/10/26/etsy-ai-policy
[S38]: https://support.creativemarket.com/hc/en-us/articles/4404542383259-Creative-Market-Platform-Fee
[S39]: https://promptbase.com/blog/promptbase-select-creators
[S39b]: https://cartmango.com/sell-ai-prompts/
[S40]: https://www.lemonsqueezy.com/blog/2026-update
[S42]: https://www.kakaocorp.com/page/detail/11353
[S42b]: https://www.kakaocorp.com/page/detail/11818?lang=ENG
[S42c]: https://www.kakaocorp.com/page/detail/11920
[S43]: https://www.linecorp.com/pr/news/global/20260715/
[S45]: https://blog.adobe.com/en/fpost/growing-responsibly-age-of-ai
[S45b]: https://community.adobe.com/questions-38/has-anyone-else-experienced-a-sudden-drop-in-adobe-stock-downloads-in-2026-1630684
[S45c]: https://helpx.adobe.com/stock/contributor/payments-earnings/payment-taxes/payment-requirements.html
[S47]: https://www.freepik.com/ai/faq/faqs-for-contributors
[S47b]: https://autokeyworder.com/blog/freepik-contributor-guide
[S48]: https://www.unrealengine.com/news/fab-2025-year-in-review
[S48b]: https://tech-insider.org/unity-asset-store-vs-fab-vs-cgtrader-2026/
[S49]: https://fortune.com/2026/08/20/ai-product-fatigue-online-marketplace-ecommerce/
[S52]: https://aws.amazon.com/data-exchange/why-aws-data-exchange/
[S53]: https://kmong.com/seller/become-a-seller
[S53c]: https://magazine.hankyung.com/job-joy/article/202602118922d
[S54]: https://soomgo.com/terms/pro-membership-new/2026-07-07
[S55]: https://www.sec.gov/Archives/edgar/data/0001762301/000117891326002276/exhibit_99-1.htm
[S56]: https://www.sec.gov/Archives/edgar/data/0001627475/000162747526000053/upwork3q26-pressrelease_3q.htm
[S56b]: https://www.sec.gov/Archives/edgar/data/0001627475/000162747526000055/upwk-20260930.htm
[S58]: https://www.koreabizreview.com/articles/kbr-legacy-7552
[S58b]: https://demoday.co.kr/bm-analysis/120
[S60]: https://byline.network/2024/11/14_2019297631/
[S60b]: https://maily.so/kohmandoo/posts/pmjz65gwrwk
[S61]: https://byline.network/2026/08/18_92827172/
[S62]: https://view.asiae.co.kr/article/2026071609145975041
[S65]: https://decrypt.co/309495/virtuals-protocol-revenue-crashes-as-ai-agent-demand-sinks
