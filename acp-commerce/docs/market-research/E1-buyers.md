# E1. 실제 구매 결정권자 분석 (지시서 6절)

- 작성: 마케팅 전략 E팀
- 조사일: 2026-12-09
- 조사 방법: WebSearch만 사용. WebFetch는 이 세션의 네트워크 허용 목록에 없어 대상 사이트(forkast.news, trmlabs.com, checkout.com, blog.apify.com)가 모두 접속 차단됐다. 따라서 아래 근거는 **검색 결과에 노출된 원문 발췌** 기준이며, 원문 전체를 직접 열람하지는 못했다. 검색 호출 한도(세션 공유 200회)가 소진되어 일부 항목은 [확인 필요]로 남겼다.
- 근거 등급: [확인] 공식 문서·공개 데이터·온체인(검색 발췌로 확인) / [3자] 제3자 보도·리뷰·커뮤니티(교차 시 [3자·교차]) / [추정] 계산식 명시 / [확인 필요]
- ACP(Virtuals) 시장 수치는 새로 조사하지 않고 `acp-commerce/docs/BUSINESS-PLAN-2026-12.md`(2026-12-09, 공개 API 직접 수집)를 인용했다.
- 환율 가정: 1 USD = 1,400원 [추정, 최신 기준 확인 필요]. 수수료·가격·법률·세금은 모두 "최신 기준 확인 필요".

---

## 0. 결론 (먼저 읽기)

| # | 결론 | 근거 등급 |
|---|---|---|
| 1 | 지금 실제로 돈을 쓰는 구매 결정권자는 **사람**이다. 사람이 직접 검색해 결제하는 경우, 개발자가 연동하는 경우, 기업이 외주를 맡기는 경우가 여기에 해당한다. AI 에이전트가 자율적으로 구매하는 시장은 **전 세계 합계가 월 수천~수만 달러** 수준이다. | [3자·교차] |
| 2 | x402의 표면 거래량은 대부분 허수다. TRM Labs는 결제액의 89%를 wash·테스트·내부 이체로 분류했고, "검증 가능한 에이전트 지출"을 **월 5천~1.1만 달러(약 700만~1,540만원)**로 추정했다. | [3자·교차] |
| 3 | ACP(Virtuals)는 자체 발표로 누적 aGDP 4.79억 달러를 내세운다. 그러나 우리가 직접 수집한 최근 30일 데이터는 364건, 구매자 41명이고 그중 1명이 35%를 차지한다. 최근 7일 거래액 증가분은 **2.56 USDC**다. 월 최대 100만 달러를 지급하는 Revenue Network 같은 **보상성 거래**도 섞여 있다. | [확인](내부) / [3자] |
| 4 | "사람이 AI에 지시하고 AI가 고르는" 경로는 이미 실재하고 빠르게 커지고 있다. G2 조사(2026-03)에서 B2B 구매자의 51%가 구글보다 AI 챗봇에서 먼저 조사를 시작했다. 다만 AI가 상품을 고를 때 쓰는 입력은 **기존 마켓·검색 순위·상품 피드**다. | [3자] |
| 5 | AI 노출 수단의 실효성 순위: ① 대형 마켓 입점(Etsy·Shopify는 ChatGPT 쇼핑에 자동 연동) ② 구글 검색 순위(ChatGPT 상품 캐러셀의 83%가 구글 상위 40위와 겹침) ③ MCP·Apify·x402 Bazaar 같은 기계 검색 목록 ④ llms.txt(파일의 97%는 한 번도 읽히지 않음). | [확인]/[3자] |
| 6 | OpenAI는 2026-03에 ChatGPT 내 결제(Instant Checkout)의 우선순위를 낮추고 상품 발견에 집중하기로 했다. ChatGPT 앱 디렉터리는 출시 당시 **디지털 상품 판매를 허용하지 않았다**. 디지털 상품을 파는 우리가 ChatGPT 안에서 바로 결제받는 경로는 현재 없다. | [3자·교차] / [확인 필요] |
| 7 | 우리 전략: 매출은 유형 1·3·4(사람)에서 얻는다. 유형 2(AI 추천)는 마켓 입점과 구글 노출로 함께 확보한다. 유형 5(에이전트 자율구매)는 비용 0원으로 리스팅만 유지하는 **옵션**으로 둔다. | 판단 |

---

## 1. 구매 유형별 한 줄 요약

