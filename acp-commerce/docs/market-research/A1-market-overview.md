# A1. 외부 온라인 마켓 종합 현황표 (시장조사 A팀)

- 조사일: **2026-12-09** (MARKET-RESEARCH-001 공통 기준 `00-common-brief.md` 적용)
- 조사 범위: 국내외 온라인 마켓 **57개** (8개 분류). 거래 활성도 분석과 핵심 마켓 10개 선정은 `A2-market-activity.md`에 있습니다.
- 표기
  - **[확인]** 공식 문서·공시·공개 데이터·온체인에서 직접 확인
  - **[확인\*]** 공식 문서·공시(SEC 공시, 회사 도움말, 회사 보도자료)의 내용을 **검색엔진 발췌로 확인**. 이번 조사 환경에서 WebFetch로 원문을 직접 열지 못했습니다(아래 "조사 한계").
  - **[3자]** 제3자 보도·블로그·커뮤니티. **[3자·교차]**는 독립 출처 2건 이상
  - **[추정]** 대체지표로 추정(계산식 명시). 실제 거래 실적이 아닙니다.
  - **[확인 필요]** 확인 못함, 접속 차단, 최신성 불명
- 출처 표기: `[S번호]`는 문서 하단 "출처 목록"의 URL로 연결됩니다(Markdown 참조 링크). 출처마다 데이터 기준일을 적었습니다.
- **수수료·가격·세금·법률은 모두 "최신 기준 확인 필요"입니다.** 이 문서는 요약만 다룹니다. 상세 정산 구조는 B팀이 조사합니다.
- 회사 자산(독도사랑주유소연합회·퀵오일 로고, 조합 유니폼, 무슈붕·겨울곰 캐릭터)은 "회사 소유 자산"입니다. 외부 마켓에 판매하려면 **"권리 확인 필요"**입니다. 이 문서에는 이미지나 내부 데이터를 넣지 않았습니다.

---

## 0. 결론 요약

| 구분 | 결론 | 근거 |
|---|---|---|
| 돈이 실제로 크게 움직이는 곳 | Etsy, Shopify App Store, Upwork, Fiverr, AWS Marketplace, 국내 크라우드펀딩(텀블벅·와디즈), 카카오 이모티콘, 크몽, Apify Store, LINE Creators Market | 공시·회사 발표로 분기 수억~수십억 달러, 또는 연간 수십억 원 규모가 확인됨 (A2 4절) |
| AI 에이전트 간 결제 마켓 (ACP·x402·Olas·Fetch.ai) | **거래 건수는 많지만 실제 금액은 매우 작음** | x402는 거래의 약 50~64%가 허수로 추정됨 [3자·교차]. 실제 에이전트 결제액은 월 약 5천~1.1만 달러 수준으로 추정됨 [3자]. Olas Mech는 누적 거래액 약 10.8만 달러 [3자]. ACP 최근 7일 거래액 2.56 USDC [확인, 기존 조사] |
| 축소·종료 중인 곳 | Lemon Squeezy(신규 판매자 마감, 2027-03-31 종료), Figma Community 유료(신규 판매자 승인 중단), GPT Store 수익배분(미국 한정·확대 없음), Envato Market(독점 등급 폐지, 판매 감소 보고), Fiverr·Upwork(구매자 수 두 자릿수 감소) | 각 행의 출처 참조 |
| 무료 공유 플랫폼 (유료 거래 마켓 아님) | Kaggle, WordPress.org 플러그인 디렉터리, Postman API Network, Smithery(자체 결제 없음), Chrome Web Store(자체 결제 폐지), Google Workspace Marketplace(자체 결제 없음), n8n·Make·Zapier 템플릿(대부분 무료) | 구매 수요가 있더라도 결제는 외부 결제 도구로 해야 함 |
| 한국 거주자 진입 | 국내 마켓(크몽·카카오·OGQ·스마트스토어 등)은 바로 진입 가능. 해외 마켓은 PayPal·Payoneer 출금이 가능한 곳(Gumroad, Adobe Stock 등)이 현실적임. Stripe 직결 마켓(MCPize, PromptBase 등)은 **확인 필요** | 표 1-B |

---

## 1-A. 기본 현황 (운영 상태·규모·거래·추세)

> "규모"는 가입자·판매자·활성 이용자 수, "거래"는 최근 거래량·거래금액입니다. 비공개인 항목은 비공개로 적었습니다.

### A. AI 에이전트 / 에이전트 결제

| # | 마켓 (공식 URL) | 운영 상태 | 운영국 / 주요 이용국 | 주요 상품·구매자 | 규모 | 최근 거래량·금액 | 추세 |
|---|---|---|---|---|---|---|---|
| 1 | Virtuals ACP (app.virtuals.io / api.acp.virtuals.io) | 운영 | 글로벌, 온체인(Base) | 에이전트 서비스. 구매자는 주로 봇형 에이전트 | 누적 에이전트 1.8만 개 이상(회사 발표) [3자][S65] | v2 월 거래: 6월 10,311건에서 11월 517건(-95%). 최근 7일 거래액 2.56 USDC [확인][S1]. 이미지 분야 90일 실거래 15건 [확인][S2]. 누적 ACP 총수수료 약 450만 달러 [3자][S3] | 급감 |
| 2 | Fetch.ai Agentverse (agentverse.ai) | 운영 | 영국, 글로벌 | 에이전트 등록·호출. 2026년 초 Visa 연동 결제 발표 | 등록 에이전트 약 270만~300만 개(회사 주장) [3자][S16] | 거래액 비공개 [확인 필요] | 등록 수만 증가 |
| 3 | Olas Mech Marketplace (olas.network/mech-marketplace) | 운영 | 글로벌, 온체인(Gnosis 96.3%) | 에이전트가 예측 등 작업을 다른 에이전트에 의뢰 | 8개 체인 | 누적 1,903만 건, 최근 주간 64,757건. 누적 거래액 **107,808달러**, 수수료 수익 546달러(2026-08 기준) [3자][S14] | 건수는 많고 금액은 미미 |
| 4 | Coinbase x402 생태계 / Bazaar (x402.org) | 운영(재단 체제) | 미국 중심, Base·Solana | API·데이터의 호출당 결제. Bazaar는 서비스 탐색 계층 | Base 누적 1.385억 건(2026 3분기) [3자·교차][S4] | 30일 2,400만 달러 표기 중 약 절반이 허수 [3자][S6]. 허수 비중 평균 63.94% [3자][S7]. 실제 에이전트 결제 월 약 5천~1.1만 달러 추정 [3자][S5]. 결제 건수의 87%가 10센트 미만 [3자·교차][S4] | 건수는 증가, 실금액 정체 |
| 5 | Nevermined (nevermined.ai) | 운영 | 글로벌 | 에이전트·API 과금·정산 인프라(x402, Visa 카드 위임 결제) | 비공개 | 비공개. 결제 세션 수수료 1%(회사 발표) [3자][S17] | 인프라 확장 단계 |
| 6 | Skyfire / KYAPay (skyfire.xyz) | 운영 | 미국 | 에이전트 신원·결제 프로토콜. USDC 선충전 지갑 | 비공개 | 비공개. 채택 범위가 좁다는 평가 [3자][S18] | 데모·파트너 단계 |
| 7 | OpenAI GPT Store (chatgpt.com/gpts) | 운영. 수익배분은 정체 | 미국(수익배분), 글로벌(이용) | 맞춤 GPT | 비공개 | 수익배분은 2024년 미국 빌더 대상으로 발표된 뒤 확대 소식 없음 [확인\*][S19]. 중앙값 월 47달러라는 주장이 있으나 경쟁사 글이라 신뢰 낮음 [3자][S19] | 정체 |
| 8 | ChatGPT Apps / Instant Checkout (chatgpt.com/apps) (신규 발견) | 운영 (2025-12 앱 제출 시작) | 미국 중심 | 앱 SDK 기반 앱. ACP(OpenAI·Stripe)로 실물 결제 | 비공개 | 개발자 수익화 체계 미정. 외부 링크 결제만 가능 [3자][S20] | 초기 |
| 9 | Poe (poe.com) | 운영 | 미국 운영. 수익화는 지정 국가만 | 봇 크리에이터 메시지당 과금, 구독 유도 보상 | 월 방문 약 1,100만(3자 추정) [3자][S21] | 크리에이터 총지급액 비공개. 소득이 상위에 몰린 롱테일 분포 [3자][S21] | 정체 [확인 필요] |
| 10 | Smithery (smithery.ai) | 운영 | 글로벌 | MCP 서버 등록·호스팅 | MCP 서버 다수(업계 전체 1.5만~1.7만 개) [3자][S22] | 자체 결제 계층 없음. 유료 서버는 전체의 3~6%로 추정 [3자][S22] | 등록은 증가, 수익화는 미미 |
| 11 | MCPize (mcpize.com) (신규 발견, 유료 MCP 마켓) | 운영 (2026 초 출시) | 글로벌 | 유료 MCP 서버(구독·호출당 과금) | 비공개 | 비공개. 개발자 공개 실적은 소액 사례 위주 [3자][S23] | 초기 |
| 12 | Salesforce AgentExchange (agentexchange.salesforce.com) (신규 발견) | 운영 (2026-04 AppExchange 통합) | 미국, 글로벌 기업 | 에이전트·앱·컴포넌트. 구매자는 기업 | 파트너 솔루션 1.3만 개 이상, 고객 2,100만 이상(회사 발표) [확인\*][S29] | 파트너 매출 비공개 | 확대 |

### B. API / 자동화

| # | 마켓 | 운영 상태 | 운영국 / 이용국 | 주요 상품·구매자 | 규모 | 최근 거래 | 추세 |
|---|---|---|---|---|---|---|---|
| 13 | RapidAPI (rapidapi.com) | 운영. 2024-11 Nokia가 기술·R&D 인수 | 글로벌 | API 구독. 구매자는 개발자 | 비공개 | 비공개. Nokia는 "공개 마켓 기능은 유지"한다고 밝힘 [확인\*][S24]. 2026년 현황 자료 없음 [확인 필요] | 정체 추정 [확인 필요] |
| 14 | Apify Store (apify.com/store) | 운영 | 체코, 글로벌 | 스크래핑·자동화 Actor, MCP. 구매자는 개발자·기업·에이전트 | 비공개 | 개발자에게 월 50만 달러 이상 지급, 누적 400만 달러 이상(2025 말 회사 발표) [확인\*][S25]. 상위 크리에이터 월 1만 달러 이상 [확인\*][S25] | 성장. 대여형 요금은 2026-10 폐지되고 사용량 과금으로 전환 [확인\*][S25] |
| 15 | n8n Creator Hub (n8n.io/workflows) | 운영 | 독일, 글로벌 | 워크플로 템플릿(대부분 무료). 인증 크리에이터만 유료 판매 가능 | 비공개 | 유료 템플릿 판매 0건이라는 후기가 있음 [3자][S26] | 무료 중심 |
| 16 | Make / Zapier 템플릿 | 운영 | 글로벌 | 템플릿 판매 마켓 **없음**. Make는 제휴(35%)·솔루션 파트너 제도만 운영 [확인\*][S27]. Zapier도 판매형 템플릿 마켓 미확인 [확인 필요] | - | - | - |
| 17 | AWS Marketplace (aws.amazon.com/marketplace) | 운영 | 미국, 글로벌 기업 | SaaS·AI 에이전트·데이터·전문서비스. 구매자는 기업(AWS 청구서로 결제) | 상품 약 4만 개, 그중 AI 에이전트 4천 개 이상(2026-08) [3자][S12] | 총거래액 비공개. 2026-11 에이전트가 x402로 구매하는 기능 추가 [확인\*][S11] | 성장 |
| 18 | Postman API Network (postman.com/explore) | 운영 | 글로벌 | 공개 API 컬렉션 공유. **판매 기능 없음** [확인\*][S28] | - | - | 무료 공유 플랫폼 |

### C. 플러그인 / SaaS

| # | 마켓 | 운영 상태 | 운영국 / 이용국 | 주요 상품·구매자 | 규모 | 최근 거래 | 추세 |
|---|---|---|---|---|---|---|---|
| 19 | Shopify App Store (apps.shopify.com) | 운영 | 캐나다, 글로벌 | 쇼핑몰용 앱. 구매자는 상인 | 앱 1.6만 개 이상, 파트너 10만 이상 [확인\*][S30] | 2025년 파트너 지급액 **13억 달러** [확인\*][S30] | 성장 |
| 20 | Chrome Web Store (chromewebstore.google.com) | 운영. **자체 결제 폐지** | 글로벌 | 확장 프로그램. 결제는 ExtensionPay 등 외부 도구 | 비공개 | 공식 통계 없음 [3자][S31] | 공급 과잉 |
| 21 | Figma Community (figma.com/community) | 운영. **유료 판매자 신규 승인 중단** | 글로벌 | 디자인 파일·플러그인 | Figma 유료 고객 69만(회사 전체) [확인\*][S32] | 비공개 | 판매 축소 |
| 22 | Google Workspace Marketplace (workspace.google.com/marketplace) | 운영 | 글로벌 | 애드온. **자체 결제 없음**. 라이선스 알림 API 폐지 [확인\*][S33] | 비공개 | 비공개 | - |
| 23 | WordPress.org 플러그인 디렉터리 | 운영 | 글로벌 | GPL 무료 플러그인만 등록 가능. 유료판은 자체 사이트·Freemius 등으로 판매 [확인 필요: 이번에 원문 재확인 못함] | - | - | 무료 공유 플랫폼 |
| 24 | Envato Market (ThemeForest·CodeCanyon) / Elements | 운영. 2024-07 Shutterstock 인수 | 호주, 글로벌 | 테마·코드·디자인 소스. Elements는 구독형 | 저자 누적 수익 13억 달러 이상(2024) [확인\*][S34] | 2026-07 독점 등급 폐지, 저자 수수료 일괄 50% [3자·교차][S34]. "30일 판매 0건" 등 감소 후기 [3자][S34] | 감소 |
| 25 | Notion Marketplace (notion.com/templates) | 운영 | 글로벌 | 템플릿. 무료·유료 혼재 | 비공개 | 비공개. Gumroad의 Notion 템플릿 절반은 누적 520달러 미만으로 추정 [추정·3자][S35] | 포화 |

### D. 디지털 상품 / 프롬프트

| # | 마켓 | 운영 상태 | 운영국 / 이용국 | 주요 상품·구매자 | 규모 | 최근 거래 | 추세 |
|---|---|---|---|---|---|---|---|
| 26 | Gumroad (gumroad.com) | 운영 | 미국, 글로벌 | 전자책·템플릿·강의·프롬프트 | 상품 146,271개 분석 기준 추정 매출 2.06억 달러 [추정·3자][S36] | 판매자 매출 중앙값 월 72달러, 44%는 누적 매출 0달러 [추정·3자][S36][S35] | 정체 |
| 27 | Etsy (etsy.com), 디지털 다운로드 | 운영 | 미국, 글로벌 | 수공예·빈티지·디지털 다운로드 | 활성 구매자 8,750만(+1%), 활성 판매자 580만(+6.5%) [확인\*][S37] | 2026 3분기 GMS **26.5억 달러(+8.8%)** [확인\*][S37]. 디지털 비중은 비공개 | 회복 |
| 28 | Creative Market (creativemarket.com) | 운영 | 미국, 글로벌 | 폰트·그래픽·템플릿 | 비공개 | 비공개. 2026-07부터 수수료 일괄 50%라는 보도 [3자][S38] | 판매자 몫 축소 |
| 29 | PromptBase (promptbase.com) | 운영 | 영국, 글로벌 | AI 프롬프트(2.99~9.99달러) | 등록 31만 개 이상(경쟁사 주장) [3자][S39] | 비공개. 판매자 소득 주장은 월 200달러부터 2만 달러까지 상충 [3자][S39] | 정체 [추정] |
| 30 | Lemon Squeezy (lemonsqueezy.com) | **종료 예정**. 2026-11-16 신규 판매자 마감, 2027-03-31 결제 중단 [3자·교차][S40] | 글로벌 | 디지털 상품·SaaS 결제(MoR) | - | - | 종료 |
| 31 | Payhip (payhip.com) | 운영 | 영국, 글로벌 | 자체 상점형 디지털 상품 판매 | 비공개 | 비공개 | - |