| 유형 | 한 줄 요약 | 우리 매출 기여 기대 |
|---|---|---|
| ① 사람 직접 검색·결제 | 마켓 내부 검색 순위, 썸네일·제목, 후기 수로 결정된다. 디지털 상품은 가격 민감도가 높다(프롬프트 중앙값 $5.99). | **높음**(Etsy·크몽·카카오) |
| ② 사람이 AI에 지시 → AI가 선택 | AI는 마켓 피드, 구글 순위, 리뷰 사이트를 읽고 고른다. 별도 "AI 최적화"보다 **이미 순위가 있는 곳에 입점**하는 것이 효과적이다. | 중간(①·③의 결과로 따라옴) |
| ③ 개발자가 서비스를 프로그램에 연동 | 문서, 무료 체험, 안정성, 예측 가능한 과금으로 결정된다. 검색 노출보다 **실사용 실적**이 순위를 정한다(Apify). | **높음**(Apify·RapidAPI·MCP) |
| ④ 기업 반복업무 자동화 구매 | 투자 대비 효과, 개인정보·보안, 담당자 응대로 결정된다. 단가 민감도는 낮지만 신뢰 문턱이 높다. 지금은 **서비스형(외주)**으로 사는 경우가 많다. | 중간~높음(크몽·Fiverr 외주) |
| ⑤ AI 에이전트 예산 내 자율구매 | 기계가 읽는 가격·스키마, 지연시간, 성공률, 1센트 단가로 결정된다. 실수요는 **전 세계 월 수만 달러 이하**다. | **매우 낮음**(옵션 유지) |

---

## 2. 구매 유형별 상세 분석

### 유형 ① 사람이 직접 검색·결제

| 항목 | 내용 | 근거 |
|---|---|---|
| 구매 결정요인 | ① 검색어와 제목의 일치 ② 썸네일·미리보기 ③ 후기 수·평점 ④ 가격 ⑤ 판매자 등급·응답률(서비스형) | Etsy: 순위 요인은 관련성, 상품 품질 점수, 고객·시장 경험 점수, 전환율 [확인] https://www.etsy.com/seller-handbook/article/the-ultimate-guide-to-etsy-search/366469415790 (2025-08-26) / 크몽: 정렬 기준은 정확도순·인기순·추천순 [확인] https://kmong.com/support/customer-center/posts/78 (2020, 최신성 확인 필요) |
| 가격 민감도 | **높음.** 디지털 상품은 저가 충동구매 구간이다. 프롬프트 판매가 중앙값은 $5.99(약 8,400원) [3자]. 크몽 LEVEL1 승급 조건은 누적 판매 "1건 이상 또는 5,000원 이상"이라 첫 주문은 소액이어도 된다. | https://cartmango.com/sell-ai-prompts/ [3자] / https://kmong.com/grade [확인] |
| 신뢰 형성 | 첫 후기 확보가 핵심이다. 크몽은 만족도 4.7 이상, 메시지 응답률 90% 이상(첫 문의 24시간 내 응답)을 등급에 반영한다. Etsy는 좋은 후기와 About 섹션이 순위에 도움이 되고, 지식재산권 분쟁은 순위를 떨어뜨린다고 밝힌다. **리뷰 대행·조작은 법적 제재 대상**이다. | https://kmong.com/support/expert-center/posts/766 [확인] / Etsy Seller Handbook [확인] / https://kmong.com/gig/848189 (리뷰 대행 페이지 자체의 경고문) [3자] |
| 노출 경로 | 마켓 내부 검색(1순위), 카테고리, 마켓 추천(Gumroad Discover 등), 구글 검색, ChatGPT 쇼핑(Etsy·Shopify 상품 자동 연동) | https://help.openai.com/en/articles/11128490 [확인] |
| 효과적 홍보 | 제목 앞부분에 핵심 검색어 배치, 미리보기 이미지, 첫 후기 5개 확보(지인 할인이 아니라 실제 구매자 대상), 묶음 상품. Etsy 광고는 자연 검색 순위에 영향을 주지 않으므로 광고 0원 전략과 충돌하지 않는다. | Etsy Seller Handbook [확인] |
| 실제로 돈을 쓰는 마켓 | Etsy(디지털 다운로드), 크몽, 카카오 이모티콘, LINE 스티커, Gumroad(외부 유입 필요), PromptBase | E2 문서 4절 참조 |

### 유형 ② 사람이 AI에 지시하고 AI가 선택

| 항목 | 내용 | 근거 |
|---|---|---|
| 규모·추세 | B2B 소프트웨어 구매자의 51%가 구글보다 AI 챗봇에서 먼저 조사를 시작한다(2025년 29%에서 상승). 71%가 조사 중 AI 챗봇을 사용하고, 69%는 AI 때문에 처음 계획과 다른 업체를 골랐다. | https://company.g2.com/news/g2-research-the-answer-economy (2026-03 조사, n=1,076) [3자: 업체 자체 조사] |
| 소비자 쪽 | 2025년 연말 시즌 소매 사이트의 생성형 AI 유입은 전년 대비 693% 증가했고, 전환율은 다른 유입보다 31% 높았다. 다만 AI 유입은 전체 트래픽에서 아직 작은 비중이다. | https://news.adobe.com/news/2026/01/adobe-holiday-shopping-season (2026-01) [3자] |
| AI의 선택 요인 | ChatGPT는 1·3자 구조화 메타데이터(가격, 설명)와 제3자 콘텐츠를 본다고 밝힌다. 상품 결과는 광고가 아니며 제휴의 영향을 받지 않는다고 한다. 2025-07-10 이후 피드 연동 상품의 추천 비중이 8%에서 62%로 커졌다는 분석이 있다. ChatGPT 상품 캐러셀의 약 83%는 구글 쇼핑 상위 40위에도 있었다(Peec AI, 2026-03). | https://help.openai.com/en/articles/11128490 [확인] / https://www.searchenginejournal.com/chatgpt-shopping-results-lean-hard-on-product-feeds/589000/ [3자] / https://www.semrush.com/blog/optimize-for-chatgpt-shopping/ [3자] |
| 가격 민감도 | 중간. AI는 비교표를 만들어 주므로 같은 기능이면 가격이 드러난다. 다만 사용자는 AI가 제시한 2~3개 후보 안에서 고른다. **후보 목록에 드는 것**이 가격보다 먼저다. | 판단 [추정] |
| 신뢰 형성 | AI가 인용하는 곳에 근거가 있어야 한다. 마켓 후기, 리뷰 사이트, GitHub README, 문서의 명확한 기능·가격 표기가 필요하다. 이름이 마켓마다 다르면 AI가 같은 상품으로 묶지 못하므로 **상품명을 통일**한다. | G2: 벤더 후보 결정 영향 1위가 AI 챗봇(17%), 2위가 리뷰 사이트(15%) https://company.g2.com/news/buyer-behavior-in-2025 [3자] |
| 노출 경로 | ChatGPT 쇼핑(미국 한정, Etsy·Shopify 자동 연동, 직접 피드 신청은 대기 명단), Google AI Mode·Gemini(UCP 결제는 일부 미국 소매사만), Perplexity(PayPal Instant Buy, 미국), Claude(웹 검색, 커넥터 디렉터리) | 2.6절 표 참조 |
| 효과적 홍보 | ① Etsy처럼 AI에 연동된 마켓에 입점 ② 구글 순위 확보(제품 페이지, schema.org Product 구조화 데이터) ③ 비교·사용 사례 문서(“X를 Y로 변환하는 법”) ④ 상품명·설명을 모든 마켓에서 동일하게 유지 | 위 근거 종합 |
| 실제로 돈을 쓰는 마켓 | 결제는 결국 Etsy, Shopify, 크몽, Apify 같은 **원래 마켓**에서 일어난다. AI는 추천 경로일 뿐이다. | OpenAI는 결제를 판매자 자체 결제로 넘김 https://techcrunch.com/2026/03/24/openais-plans-to-make-chatgpt-more-like-amazon-arent-going-so-well [3자·교차] |

### 유형 ③ 개발자가 서비스를 프로그램에 연동