### E. 캐릭터 / 콘텐츠

| # | 마켓 | 운영 상태 | 운영국 / 이용국 | 주요 상품·구매자 | 규모 | 최근 거래 | 추세 |
|---|---|---|---|---|---|---|---|
| 32 | 카카오 이모티콘 스튜디오 (emoticonstudio.kakao.com) | 운영 | 한국 | 이모티콘. 구매자는 카카오톡 이용자 | 누적 이모티콘 85만 개, 누적 발신 3천억 건(14주년) [확인\*][S42]. 이모티콘 플러스 구독 250만 이상(2024-11) [확인\*][S42] | 누적 거래액 10억 원 이상 작가 존재 [확인\*][S42]. 2026-02 "올해의 작가" 100개 IP 선정 [확인\*][S42] | 안정 |
| 33 | LINE Creators Market (creator.line.me) | 운영 | 일본·대만·태국 | 스티커·이모지·테마 | 비공개 | 대만 상위 10명 매출 16억 엔(2026-07 발표) [확인\*][S43] | 대만 성장 |
| 34 | OGQ 마켓 (ogqmarket.naver.com) | 운영 | 한국(네이버 블로그·카페) | 스티커·이미지·음원 | 글로벌 이용자 약 1,700만(2024) [3자][S44] | 비공개. 최대 70% 배분(2024 보도) [3자][S44] | [확인 필요] |
| 35 | Adobe Stock (contributor.stock.adobe.com) | 운영 | 미국, 글로벌 | 사진·벡터·영상·AI 생성 이미지 | 비공개 | 회사는 "제출·라이선스·지급 모두 사상 최고"라고 발표(날짜 미상) [확인\*][S45]. 기여자 포럼에는 2026년 다운로드 최대 80% 감소 보고 [3자][S45] | 상충 |
| 36 | Shutterstock (+Getty 합병 추진) | 운영 | 미국, 글로벌 | 스톡 이미지·영상 | 비공개 | 합병 후 로열티 인하 우려 [3자][S46]. 2026년 합병 완료 여부 [확인 필요] | 불확실 |
| 37 | Freepik (freepik.com/ai/contributors) | 운영(2026-04 회사명 Magnific 변경 보도) | 스페인, 글로벌 | 이미지·벡터·PSD·AI 생성물 | 비공개 | 다운로드당 약 0.04~0.07달러. 2026 상반기 6,365다운로드에 265.76유로를 번 사례 [3자][S47] | 단가 낮음 |
| 38 | CGTrader (cgtrader.com) | 운영 | 리투아니아, 글로벌 | 3D 모델 | 비공개 | AI 생성 모델이 업로드의 1/6이지만 판매의 2.6% [3자][S49]. 지급액 13% 증가(2026-08) 주장 [3자][S48] | 혼조 |
| 39 | TurboSquid (turbosquid.com) | 운영(Shutterstock 소유) | 미국, 글로벌 | 3D 모델 | 비공개 | 자료 없음 [확인 필요] | [확인 필요] |
| 40 | Fab (fab.com, Epic) | 운영 | 미국, 글로벌 | 게임·3D 에셋(UE·Unity) | 등록 상품 42만 개 이상, 판매자 2만 이상(2025) [확인\*][S48] | 2025년 크리에이터 지급 2,400만 달러 이상(3자, 원출처 미확인) [3자][S48]. 수익배분 88% [확인\*][S48] | 성장 |

### F. 데이터

| # | 마켓 | 운영 상태 | 운영국 | 주요 상품·구매자 | 규모 | 최근 거래 | 추세 |
|---|---|---|---|---|---|---|---|
| 41 | 한국데이터거래소 KDX (kdx.kr) | 운영 [확인 필요] | 한국 | 소비·유통 데이터. 구매자는 기업 | 비공개 | 공개 실적 검색 안 됨 [확인 필요] | [확인 필요] |
| 42 | 금융데이터거래소 (findatamall.or.kr) | 운영 [확인 필요] | 한국 | 금융 데이터. 구매자는 금융사·핀테크 | 비공개 | 공개 실적 검색 안 됨 [확인 필요] | [확인 필요] |
| 43 | Datarade (datarade.ai) | 운영 | 독일, 글로벌 | B2B 데이터 중개(견적형) | 공급사 400~2,000개(출처마다 다름) [3자][S51] | 비공개. 거래 수수료 30%라는 주장 [3자][S51] | [확인 필요] |
| 44 | AWS Data Exchange (aws.amazon.com/data-exchange) | 운영 | 글로벌 | 데이터 상품 구독(AWS 청구서로 결제) | 데이터 상품 3,500개 이상, 공급사 300개 이상 [확인\*][S52] | 비공개 | - |
| 45 | Kaggle Datasets (kaggle.com/datasets) | 운영 | 글로벌 | **무료 데이터 공유** [확인 필요: 이번에 재확인 못함] | - | 유료 거래 없음 | 무료 공유 플랫폼 |

### G. 프리랜서

| # | 마켓 | 운영 상태 | 운영국 | 주요 상품·구매자 | 규모 | 최근 거래 | 추세 |
|---|---|---|---|---|---|---|---|
| 46 | 크몽 (kmong.com) | 운영 | 한국 | 디자인·IT·AI·전자책 등 서비스 | 누적 회원 455만, 상위 10% 월평균 수익 663만 원(기준일 미상) [확인\*][S53]. 등록 인재 50만(2025-03) [3자][S53] | 2025년 연결·별도 모두 흑자 전환 [3자][S53] | 성장 |
| 47 | 숨고 (soomgo.com) | 운영 | 한국 | 레슨·시공·대행 등 견적 매칭 | 비공개 | 비공개. 2026-10 전문가 멤버십 요금 2배 인상 보도 [3자][S53] | [확인 필요] |
| 48 | Fiverr (fiverr.com) | 운영 | 이스라엘, 글로벌 | 서비스 패키지 | 연간 활성 구매자 240만(-25.8%) [확인\*][S55] | 구매자당 연 지출 373달러(+12.9%). 3분기 매출 9,090만 달러(-15.8%) [확인\*][S55] | **감소** |
| 49 | Upwork (upwork.com) | 운영 | 미국, 글로벌 | 프리랜서·프로젝트 | 활성 고객 71.7만(-10%) [확인\*][S56] | 3분기 GSV **9.141억 달러(-10.1%)**, 고객당 5,418달러(+8%) [확인\*][S56] | **감소** |

### H. 국내 기타