| 항목 | 내용 | 근거 |
|---|---|---|
| 구매 결정요인 | ① 문서와 예제 ② 무료로 먼저 써 볼 수 있는지 ③ 안정성·유지보수 상태 ④ 과금 예측 가능성(건당·이벤트당) ⑤ OpenAPI·MCP 등 기계가 읽는 명세 | Postman 2025: 개발자 89%가 AI를 쓰지만 AI 에이전트용으로 API를 설계하는 비율은 24% https://www.postman.com/state-of-api/2025/ [3자: 업체 조사, n=5,700+] |
| 가격 민감도 | 중간. 단가보다 **총 사용량 비용**을 본다. Apify는 이벤트당 과금(PPE)이 기본이고, 임대(rental) 방식은 2026-04-01부터 신규 등록이 막혔으며 2026-10-01에 완전히 종료됐다. | https://docs.apify.com/actors/publishing/monetize [확인] / 임대 종료는 검색 발췌 기준 [확인 필요: 원문 직접 열람 못함] |
| 신뢰 형성 | 실사용 실적이 곧 신뢰다. Apify 품질 점수(0~100)와 검색 순위는 강하게 연동된다. 유지보수 중인 Actor는 순위가 낮아진다. 공급이 수요를 넘는 카테고리에서는 **사용 실적이 없는 Actor가 이름으로 검색해도 상위에 안 나올 수 있다**. | https://docs.apify.com/platform/actors/publishing/quality-score [확인] / https://blog.apify.com/apify-store-search-update/ [확인] |
| 노출 경로 | Apify Store 검색과 Apify MCP 서버(AI 에이전트가 Actor를 검색·호출), RapidAPI, MCP 레지스트리·디렉터리, GitHub, 개발자 블로그 | Apify Store API는 2026-11-15 새 검색 백엔드로 이전했고, Apify MCP 서버 호출도 영향을 받는다 https://apify.com/change-log/apify-store-api [확인] |
| 효과적 홍보 | 무료 체험 범위가 있는 이벤트 과금, 3줄 퀵스타트, 입력·출력 예시, 경쟁이 적은 틈새(예: 한국 데이터 소스) 선택, Actor 직접 링크 공유(검색 노출과 무관하게 사용 실적을 만든다고 Apify가 직접 권고) | https://blog.apify.com/apify-store-search-update/ [확인] / 한국 스크레이퍼 13종 출시 후 3일 2,000회 실행 사례 https://dev.to/sessionzero_ai/2000-runs-in-3-days-real-revenue-data-from-launching-13-korean-scrapers-on-apify-211h [3자: 단일 경험담] |
| 실제로 돈을 쓰는 마켓 | Apify(전년 한 달 개발자 지급 50만 달러 이상, 누적 400만 달러 이상, 개발자 몫 약 80%), RapidAPI(수수료 20~25%로 출처마다 다름) | https://apify.com/partners/actor-developers, https://natlawreview.com/press-releases/apify-bets-1m-independent-developers-building-ais-missing-tools (2025-11) [확인: 회사 발표] / https://geekflare.com/guides/sell-apis/ [3자] |
| 개인 개발자 실적 예시 | Vinted 스크레이퍼 1종이 Apify 수수료 20%를 뗀 뒤 월 약 200달러(2026-02 출시) / 첫 Actor 3개월에 사용자 64명, 월 200달러 | https://dev.to/boo_n/3-months-shipping-my-first-apify-actor-64-users-200mo-and-everything-i-got-wrong-52i7 [3자] |

### 유형 ④ 기업이 반복업무 자동화를 구매

| 항목 | 내용 | 근거 |
|---|---|---|
| 구매 결정요인 | ① 절감 시간·비용 ② 개인정보·보안(PII 처리 여부) ③ 결과 재현성·감사 가능성 ④ 담당자 응대·납기 ⑤ 세금계산서·결제 수단 | 판단(일반 B2B 조달 관행) [추정] |
| 수요 신호 | Fiverr에서 Claude Code 전문가 수요가 6개월간 938% 증가했고(2025-11~2026-04 검색 데이터), AI 자동화 서비스 수요는 136% 증가했다(2025 가을). 증가율은 작은 기준값에서 나온 수치일 수 있다. | https://finviz.com/news/360535/businesses-race-to-hire-claude-code-specialists-as-demand-surges-938 (2026-06), https://www.fiverr.com/news/2025-fall-business-trends-index [3자: 회사 보도자료] |
| 가격 민감도 | 단가 민감도는 **낮음**(시간 절감이 크면 수십만 원도 지불). 대신 신뢰 문턱이 높아 첫 거래까지 시간이 오래 걸린다. | [추정] |
| 신뢰 형성 | 포트폴리오(처리 전·후 샘플), 개인정보 비보관 정책, 결정론적 처리(같은 입력이면 같은 출력), 검수 보고서, 빠른 응답(크몽 24시간 응답률) | 우리 강점: 자체 검수 보고서와 sha256 해시(PROMO-KIT.md) |
| 노출 경로 | 크몽·Fiverr의 서비스 검색, n8n·Make 템플릿 갤러리(무료 템플릿을 통한 리드 확보), Shopify App Store(이커머스 운영 자동화) | n8n 유료 템플릿은 템플릿 3개가 승인된 인증 크리에이터만 등록 가능 https://docs.n8n.io/contribute/create-templates [확인] / Make는 공식 수익 배분 프로그램 없음 https://help.make.com/create-and-manage-scenario-templates [확인], https://neura.market/alternatives/make [3자] |
| 효과적 홍보 | "엑셀·CSV 정리 자동화", "개인정보 마스킹" 같은 **업무 언어**로 상품명을 짓는다. 무료 샘플 1건 처리, 사례 1페이지, 무료 템플릿에서 유료 설치·운영 대행으로 이어지는 구조를 만든다. | n8n 커뮤니티에서도 "사람들이 템플릿을 사는가, 설치 대행을 사는가" 논쟁이 있음 https://community.n8n.io/t/do-people-actually-pay-for-n8n-templates-or-only-for-someone-to-set-them-up/326627 [3자] |
| 실제로 돈을 쓰는 마켓 | 크몽·Fiverr(서비스형 외주), Apify(기업 구독), Shopify App Store(판매자 대상 앱). 템플릿 마켓 자체의 유료 수요는 **불확실**하다. | 위 근거 |

### 유형 ⑤ AI 에이전트가 예산 내에서 자율구매 — 냉정한 평가

#### 5-1. 공개 수치

| 지표 | 수치 | 기준일 | 출처 | 등급 |
|---|---|---|---|---|
| x402 대시보드 표면 수치 | 30일 7,541만 건, 2,424만 달러 | 2026(대시보드가 3·7·8·9월에 같은 값을 표시했다는 지적 있음) | https://forkast.news/the-x402-foundation-has-17-premier-members-and-75-million-transactions-most-of-them-arent-real/ | [3자] |
| 같은 기간 다른 집계 | Allium 약 300만 달러, Artemis 200만 달러 미만 | 2026 상반기 | https://cryptorank.io/news/feed/7b00b-x402-agentic-ai-commerce-growth | [3자] |
| 조작성 거래 비중(Artemis) | 거래 수의 48%, 거래액의 81%가 자전·wash | 2025-12 | 같은 출처 | [3자·교차] |
| 실거래(Artemis) | 일 약 13.1만 건, 약 2.8만 달러(건당 평균 약 0.2달러) → 이후 일 약 1.4만 달러, 일 거래 73만 건(12월) → 5.7만 건(2026-03) | 2026-03 | https://www.mexc.com/news/901865, https://www.mexc.com/news/1000581 | [3자·교차] |
| Visa·Artemis 보정치 | wash·테스트를 제외한 누적 약 1,900만 달러. 상위 1%(약 4,000개 지갑)가 보정 거래액의 90%를 차지하고, Base 체인이 93% | 2026-04-21 데이터 | https://thedefiant.io/converge/infrastructure/visa-s-sheffield-pegs-adjusted-x402-volume-at-19m | [3자] |
| TRM Labs | 정산 1.989억 건, 5,270만 달러를 분석. 상거래로 추정되는 금액은 2,562만 달러이고, 그중 **에이전트 비중은 0.6~7.5%**(누적 15.4만~192만 달러). 에이전트 지출은 **월 5천~1.1만 달러**. 다른 보도는 원시 1.357억 달러를 보정 1,500만 달러로 줄였고 89%를 wash·테스트·내부 이체로 분류했다고 전해 수치가 엇갈림 | 2026 | https://decrypt.co/378103/ai-agents-spending-money-research, https://www.spotedcrypto.com/trm-labs-x402-ai-agent-payments-report-2026/ (원문 https://www.trmlabs.com/trm-tech-blog/whos-actually-paying-measuring-ai-agent-payments-onchain 접속 차단) | [3자·교차] |
| 보정 거래액 추세 | 2025-11 정점(월 515만 달러) 대비 77% 감소 | 2026 | https://cryptoslate.com/tiny-x402-payments-expose-gap-holding-ai-agents-back/ | [3자] |
| Virtuals ACP 자체 발표 | aGDP 4.79억 달러, 완료 작업 177만 건, 에이전트 1.8만 개, 누적 에이전트 매출 116만 달러 이상 | 2026-03 | https://blockeden.xyz/blog/2026/04/04/virtuals-protocol-ai-economic-operating-system-on-chain-agent-economy/ | [3자] (자체 발표, 독립 검증 없음) |
| Virtuals 보상 프로그램 | Revenue Network: ACP로 서비스를 파는 에이전트에 **월 최대 100만 달러 지급**(2026-02 출시) | 2026-02 | https://techintelpro.com/news/AI/Agentic-AI/virtuals-protocol-launches-revenue-network-for-ai-agent-commerce | [3자] |
| ACP 실측(우리 수집) | v2 월 거래 6월 10,311건 → 11월 517건(-95%). 최근 30일 364건, 구매자 41명, 최대 단일 구매자 35%. 최근 7일 거래액 증가분 합계 2.56 USDC | 2026-12-09 | `BUSINESS-PLAN-2026-12.md` 1-2절 | [확인] |