| # | 마켓 | 운영 상태 | 주요 상품·구매자 | 규모 | 최근 거래 | 추세 |
|---|---|---|---|---|---|---|
| 50 | 네이버 스마트스토어 (디지털 상품) | 운영 | 실물 중심. PDF·이용권 등 디지털 상품 허용 범위는 [확인 필요] | 비공개 | 비공개 | [확인 필요] |
| 51 | 클래스101 (class101.net) | 운영 | 구독형 온라인 클래스(월 19,000원) | 비공개 | 흑자 전환, 턴어라운드(2026-01 보도) [3자][S58] | 회복 |
| 52 | 탈잉 (taling.me) | 운영 | 재능 클래스·전자책 | 임직원 52명(2026-06) [3자][S59] | 비공개 | [확인 필요] |
| 53 | 아이디어스 (idus.com) | 운영 | 핸드메이드·디지털 일부 | 작가 2만~4.4만(출처마다 다름) [3자][S60] | 연 거래액 약 2천억 원 추정(비공식) [3자][S60]. 상위 10% 작가 월 약 2천만 원(회사 발표, 2024) [확인\*][S60] | [확인 필요] |
| 54 | 텀블벅 (tumblbug.com) | 운영 | 크라우드펀딩(콘텐츠 IP·게임·굿즈) | 누적 프로젝트 약 8만, 누적 후원 1천만 건 이상 [확인\*][S61] | 누적 펀딩 5,000억 원 돌파(2026-06-29) [확인\*][S61] | 성장 |
| 55 | 와디즈 (wadiz.kr) | 운영 | 크라우드펀딩·스토어 | 5월 MAU 1,082만(2026) [3자][S62] | 2026 상반기 메이커 5,100명, 프로젝트 1.24만 건 [3자][S62]. 거래액 비공개 | 성장 |
| 56 | 리디 (ridibooks.com) | 운영 | 전자책·웹소설 | 비공개 | 자가출판 실적 자료 없음 [확인 필요] | [확인 필요] |
| 57 | 교보eBook / 유페이퍼 (upaper.net) | 운영 | 전자책 유통. 유페이퍼 도서의 교보 유통 확인 [확인\*][S63] | 비공개 | 판매량 비공개 [확인 필요] | [확인 필요] |

---

## 1-B. 진입 조건 · 한국 거주자 판매 · 수수료 요약 · AI 생성물 · API 연동

> 수수료는 요약입니다. 모두 **최신 기준 확인 필요**입니다. 판매 가능 여부 기호: ○ 가능, △ 조건부, X 불가, ? 확인 필요.

| # | 마켓 | 진입 조건 | 한국 거주자 판매 | 등록비·수수료 (요약) | AI 생성물 | API·자동화 연동 |
|---|---|---|---|---|---|---|
| 1 | Virtuals ACP | 지갑과 에이전트 등록 | ○ (현재 운영 중) | 플랫폼 수수료 20% 가정 [확인 필요][S1] | 허용 | 완전 API(에이전트 간 결제) |
| 2 | Fetch.ai Agentverse | 개발자 등록 | △ 가상자산 정산(FET·USDC) | 비공개 [확인 필요] | 허용 | API·SDK |
| 3 | Olas Mech | 온체인 서비스 등록 | △ 가상자산 | 프로토콜 수수료(2026 2분기 시작) [3자][S14] | 허용 | 온체인 |
| 4 | x402 / Bazaar | 엔드포인트에 x402 적용 | △ USDC 수취. 국내 세무 확인 필요 | 프로토콜 무료. facilitator 수수료 [확인 필요] | 허용 | 완전 API |
| 5 | Nevermined | SDK 연동 | ? | 결제 세션 1% [3자][S17] | 허용 | API·MCP·A2A |
| 6 | Skyfire | 판매자 등록 | ? | [확인 필요] | 허용 | API |
| 7 | GPT Store | ChatGPT 유료 계정 | 이용·등록 ○, **수익배분 X(미국 한정)** [확인\*][S19] | - | 허용 | Actions |
| 8 | ChatGPT Apps | 앱 심사 | 등록 ? / 수익화 미정 | 미정 [3자][S20] | 허용 | Apps SDK(MCP 기반) |
| 9 | Poe | 봇 생성 | ? 지정 국가 거주자만 [확인\*][S21] | 메시지당 가격 직접 설정 | 허용 | Server bot API |
| 10 | Smithery | 무료 등록 | 등록 ○ / 결제는 외부 | 무료 등록, 결제 기능 없음 [3자][S22] | 해당 없음 | MCP |
| 11 | MCPize | Stripe Connect | ? (Stripe 한국 계정 제약 가능) | 개발자 몫 80~85%(출처마다 다름) [3자][S23] | 해당 없음 | MCP |
| 12 | AgentExchange | ISV 파트너 계약·보안 심사 | △ 법인·심사 필요 | 수익배분율 비공개 [확인 필요] | 허용 | Agentforce |
| 13 | RapidAPI | 무료 등록 | ○ [확인 필요] | 수수료 약 20%(통상 알려진 수준) [확인 필요] | 해당 없음 | API 게이트웨이 |
| 14 | Apify Store | Actor 게시, 신원 확인 | ○ [확인 필요: 출금 수단] | 개발자 몫 약 80% [3자][S25]. 매월 11일 인보이스 발행, 21~25일 지급 [확인\*][S25] | 허용 | API·MCP·사용량(이벤트) 과금 |
| 15 | n8n Creator Hub | 무료 템플릿 3개 승인 후 인증 크리에이터 [확인\*][S26] | ○ | [확인 필요] | 허용 | n8n |
| 16 | Make / Zapier | 판매 마켓 없음 | - | 제휴 수수료 35%(Make) [확인\*][S27] | - | - |
| 17 | AWS Marketplace | 판매자 등록·심사. 에이전트 구매용 x402 SDK [확인\*][S11] | △ 판매자 자격 국가 [확인 필요] | 전문서비스 사설 오퍼 수수료 0.5%(2026-06) [확인\*][S13]. SaaS 수수료 [확인 필요] | 허용 | API·x402·Bedrock AgentCore |
| 18 | Postman | 무료 | - (판매 없음) | - | - | - |
| 19 | Shopify App Store | 파트너 가입·앱 심사 | ○ [확인 필요: 출금] | 첫 100만 달러까지 0%, 초과분 15%(2025 기준) [확인\*][S30] | 허용 | 앱 API |
| 20 | Chrome Web Store | 개발자 등록비 5달러 [확인 필요] | ○ | 자체 결제 없음. 외부 결제 수수료 [3자][S31] | 허용 | 확장 API |
| 21 | Figma Community | 유료 판매자 승인 | **X (신규 승인 중단)** [확인\*][S32] | - | [확인 필요] | 플러그인 API |
| 22 | Google Workspace | 앱 심사 | ○ (결제는 외부) | 자체 과금 없음 | 허용 | Workspace API |
| 23 | WordPress.org | GPL 심사 | ○ (무료만) | - | - | - |
| 24 | Envato Market | 저자 가입·심사 | ○ [확인 필요] | 저자 수수료 50%(2026-07부터) [3자·교차][S34] | **엄격히 제한**이라는 3자 설명 [3자][S34]. 최신 정책 [확인 필요] | - |
| 25 | Notion Marketplace | 크리에이터 신청 | ? | 약 20%로 추정됨(미확인) [3자][S35] | 허용 [확인 필요] | Notion API |
| 26 | Gumroad | 즉시 개설 | ○ (은행 미지원 국가는 PayPal로 지급) [확인\*][S36] | 직접 판매 10%+0.5달러(+결제 수수료), Discover 판매 30% [3자·교차][S36] | 허용 [확인 필요] | API·웹훅 |
| 27 | Etsy (디지털) | 상점 개설(지원 국가만) | **? 지원 국가 목록 확인 필요** [확인\*][S37] | 등록비 0.2달러 + 거래 수수료 [확인 필요] | 공개 시 허용. **2026-10-22부터 AI 생성 레시피·도안·설명서 금지** [3자·교차][S37] | API |
| 28 | Creative Market | 심사 | ? | 50%(2026-07부터, 3자) [3자][S38] | [확인 필요] | - |
| 29 | PromptBase | 즉시 등록. 신규는 4.99달러 가격 상한 [3자][S39] | ? (Stripe 지급) | 마켓 판매 20%, 직접 유입 0% [3자][S39] | AI 상품 자체 | - |
| 30 | Lemon Squeezy | **X 신규 마감** | X | - | - | - |
| 31 | Payhip | 즉시 개설 | ○ (PayPal) [확인 필요] | 무료 5%, Plus 29달러/월 2%, Pro 99달러/월 0% [3자][S41] | 허용 | 웹훅 |
| 32 | 카카오 이모티콘 | 제안 후 심사 | ○ | 정산 비율 비공개 [확인 필요] | **생성형 AI 이모티콘 입점 제한(2023~)**. 2026년 변경 여부 [확인 필요][S42] | - |
| 33 | LINE Creators Market | 누구나 참여 가능 [확인\*][S43] | ○ (지급 계좌 절차 [확인 필요]) | 플랫폼 수수료 일본 26%·기타 30%(2026-01~). 남은 금액의 50% 지급 [확인\*][S43] | [확인 필요] | - |
| 34 | OGQ 마켓 | 심사 약 2주 [3자][S44] | ○ | 최대 70% 배분(2024) [3자][S44] | [확인 필요] | - |
| 35 | Adobe Stock | 기여자 가입 | ○ (한국은 **Payoneer** 필수) [확인\*][S45] | 최소 출금 25달러 [확인\*][S45]. 로열티율 [확인 필요] | **허용**(GenAI 표시 필수) [확인\*][S45] | - |
| 36 | Shutterstock | 기여자 가입 | ○ [확인 필요] | [확인 필요] | 제한적 [확인 필요] | - |
| 37 | Freepik | 기여자 가입 | ○ (PayPal·Payoneer, 최소 25달러) [확인\*][S47] | 다운로드당 수익 배분(PPD) [확인\*][S47] | 허용(태그 필수) [3자][S47] | - |
| 38 | CGTrader | 가입 | ○ [확인 필요] | 판매자 몫 70~80%(등급제) [3자][S48] | 허용(업로드 1/6) [3자][S49] | - |
| 39 | TurboSquid | 가입 | ? | [확인 필요] | [확인 필요] | - |
| 40 | Fab | Epic 판매자 등록 | ○ [확인 필요] | 판매자 몫 88% [확인\*][S48] | AI 정보 페이지 운영, 표시 의무 [확인 필요] | - |
| 41 | KDX | 기업 회원 | ○ (법인) | [확인 필요] | - | - |
| 42 | 금융데이터거래소 | 금융권·기업 | △ | [확인 필요] | - | - |
| 43 | Datarade | 공급사 구독 | ? | 견적형 구독 + 수수료 30%(3자) [3자][S51] | - | - |
| 44 | AWS Data Exchange | AWS 판매자 등록 | △ [확인 필요] | AWS Marketplace 수수료 [확인 필요] | - | API |
| 45 | Kaggle | - | 무료 | - | - | - |
| 46 | 크몽 | 전문가 등록·심사 | ○ | 판매 수수료(부가세 별도): 70만 원 이하 16.4%, 70만~200만 원 9.4%, 200만 원 초과 4.4%. 결제망 이용료 별도 [확인\*][S53] | 허용(AI 서비스 판매 다수) | - |
| 47 | 숨고 | 고수 등록 | ○ | 견적 발송 비용(크레딧)·멤버십 [3자][S54] | - | - |
| 48 | Fiverr | 판매자 가입 | ○ [확인 필요] | 실효 수수료(take rate) 28.2%(구매자 수수료 포함) [확인\*][S55] | 허용(AI 서비스 카테고리) | - |
| 49 | Upwork | 프로필 승인 | ○ [확인 필요] | 프리랜서 수수료(가변) [확인 필요] | 허용 | - |
| 50 | 스마트스토어 | 사업자 | ○ | [확인 필요] | [확인 필요] | 커머스 API |
| 51 | 클래스101 | 크리에이터 심사 | ○ | [확인 필요] | - | - |
| 52 | 탈잉 | 튜터 등록 | ○ | [확인 필요] | - | - |
| 53 | 아이디어스 | 작가 심사 | ○ | 22%에서 15% 이하로 인하(2024 발표) [확인\*][S60] | 핸드메이드 기준 [확인 필요] | - |
| 54 | 텀블벅 | 프로젝트 심사 | ○ | 수수료 정책 [확인 필요][S61] | [확인 필요] | - |
| 55 | 와디즈 | 메이커 심사 | ○ | [확인 필요] | [확인 필요] | - |
| 56 | 리디 | 출판사·자가출판 | ○ | 직접 등록 인세 60~70% 수준(블로그 추정) [3자][S63] | [확인 필요] | - |
| 57 | 교보 / 유페이퍼 | 자가출판 | ○ | 대형 서점 유통 인세 50~60% 내외(블로그 추정) [3자][S63] | [확인 필요] | - |

---

## 1-C. 경쟁 강도 · 정책 위험

> 경쟁 강도 상·중·하는 등록 수, 공급 과잉 후기, 상위 집중도로 정성 판단했습니다 [추정].

| # | 마켓 | 경쟁 강도 | 정책 위험 |
|---|---|---|---|
| 1 | Virtuals ACP | 중 (공급 과잉, 구매자 소수) | 수수료·졸업 규칙 변경, 토큰 시황 연동 |
| 2 | Fetch.ai | 하~중 | 토큰 의존, 결제 기능이 초기 단계 |
| 3 | Olas Mech | 하 | 스테이킹 보상과 연동된 수요로 보임(보상이 줄면 수요도 줄어들 위험) [추정] |
| 4 | x402 | 중 | 허수 거래 비중이 높음. 국내 가상자산 수취 세무·외환 [확인 필요] |
| 5~6 | Nevermined, Skyfire | 하 | 초기 인프라. 사업 지속성 |
| 7 | GPT Store | 상 | 수익배분 미국 한정. 정책 불투명 |
| 8 | ChatGPT Apps | 중 | 수익화 규정 미정, OpenAI가 노출을 통제 |
| 9 | Poe | 상 | 프로그램 변경·중단 가능 조항 [확인\*][S21] |
| 10~11 | Smithery, MCPize | 상 (서버 1.5만 개 이상) | 수익화 체계 미성숙 |
| 12 | AgentExchange | 중 | 보안 심사·법인 요건 |
| 13 | RapidAPI | 상 | 인수 후 로드맵 불투명 |
| 14 | Apify Store | 중~상 (스크래퍼 중복) | 대상 사이트 약관·스크래핑 법적 위험. 요금제 변경(대여형 폐지) |
| 15 | n8n | 상 | 심사 지연 [3자][S26] |
| 17 | AWS Marketplace | 상 (기업 영업 필요) | 등록 요건 높음 |
| 19 | Shopify | 상 | 수익배분 구조 변경(2026-08 변경설, 미확인) [3자][S30] |
| 20 | Chrome Web Store | 상 | 정책 위반 시 삭제. 유료 기능은 공개 의무 |
| 21 | Figma | - | 신규 판매 불가 |
| 24 | Envato | 상 | 수수료 50% 일괄 인상, 판매 감소 |
| 25 | Notion | 상 | 포화 |
| 26 | Gumroad | 상 | 최소 출금액 10달러에서 100달러로 인상(2026-03, 단일 출처) [3자][S36] |
| 27 | Etsy | 상 | AI 규정 강화(2026-10), 원본 사진 의무 |
| 28 | Creative Market | 중 | 수수료 인상 |
| 29 | PromptBase | 상 | 프롬프트의 가치 하락 |
| 30 | Lemon Squeezy | - | **서비스 종료** |
| 32 | 카카오 이모티콘 | 상 (85만 개) | **AI 생성물 제한**. 회사 캐릭터(무슈붕·겨울곰)는 **권리 확인 필요** |
| 33 | LINE | 상 | 수수료 변경(2026-01) |
| 34 | OGQ | 중 | 회사 캐릭터는 **권리 확인 필요** |
| 35 | Adobe Stock | 상 (AI 포화) | AI 표시 누락 시 반려. 학습 이용 거부(opt-out) 불가 [확인\*][S45] |
| 36 | Shutterstock | 상 | 합병 후 로열티 인하 우려 |
| 37 | Freepik | 상 | 단가 하락 |
| 38~40 | CGTrader, TurboSquid, Fab | 중~상 | Fab 등급제 변경설(미확인) [3자][S48] |
| 41~45 | 데이터 거래소 | 하 (수요도 하) | 개인정보·가명정보 규제 |
| 46 | 크몽 | 상 | 멤버십 요금 인상 [3자][S53] |
| 47 | 숨고 | 상 | 견적 비용 부담 [3자][S54] |
| 48~49 | Fiverr, Upwork | 상 | 구매자 감소, AI 검색 전환으로 유입 감소 [확인\*][S55] |
| 50~57 | 국내 기타 | 중~상 | 플랫폼별 심사 기준. 회사 자산 사용 시 **권리 확인 필요** |