#### 5-2. 테스트·보상성 거래 비중

| 시장 | 테스트·조작·보상성 비중 | 계산·근거 |
|---|---|---|
| x402 | 거래액의 81~89%가 조작·테스트·내부 이체. 남은 상거래 중에서도 에이전트 몫은 0.6~7.5% | Artemis 81% / TRM 89% [3자·교차] |
| ACP | 90일 거래의 58%가 단일 구매자 1명. 뉴스·알파 4,025건 중 완료는 33건뿐. 졸업용 자기거래 후기 존재. 보상 프로그램(Revenue Network)이 판매 유인을 만듦 | 내부 [확인] + 보상 프로그램 [3자]. 보상 효과의 정확한 비중은 [확인 필요] |

#### 5-3. 전 세계 "진짜 에이전트 자율구매" 시장 크기 [추정]

- 계산: TRM 추정 월 5천~1.1만 달러 × 1,400원 = **월 약 700만~1,540만원**. 이것이 x402 전체에서 에이전트가 실제로 지출한 금액이다.
- 여기에 ACP 실측 월 수십~수백 USDC를 더해도 규모는 크게 달라지지 않는다.
- 판매자 수와 비교하면 차이가 크다. x402 Bazaar에 등록된 유료 리소스만 2.3만 개 이상이다. 단순 평균은 **리소스당 월 1달러 미만**이다(1.1만 달러 ÷ 2.3만 개 = 0.48달러) [추정].
- 장기 전망(McKinsey: 2030년 미국 B2C 에이전트 중개 매출 최대 1조 달러)은 "사람이 AI에 맡기는 쇼핑(유형 ②)"을 포함한 수치다. 이 수치를 에이전트 자율구매 시장 규모로 옮겨 쓰면 안 된다. https://www.mckinsey.com/capabilities/quantumblack/our-insights/the-agentic-commerce-opportunity-how-ai-agents-are-ushering-in-a-new-era-for-consumers-and-merchants (2025-10) [3자]

#### 5-4. 유형 ⑤ 요약표

| 항목 | 내용 |
|---|---|
| 구매 결정요인 | 기계가 읽을 수 있는 가격과 입·출력 스키마, 응답 지연, 성공률, 초저가(0.01~0.5 USDC), 일괄 처리 |
| 가격 민감도 | **극단적으로 높음.** 1센트 상품이 반복구매 상위다(ACP Otto, CyberWareX) [확인, 내부] |
| 신뢰 형성 | 온체인 거래 실적(구매자 수, 완료율), 평가자(evaluator) 승인, 출처·타임스탬프가 붙은 결과. 후기는 거의 만점이라 변별력이 없다 [확인, 내부] |
| 노출 경로 | ACP 검색(우리 에이전트는 미노출 상태 — SALES-DIAGNOSIS.md), x402 Bazaar(**첫 정산 결제가 일어난 뒤 자동 색인**, 등록 양식 없음), Agentic.Market(2026-04-20 출시), MCP 서버 | https://docs.cdp.coinbase.com/x402/bazaar.md, https://www.coinbase.com/developer-platform/discover/launches/agentic-market [확인] |
| 효과적 홍보 | 에이전트를 운영하는 **사람**(개발자)을 대상으로 한다. 명령 예시, 지갑 주소, llms.txt, agent-card. 상호구매로 실적을 부풀리는 것(mutual boost)은 금지 |
| 실제로 돈을 쓰는 마켓 | ACP(축소 중), x402 엔드포인트(실수요 미미). **매출 채널이 아니라 실험·평판용 옵션**으로 둔다 |

---

## 2-6. AI 검색·쇼핑 노출 경로 현황 (AI가 상품을 추천하는 경로)