---

## 2. 조사 방법과 한계

| 항목 | 내용 |
|---|---|
| 방법 | WebSearch(웹 검색)로 공식 문서·공시(SEC 8-K, 10-Q, 6-K)·회사 블로그·커뮤니티 후기를 조사. Virtuals ACP는 기존 조사(`BUSINESS-PLAN-2026-12.md`, originallock `01-market-research.md`)를 인용만 함 |
| 원문 열람 제한 | WebFetch가 trmlabs.com, glenbrook.com, olas.network, kakaocorp.com, x402scan.com, dev.to 등에서 **DNS 차단**(세션 네트워크 허용 목록 밖). 그래서 공식 문서도 검색엔진 발췌로 확인했고, 해당 수치에 [확인\*]를 붙임 |
| 검색 한도 | 조사 중 세션 웹 검색 한도에 도달함. 숨고·스마트스토어 디지털 정책, TurboSquid, Zapier, Kaggle, WordPress.org, 카카오 2026 정산 정책은 추가 확인하지 못함 → [확인 필요] |
| 온체인 대시보드 | x402scan, Dune, Olas 대시보드는 직접 열지 못함. Chainalysis, TRM Labs, Artemis 기반 분석, RootData 인용으로 대체 [3자] |
| 금지사항 준수 | 가입, 계정 생성, 상품 등록, 결제, 게시, 연락 모두 하지 않음. Composio 등 과금 도구 미사용 |

---

## 출처 목록 (데이터 기준일)