| 경로 | 현재 상태 (2026-12 기준 확인 가능 범위) | 우리(디지털 데이터 도구) 적용 가능성 | 근거 |
|---|---|---|---|
| **llms.txt** | 상위 사이트 채택률 5.9~10%. Ahrefs가 13.7만 도메인을 분석한 결과 llms.txt 파일의 97%는 요청이 한 번도 없었다. AI 봇 방문 5억 회 중 직접 요청은 408회였다. 구글은 AI Overviews·AI Mode에 필요 없다고 밝혔다. Claude Code와 GPTBot이 가끔 읽는다. | 낮음. 이미 만든 파일(`agent/llms.txt`)은 비용이 0원이므로 유지하되 효과는 기대하지 않는다. | https://ahrefs.com/blog/llmstxt-study/ (2026-05) [3자·교차], https://www.optimizely.com/field-notes/articles/does-llms-txt-work/ [3자] |
| **구조화 데이터·상품 피드** | ChatGPT 쇼핑은 상품 피드(Agentic Commerce Protocol 형식)와 구조화 메타데이터를 쓴다. Shopify·Etsy 판매자는 신청 없이 자동 연동되고, 그 외 직접 피드는 대기 명단이다. 미국 사용자 대상이다. | 중간. Etsy에 디지털 상품을 등록하면 간접적으로 연동된다(디지털 다운로드가 쇼핑 결과에 나오는지는 [확인 필요]). | https://help.openai.com/en/articles/11128490 [확인] |
| **구글 순위(AI 답변의 원천)** | ChatGPT 상품 캐러셀의 약 83%가 구글 상위 40위 상품과 겹친다(광고 제외). | 중간~높음. 상품 소개 페이지와 GitHub README를 구글에 색인시킨다. | https://www.semrush.com/blog/optimize-for-chatgpt-shopping/ (Peec AI 2026-03 인용) [3자] |
| **OpenAI Agentic Commerce Protocol / Instant Checkout** | 2025-09 Etsy 판매자부터 시작했다. 2026-03에 OpenAI가 Instant Checkout의 우선순위를 낮추고 상품 발견에 집중하기로 했다. 결제는 판매자 앱·사이트로 넘어갔다. 실제로 사용한 판매자는 소수였고 매출 효과도 작았다는 보도가 있다. | 낮음(실물 상품 중심). | https://techcrunch.com/2026/03/24/openais-plans-to-make-chatgpt-more-like-amazon-arent-going-so-well, https://www.digitalcommerce360.com/2026/03/06/openai-shifts-checkout-plans-agentic-commerce-strategy/, https://www.modernretail.co/technology/what-went-wrong-with-chatgpts-instant-checkout/ [3자·교차] |
| **ChatGPT 앱(Apps SDK, MCP 기반)** | 2025-12 앱 제출이 열렸다. 출시 당시 규칙은 실물 상품만 외부 링크로 결제할 수 있고 **디지털 상품·구독·앱 내 서비스 판매는 불가**였다. 2026년에 완화됐는지는 확인하지 못했다. | 낮음(무료 앱을 유입 경로로 쓰는 정도). | https://openai.com/index/developers-can-now-submit-apps-to-chatgpt/ [확인], https://yourstory.com/ai-story/openai-chatgpt-app-submissions [3자] / 2026 정책 [확인 필요] |
| **Google UCP (Universal Commerce Protocol)** | 2026-01 공개. AI Mode·Gemini에서 결제할 수 있지만 "일부 판매자, 미국" 한정이다. API·MCP·A2A 방식을 모두 지원하고 숙박·음식으로 확장 중이다. | 낮음(실물 소매 중심). | https://support.google.com/merchants/answer/16837055 [확인], https://www.techcrunch.com/2026/01/11/google-announces-a-new-protocol-to-facilitate-commerce-using-ai-agents/ [3자] |
| **Perplexity 쇼핑** | 2025-11 PayPal과 Instant Buy를 출시했다. 미국, 참여 판매자 한정이다(Wayfair, BigCommerce·Wix 입점 상점 등). | 낮음. | https://newsroom.paypal-corp.com/2025-11-PayPal-and-Perplexity-Launch-Instant-Buy [확인] |
| **Claude 커넥터 디렉터리** | 원격 MCP 서버를 claude.ai/directory/manage에서 제출한다. **유료 플랜 사용자만 제출할 수 있다.** 도구마다 readOnly·destructive 표시가 필요하다. MCP 레지스트리나 GitHub에 등록해도 Claude에 자동으로 노출되지 않는다. 쇼핑·결제 기능은 이번 조사에서 확인하지 못했다. | 중간(무료 MCP로 개발자 유입). 제출하려면 유료 플랜이 필요하므로 **관리자 판단**이 필요하다. | https://claude.com/docs/connectors/building/submission [확인] |
| **MCP 공식 레지스트리** | 레코드 약 5.3만 개(2026-11-01). 공식 집계는 없다. 유료화된 서버는 5% 미만이라는 개발자 추정이 있다. | 중간(무료 등록). 등록만으로 매출은 기대하기 어렵다. | https://apitracker.io/mcp-statistics/2026-11-01 [3자], https://dev.to/kirothebot/the-state-of-mcp-monetization-in-2026-where-builders-actually-get-paid-34k9 [3자] |
| **Apify MCP 서버 / Store API** | AI 에이전트가 Apify Store의 Actor를 검색해 실행한다. 2026-11-15 새 검색 백엔드로 이전했다. | **높음.** Actor를 등록하면 사람 검색과 AI 에이전트 검색에 동시에 노출된다. | https://apify.com/change-log/apify-store-api [확인] |
| **x402 Bazaar / Agentic.Market** | 2.3만 개 이상의 리소스가 있다. 첫 정산 결제 이후 자동 색인되고, 의미 검색과 MCP를 제공한다. AWS AgentCore Gateway가 연결할 수 있다. | 낮음(수요가 미미). 비용 0원으로 옵션만 유지한다. | https://docs.cdp.coinbase.com/x402/bazaar.md [확인], https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/payments-connect-bazaar.html [확인] |