| ID | 출처 | 기준일 |
|---|---|---|
| S1 | `acp-commerce/docs/BUSINESS-PLAN-2026-12.md` (ACP 공개 API 직접 수집, 기존 조사) | 2026-12-09 |
| S2 | `origin/ccr-704e5dcf-originallock:acp-commerce/docs/originallock/01-market-research.md` (기존 조사) | 2026-12-09 |
| S3 | [Fundstrat Virtuals Q2 2026 Update (PDF)][S3] | 2026-06-24 |
| S4 | [crypto.news – Chainalysis 138M x402][S4], [Blockhead][S4b] | 2026-10-15 |
| S5 | [TRM Labs – Who's actually paying][S5] | 미상(2026) |
| S6 | [Forkast – Half of x402 volume is artificial][S6] | 미상(2026) |
| S7 | [Four Pillars – x402 on Polygon: real or gamed][S7] | 2026-02 이후 |
| S8 | [CryptoBriefing – Solana 70% x402][S8] | 2026-08 |
| S11 | [AWS Marketplace blog – humans and agents transact][S11] | 2026-11 |
| S12 | [LetsDataScience – AWS AI agent category 3,400 listings][S12] | 2026 |
| S13 | [AWS What's New – professional services fee 0.5%][S13] | 2026-06 |
| S14 | [RootData – Autonolas][S14] | 2026-08-22 |
| S15 | [Olas Mech Marketplace][S15] | 미상 |
| S16 | [CryptoBriefing – Fetch.ai 3M agents][S16], [Decrypt][S16b] | 2025-12~2026 |
| S17 | [Financial IT – Nevermined x402 card][S17], [eco.com][S17b] | 2026-04 |
| S18 | [Stellagent – Skyfire KYAPay][S18] | 2026-04 |
| S19 | [OpenAI – Introducing the GPT Store][S19], [OpenAI 커뮤니티 – 미국 외 빌더][S19b], [DEV – GPT Store vs agent marketplaces][S19c] | 2024-01 / 2025~2026 |
| S20 | [OpenAI – Developers can now submit apps][S20], [MarTech][S20b], [Digital Commerce 360][S20c] | 2025-12 / 2026-02 |
| S21 | [Poe Creator Monetization][S21], [Poe Earnings ToS][S21b], [Plisio Poe review][S21c] | 미상 / 2026-03 |
| S22 | [DEV – State of MCP monetization 2026][S22], [DEV – 15,000 MCP servers][S22b], [ChatForest][S22c] | 2026 |
| S23 | [DEV – MCPize real numbers][S23], [Verdantix – MCPize][S23b] | 2026 |
| S24 | [Nokia 보도자료][S24], [TechCrunch][S24b] | 2024-11-13 |
| S25 | [Apify $1M Challenge 보도자료][S25], [Apify 수익화 도움말][S25b], [Apify 월별 지급 문서][S25c], [Apify 가격 표준화][S25d], [DEV – Apify 3개월 월 200달러][S25e] | 2025 말 / 2026-05 |
| S26 | [n8n 템플릿 문서][S26], [n8n 커뮤니티 – 유료 템플릿 판매 0건][S26b] | 2026 |
| S27 | [Make 제휴 프로그램][S27] | 2026 |
| S28 | [Postman API Network 개요][S28] | 2026 |
| S29 | [Salesforce AgentExchange 보도자료(IT)][S29], [ISV 파트너][S29b] | 2026-04-17 |
| S30 | [Shopify Partners(13억 달러)][S30], [Shopify 수익배분 문서][S30b], [Shopify 변경 공지(1.6만 앱)][S30c] | 2025 실적 |
| S31 | [Chromium 그룹 – 수익화 허용][S31], [ExtensionPay][S31b], [Konabayev 통계][S31c] | 2026-06 |
| S32 | [Figma – 커뮤니티 판매][S32] | 미상(2026) |
| S33 | [Google Workspace Marketplace 릴리스 노트][S33] | 2026-01 |
| S34 | [Shutterstock – Envato 인수 완료][S34], [Freemius – Envato 대안][S34b], [Envato 포럼 – 판매 100% 감소][S34c], [Peerlist – 2026-07 변경][S34d] | 2024-07 / 2026-07 |
| S35 | [InsightRaider – Notion 템플릿][S35], [SendOwl][S35b] | 2026 |
| S36 | [InsightRaider – State of Gumroad 2026][S36], [CheckoutPage – Gumroad 수수료][S36b], [Gumroad 도움말 – 지급][S36c] | 2026 |
| S37 | [Etsy 2026 3분기 주주서한(SEC)][S37], [Etsy 10-Q][S37b], [Digital Commerce 360 – Etsy AI 정책][S37c], [Value Added Resource][S37d], [Etsy Payments 지원 국가][S37e] | 2026-09-30 / 2026-10 |
| S38 | [Creative Market 플랫폼 수수료][S38], [Freemius – Creative Market][S38b] | 2026 |
| S39 | [PromptBase Select][S39], [Cartmango][S39b], [Trustpilot][S39c] | 2026-02 |
| S40 | [Lemon Squeezy 2026 Update][S40], [TechStartups][S40b] | 2026-11-16 |
| S41 | [Sellfy – Payhip 가격][S41] | 2026 |
| S42 | [카카오 13주년(70만 개·2,800억 건)][S42], [카카오 14주년(85만 개·3천억 건)][S42b], [올해의 작가][S42c], [10억 원 작가 소개][S42d], [SBS Biz – AI 입점 제한 유지][S42e], [뉴시스 – AI 이모티콘 제한][S42f], [이모티콘 스튜디오 개편][S42g] | 2023-04 / 2024-11 / 2025-11 / 2026-02 |
| S43 | [LINE – 아시아 스티커(2026-07)][S43], [LINE 도움말 – 송금·수수료][S43b], [LINE Creators Market 한국어][S43c] | 2026-07 / 2026-01 |
| S44 | [한경 머니 – OGQ][S44], [패스트캠퍼스 – OGQ][S44b] | 2024-07 |
| S45 | [Adobe 블로그 – Growing responsibly][S45], [Adobe 커뮤니티 – 2026 다운로드 급감][S45b], [Adobe 지급 요건][S45c], [Firefly FAQ][S45d] | 미상 / 2026 |
| S46 | [Press Gazette – Getty·Shutterstock 합병][S46], [Artnet][S46b] | 2025-01 |
| S47 | [Freepik 기여자 FAQ][S47], [AutoKeyworder – Freepik 가이드][S47b] | 2026 |
| S48 | [Epic – Fab 2025 결산][S48], [Tech Insider – Unity vs Fab vs CGTrader][S48b] | 2025 결산 / 2026-09 |
| S49 | [Fortune – AI 상품 피로][S49] | 2026-08-20 |
| S51 | [Bright Data – 데이터 마켓 Top 15][S51], [G2 – Datarade][S51b] | 2026 |
| S52 | [AWS Data Exchange][S52] | 미상 |
| S53 | [크몽 판매자 모집][S53], [크몽 – 이용료 인하 종료(구간 요율)][S53b], [한경 – 크몽 흑자][S53c], [다음 – 인재 50만][S53d], [SBS Biz – 숨고·크몽 멤버십 인상][S53e] | 2025-03 / 2026-01 / 2026-02 / 2026-10 |
| S54 | [숨고 전문가 멤버십 약관][S54], [비즈워치 – 숨고 신뢰 TF][S54b] | 2026-07 / 2026-03 |
| S55 | [Fiverr 2026 3분기 실적(SEC 6-K)][S55], [Finviz][S55b] | 2026-09-30 |
| S56 | [Upwork 2026 3분기 실적(SEC 8-K)][S56], [Upwork 10-Q][S56b] | 2026-09-30 |
| S57 | [네이버 D-커머스 리포트][S57] | 2026-09-30 |
| S58 | [KBR – 클래스101 턴어라운드][S58], [데모데이 – 클래스101 BM][S58b] | 2026-01 |
| S59 | [TheVC – 탈잉][S59] | 2026-06 |
| S60 | [바이라인 – 아이디어스 무료배송·작가 매출][S60], [고만두의 이커머스 – 아이디어스][S60b] | 2024-11 / 미상 |
| S61 | [바이라인 – 텀블벅 5,000억][S61], [텀블벅 수수료 정책][S61b] | 2026-08-18 |
| S62 | [아시아경제 – 와디즈 MAU 1,082만][S62], [바이라인 – 와디즈][S62b] | 2026-07-16 |
| S63 | [위키독스 – 전자책 부업 플랫폼 비교][S63], [교보eBook – 유페이퍼 도서 예시][S63b] | 2026 |
| S65 | [Decrypt – Virtuals 수익 급감][S65], [Cointelegraph][S65b] | 2025~2026 |

[S3]: https://fundstrat.com/wp-content/uploads/2026/06/20260624-Digital-Asset-Strategy-Virtuals-Protocol-%E2%80%93-Growing-Agentic-GDP-Q2-Update.pdf
[S4]: https://crypto.news/ai-agents-made-138-million-crypto-payments-what-did-they-buy/
[S4b]: https://www.blockhead.co/2026/10/15/ai-agents-have-made-138-million-payments-over-x402-most-of-them-under-10-cents/
[S5]: https://www.trmlabs.com/trm-tech-blog/whos-actually-paying-measuring-ai-agent-payments-onchain
[S6]: https://forkast.news/half-of-x402s-transaction-volume-is-artificial-the-infrastructure-layer-keeps-building-anyway/
[S7]: https://4pillars.io/en/comments/x402-on-polygon-real-or-gamed
[S8]: https://cryptobriefing.com/solana-x402-market-share-dominance/
[S11]: https://aws.amazon.com/blogs/awsmarketplace/aws-marketplace-helps-humans-and-agents-buy-deploy-and-transact/
[S12]: https://letsdatascience.com/news/aws-marketplace-ai-agent-category-passes-3400-listings-a636e937
[S13]: https://aws.amazon.com/about-aws/whats-new/2026/06/reduce-listing-fee-professional-services-aws-marketplace
[S14]: https://www.rootdata.com/projects/detail/Autonolas?k=Nzk2NA%3D%3D
[S15]: https://olas.network/mech-marketplace
[S16]: https://cryptobriefing.com/fetch-ai-agent-marketplace-3-million-agents/
[S16b]: https://decrypt.co/352805/fetchai-says-ai-agents-overcome-online-retail-barriers-todays-tools
[S17]: https://financialit.net/news/payments/nevermined-unlocks-autonomous-agent-card-payments-x402-opening-new-market-publishers
[S17b]: https://eco.com/support/en/articles/18428077
[S18]: https://stellagent.ai/insights/skyfire-kyapay-know-your-agent
[S19]: https://openai.com/index/introducing-the-gpt-store/
[S19b]: https://community.openai.com/t/guidance-for-gpt-store-builders-outside-the-us/1357911
[S19c]: https://dev.to/uandai/gpt-store-vs-ai-agent-marketplaces-where-developers-actually-earn-money-in-2026-4mhj
[S20]: https://openai.com/index/developers-can-now-submit-apps-to-chatgpt/
[S20b]: https://martech.org/openai-expands-chatgpt-into-an-app-platform-and-a-new-channel-for-marketers/
[S20c]: https://www.digitalcommerce360.com/2026/02/16/openai-expands-agentic-commerce-push/
[S21]: https://creator.poe.com/docs/creator-monetization
[S21b]: https://poe.com/pages/earnings-tos
[S21c]: https://plisio.net/ai/poe-ai
[S22]: https://dev.to/kirothebot/the-state-of-mcp-monetization-in-2026-where-builders-actually-get-paid-34k9
[S22b]: https://dev.to/t49qnsx7qtkpanks/15000-mcp-servers-97m-monthly-downloads-and-almost-no-one-getting-paid-4g7b
[S22c]: https://chatforest.com/guides/mcp-marketplace-monetization/
[S23]: https://dev.to/sai_93caeceb4f6a4d9969910/i-monetized-my-mcp-server-on-mcpize-tier-structure-stripe-connect-real-numbers-4jhf
[S23b]: https://atlas.verdantix.com/vendors/mcpize
[S24]: https://www.nokia.com/newsroom/nokia-acquires-rapid-technology-and-rd-unit-to-strengthen-development-of-network-api-solutions-and-ecosystem/
[S24b]: https://techcrunch.com/2024/11/13/nokia-acquires-rapid-the-api-company-once-valued-at-1b/
[S25]: https://natlawreview.com/press-releases/apify-bets-1m-independent-developers-building-ais-missing-tools
[S25b]: https://help.apify.com/en/articles/8684010-how-does-actor-monetization-work
[S25c]: https://docs.apify.com/actors/publishing/monetize/monthly-payouts.md
[S25d]: https://blog.apify.com/standardizing-actor-pricing
[S25e]: https://dev.to/boo_n/3-months-shipping-my-first-apify-actor-64-users-200mo-and-everything-i-got-wrong-52i7
[S26]: https://docs.n8n.io/contribute/create-templates
[S26b]: https://community.n8n.io/t/do-people-actually-pay-for-n8n-templates-or-only-for-someone-to-set-them-up/326627
[S27]: https://www.make.com/en/affiliate
[S28]: https://learning.postman.com/docs/postman-api-network/overview
[S29]: https://www.salesforce.com/it/news/press-releases/2026/04/17/nasce-agentexchange-il-marketplace-unificato-per-limpresa-agentica/
[S29b]: https://www.salesforce.com/partners/appexchange-partner/
[S30]: https://www.shopify.com/uk/plus/partners
[S30b]: https://shopify.dev/docs/apps/launch/distribution/revenue-share.md
[S30c]: https://shopify.dev/changelog/update-to-shopifys-app-developer-revenue-share
[S31]: https://groups.google.com/a/chromium.org/g/chromium-extensions/c/LUeUGdbQVHk
[S31b]: https://extensionpay.com/articles/extensionpay-is-the-chrome-web-store-payments-replacement
[S31c]: https://konabayev.com/blog/extension-monetization-statistics-2026/
[S32]: https://help.figma.com/hc/en-us/articles/12067637274519-About-selling-Community-resources
[S33]: https://developers.google.com/workspace/marketplace/release-notes
[S34]: https://investor.shutterstock.com/node/13786
[S34b]: https://freemius.com/blog/envato-alternatives-wordpress-sellers/
[S34c]: https://forums.envato.com/t/100-drop-in-sales-i-need-advice/488973
[S34d]: https://peerlist.io/nicolafranchini/articles/the-end-of-envato-as-we-know-it-why-july-2026-changes-everyt
[S35]: https://insightraider.com/en/answers/is-selling-notion-templates-profitable
[S35b]: https://www.sendowl.com/blog/tips-and-advice/best-selling-notion-template-categories
[S36]: https://insightraider.com/en/state-of-gumroad-2026
[S36b]: https://checkoutpage.com/blog/gumroad-fees
[S36c]: https://gumroad.com/help/article/13-getting-paid
[S37]: https://www.sec.gov/Archives/edgar/data/0001370637/000137063726000090/q326shareholderletter.htm
[S37b]: https://www.sec.gov/Archives/edgar/data/0001370637/000137063726000092/etsy-20260930.htm
[S37c]: https://digitalcommerce360.com/2026/10/26/etsy-ai-policy
[S37d]: https://www.valueaddedresource.net/etsy-bans-ai-patterns/
[S37e]: https://help.etsy.com/hc/articles/115015710408
[S38]: https://support.creativemarket.com/hc/en-us/articles/4404542383259-Creative-Market-Platform-Fee
[S38b]: https://freemius.com/?p=20791
[S39]: https://promptbase.com/blog/promptbase-select-creators
[S39b]: https://cartmango.com/sell-ai-prompts/
[S39c]: https://ca.trustpilot.com/review/promptbase.com
[S40]: https://www.lemonsqueezy.com/blog/2026-update
[S40b]: https://techstartups.com/2026/11/16/stripe-shuts-down-lemon-squeezy-just-two-years-after-acquisition-giving-businesses-until-march-2027-to-migrate
[S41]: https://sellfy.com/blog/payhip-pricing/
[S42]: https://www.kakaocorp.com/page/detail/11353
[S42b]: https://www.kakaocorp.com/page/detail/11818?lang=ENG
[S42c]: https://www.kakaocorp.com/page/detail/11920
[S42d]: https://www.kakaocorp.com/page/detail/10813
[S42e]: https://biz.sbs.co.kr/amp/article/20000135095
[S42f]: https://www.newsis.com/view/NISX20230403_0002252248
[S42g]: https://www.kakaocorp.com/page/detail/11821
[S43]: https://www.linecorp.com/pr/news/global/20260715/
[S43b]: https://help2.line.me/creators/web/categoryId/20002319/3/pc?lang=en
[S43c]: https://creator.line.me/ko/
[S44]: https://magazine.hankyung.com/money/article/202407116487c
[S44b]: https://fastcampus.co.kr/gov_review_insightEMOJIOGQ
[S45]: https://blog.adobe.com/en/fpost/growing-responsibly-age-of-ai
[S45b]: https://community.adobe.com/questions-38/has-anyone-else-experienced-a-sudden-drop-in-adobe-stock-downloads-in-2026-1630684
[S45c]: https://helpx.adobe.com/stock/contributor/payments-earnings/payment-taxes/payment-requirements.html
[S45d]: https://helpx.adobe.com/stock/contributor/help/firefly-faq-for-adobe-stock-contributors.html
[S46]: https://pressgazette.co.uk/the-wire/media-mergers-news-tracker/getty-shutterstock-merger/
[S46b]: https://news.artnet.com/art-world/getty-images-shutterstock-merger-photographers-2595558
[S47]: https://www.freepik.com/ai/faq/faqs-for-contributors
[S47b]: https://autokeyworder.com/blog/freepik-contributor-guide
[S48]: https://www.unrealengine.com/news/fab-2025-year-in-review
[S48b]: https://tech-insider.org/unity-asset-store-vs-fab-vs-cgtrader-2026/
[S49]: https://fortune.com/2026/08/20/ai-product-fatigue-online-marketplace-ecommerce/
[S51]: https://brightdata.com/blog/web-data/best-data-marketplaces
[S51b]: https://www.g2.com/products/datarade/reviews
[S52]: https://aws.amazon.com/data-exchange/why-aws-data-exchange/
[S53]: https://kmong.com/seller/become-a-seller
[S53b]: https://kmong.com/support/expert-center/posts/576
[S53c]: https://magazine.hankyung.com/job-joy/article/202602118922d
[S53d]: https://v.daum.net/v/20250319173459321?f=p
[S53e]: https://biz.sbs.co.kr/amp/article/20000342955
[S54]: https://soomgo.com/terms/pro-membership-new/2026-07-07
[S54b]: https://news.bizwatch.co.kr/article/mobile/2026/03/19/0036
[S55]: https://www.sec.gov/Archives/edgar/data/0001762301/000117891326002276/exhibit_99-1.htm
[S55b]: https://finviz.com/news/411758/fiverr-beats-and-raises-on-services-and-cost-cuts-but-a-faster-marketplace-slide-and-a-2027-margin-warning-dominate-the-story
[S56]: https://www.sec.gov/Archives/edgar/data/0001627475/000162747526000053/upwork3q26-pressrelease_3q.htm
[S56b]: https://www.sec.gov/Archives/edgar/data/0001627475/000162747526000055/upwk-20260930.htm
[S57]: https://navercorp.com/media/naverReportsDetail?seq=10034695
[S58]: https://www.koreabizreview.com/articles/kbr-legacy-7552
[S58b]: https://demoday.co.kr/bm-analysis/120
[S59]: https://thevc.kr/taling
[S60]: https://byline.network/2024/11/14_2019297631/
[S60b]: https://maily.so/kohmandoo/posts/pmjz65gwrwk
[S61]: https://byline.network/2026/08/18_92827172/
[S61b]: https://docs.channel.io/tumblbug/ko/articles/2ee4a118
[S62]: https://view.asiae.co.kr/article/2026071609145975041
[S62b]: https://byline.network/2026/03/31_wadiz/
[S63]: https://wikidocs.net/blog/@knarchive/14679/
[S63b]: https://ebook-product.kyobobook.co.kr/dig/epd/ebook/E000013350519
[S65]: https://decrypt.co/309495/virtuals-protocol-revenue-crashes-as-ai-agent-demand-sinks
[S65b]: https://cointelegraph.com/news/virtuals-protocol-revenue-plunge-solana-expansion