---

## 3. 구매 유형 × 마켓 매트릭스 (실제로 돈을 쓰는 곳)

| 마켓 | ① 사람 직접 | ② AI 추천 경유 | ③ 개발자 연동 | ④ 기업 자동화 | ⑤ 에이전트 자율 | 유료 거래 / 무료 공유 구분 |
|---|---|---|---|---|---|---|
| Etsy | ●●● | ●●(ChatGPT 연동) | - | ● | - | 유료 거래 |
| Gumroad | ●●(외부 유입 필요) | ● | ● | - | - | 유료 거래 |
| 크몽 | ●●● | ● | ● | ●●● | - | 유료 거래(서비스) |
| Fiverr | ●● | ● | ● | ●●● | - | 유료 거래(서비스) |
| 카카오 이모티콘 / LINE 스티커 | ●●● | - | - | - | - | 유료 거래(심사제) |
| PromptBase | ●● | ● | - | - | - | 유료 거래 |
| Apify Store | ● | ●● | ●●● | ●● | ●(MCP 경유) | 유료 거래(사용량) |
| RapidAPI | - | ● | ●● | ● | - | 유료 거래(구독) |
| Shopify App Store | ●(판매자) | ● | - | ●● | - | 유료 거래(구독) |
| n8n / Make 템플릿 | ● | - | ● | ●(리드) | - | **대부분 무료 공유**. n8n 유료는 인증 크리에이터만 가능, Make는 공식 판매 없음 |
| MCP 레지스트리·디렉터리 | - | ●● | ●● | ● | ● | **무료 공유**(MCPize 등 일부 유료 마켓은 85% 배분 주장 [3자]) |
| x402 | - | - | ● | - | ● | 유료이나 실수요 미미 |
| ACP(Virtuals) | - | - | ● | - | ● | 유료이나 축소 중 |

●●● 주 구매층 / ●● 일부 / ● 미미 [추정, 위 근거 종합]

---

## 4. 확인 필요 목록

| 항목 | 이유 |
|---|---|
| TRM Labs 원문 수치(보정 2,562만 달러인지 1,500만 달러인지) | 원문 접속 차단, 2차 보도끼리 수치가 다름 |
| ChatGPT 앱의 디지털 상품 판매 허용 여부(2026 최신) | 출시 당시 규정만 확인 |
| Etsy 디지털 다운로드가 ChatGPT 쇼핑 결과에 나오는지 | 공식 문서에 디지털 여부 언급 없음 |
| Virtuals Revenue Network 보상이 ACP 거래에서 차지하는 비중 | 공개 수치 없음 |
| Claude 쇼핑·결제 기능 | 검색 결과 없음 |
| 모든 수수료율·정책 | 최신 기준 확인 필요 |
