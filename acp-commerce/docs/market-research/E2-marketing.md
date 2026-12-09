# E2. ⑨ 마케팅 및 초기 고객 확보 전략 (지시서 11절)

- 작성: 마케팅 전략 E팀
- 조사일: 2026-12-09
- 조사 방법: WebSearch만 사용했다. WebFetch는 이 세션의 네트워크 허용 목록 밖이라 차단됐고, 근거는 검색 결과에 노출된 원문 발췌 기준이다. 검색 호출 한도가 소진되어 Product Hunt·Show HN 효과, Reddit 홍보 규칙, Fiverr Briefs 기능 등은 [확인 필요]로 남겼다.
- 근거 등급: [확인] 공식(검색 발췌) / [3자] 제3자(교차 시 [3자·교차]) / [추정] 계산식 명시 / [확인 필요]
- 금지사항 준수: 이 문서는 전략 제안이다. 가입·등록·게시·광고·결제는 하지 않았다. 아래 실행안은 모두 **관리자 승인 후** 관리자 계정으로 진행하는 것을 전제로 한다.
- 비용 표기: "현금 비용(원)"과 "작업 시간"을 나눈다. 환율은 1 USD = 1,400원 [추정, 최신 기준 확인 필요]. 수수료·가격·법률·세금은 모두 "최신 기준 확인 필요".
- 회사 자산(독도사랑주유소연합회·퀵오일 로고, 조합 유니폼, 무슈붕·겨울곰 캐릭터)은 "회사 소유 자산"이다. 외부 판매는 **권리 확인 필요**다.

---

## 0. 핵심 결론

| # | 결론 |
|---|---|
| 1 | 판매 0건의 교훈은 "등록 ≠ 노출"이다. ACP에서 겪은 일이 대부분의 외부 마켓에서도 되풀이된다. Gumroad·Apify·Fiverr는 **실적이 없으면 노출을 거의 하지 않는** 구조다. |
| 2 | 따라서 **첫 10명은 마켓 내부 검색이 아니라 "의도가 분명한 구매자가 이미 모인 곳"에서** 확보해야 한다. 크몽 의뢰인, Apify 직접 링크 사용자, 무료 MCP·템플릿 사용자가 여기에 해당한다. |
| 3 | 우리 엔진(정제·변환·검증·PII 마스킹·Web→Markdown, 결정론, 원가 0원)에 가장 맞는 조합은 다음과 같다. ① **크몽**: 데이터 정리 대행 서비스, 국내 구매자, 광고 0원으로 등급 조건 충족 가능 ② **Apify Store**: 한국 특화 틈새 Actor, 사람과 AI 에이전트에 동시 노출 ③ **무료 MCP·n8n 템플릿을 미끼로 유료 Apify·크몽으로 넘기는 깔때기**. |
| 4 | Etsy와 카카오·LINE 이모티콘은 "등록만으로 팔리는" 내부 수요가 가장 큰 마켓이다. 다만 우리 데이터 엔진과는 맞지 않는다. 회사 캐릭터를 쓰려면 권리 확인이 선행돼야 하므로 **2순위 병행 트랙**으로 둔다. |
| 5 | AI 검색 노출은 별도 투자 대상이 아니다. **마켓 입점, 구글 색인, 상품명 통일**만 하면 따라온다. llms.txt는 유지만 한다(97%가 읽히지 않음). |
| 6 | 하지 않을 것: 유료 광고, 상호구매·리뷰 대행(크몽 페이지에도 법적 제재 경고), 포화 카테고리(범용 웹 스크레이퍼) 정면 진입. |

---

## 1. 11절 전략별 평가표

열 정의: 효과(근거) / 예상 현금 비용(원) / 소요 시간(작업 기준) / 자동화 가능성(상·중·하) / 우리 적합도(상·중·하)

| # | 전략 | 효과 (근거) | 예상 비용(원) | 소요 시간 | 자동화 | 적합도 |
|---|---|---|---|---|---|---|
| 1 | **마켓 내부 검색 최적화** | 대부분의 마켓에서 1순위 유입이다. Etsy는 "관련성 → 품질 점수 → 고객·시장 경험 점수 → 전환율" 순으로 판단하고, 광고는 자연 순위에 영향이 없다 [확인] https://www.etsy.com/seller-handbook/article/the-ultimate-guide-to-etsy-search/366469415790 · Apify는 품질 점수(0~100)와 검색 순위가 강하게 연동되고, 포화 카테고리에서는 사용 실적이 없는 Actor를 숨긴다 [확인] https://docs.apify.com/platform/actors/publishing/quality-score , https://blog.apify.com/apify-store-search-update/ · 크몽은 정확도순·인기순·추천순으로 정렬한다 [확인] https://kmong.com/support/customer-center/posts/78 | 0원 | 마켓당 0.5~1일 | 중(제목·태그 생성은 자동, 품질 점수 항목 점검은 스크립트로 가능) | **상** |
| 2 | **영문 상품명·키워드** | 글로벌 마켓(Etsy·Apify·Fiverr·RapidAPI·MCP) 검색은 영어 질의가 중심이다. Etsy에서는 제목이 관련성 판단의 최대 요소다 [3자·교차] https://www.printful.com/blog/etsy-seo , https://blog.marmalead.com/how-etsy-actually-ranks-listings/ · AI가 같은 상품으로 묶으려면 **마켓마다 같은 이름**을 써야 한다 [추정] | 0원 | 1일(전 상품 명명 규칙 1회 정리) | 상(기존 12개 언어 키트 재사용) | **상** |
| 3 | **검색엔진·AI 검색 노출** | ChatGPT 상품 캐러셀의 83%가 구글 상위 40위와 겹친다 [3자] https://www.semrush.com/blog/optimize-for-chatgpt-shopping/ · B2B 구매자 51%가 AI 챗봇에서 조사를 시작한다 [3자] https://company.g2.com/news/g2-research-the-answer-economy · llms.txt 파일의 97%는 요청 0회다 [3자] https://ahrefs.com/blog/llmstxt-study/ → **구글 색인과 마켓 입점이 핵심**이고 llms.txt는 부수적이다. | 0원 | 1~2일(GitHub Pages 상품 소개, schema.org Product, README) | 상 | 중 |
| 4 | **SNS·커뮤니티** | Gumroad Discover는 첫 판매 이후에야 노출된다는 판매자 증언이 있다 [3자] https://www.indiehackers.com/post/gumroad-has-zero-organic-discovery-im-cross-listing-my-data-product-everywhere-e9c4d8b629 · Apify는 검색 노출과 무관하게 **직접 링크 공유가 사용 실적을 만든다**고 직접 권고한다 [확인] https://blog.apify.com/apify-store-search-update/ · 커뮤니티별 자기홍보 규칙과 효과 수치는 [확인 필요] | 0원(광고 제외) | 게시물당 1~2시간 + 응답 관리 | 하(게시는 관리자 승인과 수동 작업 필요) | 중 |
| 5 | **무료 체험·시연** | ACP 상위 판매자의 공통 패턴은 0.01 미끼에서 상위 상품으로 올라가는 구조다(Apex 0.01→2.5, ACP Scout 0.01→0.1) [확인, BUSINESS-PLAN 2-1] · Apify 이벤트 과금은 "첫 N건 무료" 같은 설계가 가능하다 [확인] https://docs.apify.com/actors/publishing/monetize · 크몽 LEVEL1 조건은 누적 1건 또는 5,000원이다 [확인] https://kmong.com/grade → 소액 진입 상품이 유효하다 | 0원(원가 0원 엔진, 서버는 무료 등급) | 0.5일 | 상 | **상** |
| 6 | **개발자 문서·예제** | Postman 2025: 개발자 89%가 AI를 쓰지만 에이전트용 설계는 24%다. 기계가 읽는 명세(OpenAPI)와 문서가 경쟁력이다 [3자] https://www.postman.com/state-of-api/2025/ · Claude 디렉터리는 도구마다 readOnly·destructive 표시를 요구한다 [확인] https://claude.com/docs/connectors/building/submission | 0원 | 상품당 0.5일 | 상(OpenAPI·예제 자동 생성) | **상** |
| 7 | **AI 에이전트·기업 제휴** | x402 Bazaar는 첫 정산 이후 자동 색인되고, AWS AgentCore Gateway가 Bazaar MCP를 연결한다 [확인] https://docs.cdp.coinbase.com/x402/bazaar.md , https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/payments-connect-bazaar.html · 다만 에이전트 실지출은 전 세계 월 5천~1.1만 달러다 [3자·교차] → 에이전트 제휴는 매출 효과가 작다. 기업 제휴는 n8n 파트너·Apify 기업 고객 경로가 있으나 첫 10명 단계에서는 과하다 [추정] | 0원 | 수주~수개월 | 하 | 하(지금 단계) |
| 8 | **반복구매 유도** | Fiverr는 재구매 고객을 순위 지표로 쓴다는 3자 분석이 있다 [3자] https://dev.to/shahriarwebdev/fiverr-gig-ranking-algorithm-how-to-rank-fiverr-gig-46do · ACP 반복구매 상위는 0.01~1 USDC 초저가 상품이다 [확인, 내부] · Apify 사용량 과금은 그 자체로 반복 매출 구조다 | 0원 | 1일(월간 패키지, 재주문 쿠폰 설계) | 상 | 상 |
| 9 | **교차판매** | PromptBase는 판매자 링크로 들어온 구매에 수수료 0%, 마켓 유입에는 20%를 받는다 [3자·교차] https://cartmango.com/sell-ai-prompts/ → 자체 유입을 여러 마켓으로 돌릴 수 있다 · 크몽 구매자에게 Apify API(셀프서비스)를, Apify 사용자에게 크몽 맞춤 대행을 연결하는 구조 [추정] | 0원 | 0.5일(상세페이지 상호 링크, 마켓 규정상 외부 링크 허용 여부 [확인 필요]) | 중 | 중 |

---

## 2. 마켓별 검색 알고리즘·신규 판매자 노출 규칙

| 마켓 | 공식 규칙 / 판매자 경험 | 신규 판매자 노출 | 등급·출처 |
|---|---|---|---|
| **Apify Store** | 검색 순위는 품질 점수와 비슷한 변수로 평가된다. 유지보수 중인 Actor는 순위가 낮아진다. 공급이 수요를 넘는 카테고리에서는 사용 실적이 없는 Actor가 검색·카테고리 페이지에서 빠지고(이름으로 검색해도), 실사용이 생기면 다시 노출된다. 카테고리는 용도 중심으로 개편 중이다. Store API는 2026-11-15 새 검색 백엔드로 이전했고 Apify MCP에도 영향이 있다. 수익 배분은 약 80%, 임대 방식은 2026-10-01에 종료됐다. | **포화 카테고리에서는 사실상 미노출.** 틈새 카테고리에서는 노출 가능 | [확인] https://docs.apify.com/academy/build-and-publish/apify-store/how-store-works , https://blog.apify.com/apify-store-search-update/ , https://blog.apify.com/new-apify-store-categories/ , https://apify.com/change-log/apify-store-api / 임대 종료 [확인 필요] |
| **크몽** | 정렬은 정확도순(키워드 연관성)·인기순(판매 데이터)·추천순이다. 등급은 NEW에서 LEVEL1로 오르며, 조건은 누적 1건 또는 5,000원 이상, 활성화 30일 이상, 만족도 4.7 이상, 응답률 90% 이상이다. 주문 성공률은 최근 2개월 기준이다. 신규 서비스용 유료 광고가 있고, 광고 노출 위치는 광고 구매자끼리 무작위로 정해진다. 신규 판매자 자연 노출 가점은 **공식 자료로 확인하지 못했다**. | 정확도순에서는 키워드만 맞으면 신규도 노출 가능 [추정]. 인기순은 불리 | [확인] https://kmong.com/grade , https://kmong.com/support/expert-center/posts/766 , https://kmong.com/seller/kmong-ads / 정렬 공지(2020) 최신성 [확인 필요] |
| **Gumroad Discover** | Discover는 모든 상품에 기본으로 켜져 있다. 단, **판매액 10달러를 넘긴 뒤 리스크팀 검증(평균 약 3주)**을 통과해야 노출된다. 카테고리 지정과 평점 활성화가 필요하다는 3자 설명이 있다. 서비스·성인물은 추천 대상에서 제외된다. | **첫 판매 전에는 0.** 외부 유입 필수 | [확인] https://gumroad.com/help/article/79-gumroad-discover / [3자] https://roo.beehiiv.com/p/get-traffic-gumroad-product , https://www.indiehackers.com/post/gumroad-has-zero-organic-discovery-im-cross-listing-my-data-product-everywhere-e9c4d8b629 |
| **Etsy** | 2단계로 작동한다. 먼저 질의에 맞는 상품을 고르고(제목·태그·카테고리), 다음으로 순위를 매긴다(상품 품질 점수, 고객·시장 경험, 전환율, 배송 등). 광고는 자연 순위에 영향이 없다. 후기와 About 섹션은 도움이 되고 지식재산권 분쟁은 순위를 떨어뜨린다. 리스팅 수수료는 건당 0.20달러다. Etsy 상품은 ChatGPT 쇼핑에 자동 연동된다(미국). | 신규 샵도 제목·태그가 맞으면 검색 결과에 나온다. 첫 판매 시점은 수일에서 수개월로 편차가 크다(공식 통계 없음) | [확인] Etsy Seller Handbook(위 URL, 2025-08-26), https://help.openai.com/en/articles/11128490 / [3자·교차] 수수료 https://www.listadum.com/blog/how-to-start-an-etsy-shop |
| **Fiverr** | 알고리즘은 비공개다. 공식 블로그는 구매자 만족도를 핵심으로 든다. "Level 2 판매자의 신규 Gig은 신규 판매자보다 4배 많은 트래픽을 받는다"는 Fiverr 발언이 인용되지만, 신규 판매자들은 주문 없이 순위를 얻기 어렵다고 호소한다. | 약함 | [확인] https://community.fiverr.com/public/blogs/understanding-the-fiverr-algorithm-what-impact-your-ranking-2025-06-02 / [3자] https://dev.to/shahriarwebdev/fiverr-gig-ranking-algorithm-how-to-rank-fiverr-gig-46do , https://community.fiverr.com/forums/topic/338240-my-fiverr-experience-as-a-new-seller~-basically-what-is-wrong-with-fiverr |
| **카카오 이모티콘** | 2025-11-26 스튜디오를 전면 개편했다. 미니 이모티콘을 누구나 제안할 수 있게 됐고, 일괄 업로드, 임시 저장, 제출 후 24시간 내 취소 기능이 생겼다. 심사 기간은 약 2주라는 3자 자료가 있다(2020 기사, 2026 블로그). 승인율은 비공개다. 심사가 불투명하다는 소송 사례도 있었다(2020). | 심사를 통과하면 카카오톡 내 대규모 내부 수요에 노출 | [확인] https://www.kakaocorp.com/page/detail/11821 / [3자] https://filmora.wondershare.kr/advanced-editing-tips/make-kakao-emoji-use-filmora.html , https://weekly.khan.co.kr/article/202009211643311 |
| **LINE Creators Market** | 심사는 수 시간에서 약 2일 걸리고, 승인되면 기본 설정상 자동으로 판매가 시작된다. 창작자 몫은 약 50%(2014 보도)다. 신규 창작자의 판매 0건 비율은 공개 자료가 없다. | 심사 통과는 쉽지만 공급 과잉 [추정] | [확인] https://help2.line.me/creators/ / [3자] https://www.mobileworldlive.com/old_latest-stories/line-touts-creators-market-progress/ |
| **RapidAPI** | Nokia 소유다. 등록 API 수는 4만~8만으로 출처마다 다르다. 수수료는 20~25%로 출처끼리 엇갈린다. API 수가 너무 많아 발견되기 어렵다는 지적이 많다. 신규 노출 규칙의 공식 문서는 확인하지 못했다. | 약함 | [3자] https://geekflare.com/guides/sell-apis/ , https://www.softwaretestinghelp.com/best-api-marketplaces/ / 규칙 [확인 필요] |
| **Shopify App Store** | Built for Shopify(BFS) 앱이 검색 상위에 노출되고 홈 컬렉션 자격을 얻는다. 검색은 "관심이 늘어나는(traction) 고품질 앱"의 순위를 동적으로 올린다. BFS 획득에는 설치·후기 실적이 필요하다(세부 요건 [확인 필요]). | 신규는 불리. 개발·심사 부담이 큼 | [확인] https://shopify.dev/docs/apps/store/quality-promotion/highlights , https://www.shopify.com/partners/blog/search-improvements / [3자] https://dev.to/lawebe/shopify-app-store-ranking-what-day-14-of-a-new-compliance-app-launch-actually-looks-like-li4 |
| **PromptBase** | 마켓 유입 판매에는 수수료 20%, 판매자 링크 유입에는 0%다. 출금 최소액은 20~30달러다. 판매가 중앙값은 5.99달러다. | 마켓 유입이 일부 존재 [추정] | [3자·교차] https://cartmango.com/sell-ai-prompts/ , https://medium.com/@xeni.cypress/promptbase-how-much-you-can-actually-earn-466ad8956dc7 |
| **n8n 템플릿** | 템플릿 3개가 승인되면 인증 크리에이터가 되고, 그 뒤에야 유료 템플릿을 등록할 수 있다. 유료와 무료의 품질 기준은 같다. 유료 템플릿 수요에 대해서는 커뮤니티에서도 회의적인 의견이 있다(2026-11). | 무료 템플릿 갤러리 노출은 승인만 되면 가능 | [확인] https://docs.n8n.io/contribute/create-templates / [3자] https://community.n8n.io/t/do-people-actually-pay-for-n8n-templates-or-only-for-someone-to-set-them-up/326627 |
| **Make 템플릿** | 팀 템플릿을 제출하고 승인되면 공개 갤러리에 올라간다. 공식 수익 배분은 확인되지 않았다(유료 판매는 외부 마켓). | 무료 노출만 가능 | [확인] https://help.make.com/create-and-manage-scenario-templates / [3자] https://neura.market/alternatives/make |
| **MCP 레지스트리·디렉터리** | 공식 레지스트리는 약 5.3만 레코드(2026-11)다. 레지스트리에 등록해도 Claude에는 노출되지 않으며, Claude 디렉터리는 별도로 제출해야 하고 유료 플랜이 필요하다. 유료화된 MCP는 5% 미만이다. | 무료 등록으로 노출 가능, 매출은 별도 | [3자] https://apitracker.io/mcp-statistics/2026-11-01 , https://dev.to/kirothebot/the-state-of-mcp-monetization-in-2026-where-builders-actually-get-paid-34k9 / [확인] https://claude.com/docs/connectors/building/submission |
| **x402 Bazaar** | 등록 양식이 없다. CDP Facilitator로 **첫 정산 결제가 일어난 뒤 자동 색인**된다. 리소스 2.3만 개 이상이고 Agentic.Market(2026-04-20)에서 열람할 수 있다. | 첫 결제가 있어야 노출(닭과 달걀 문제) | [확인] https://docs.cdp.coinbase.com/x402/bazaar.md , https://www.coinbase.com/developer-platform/discover/launches/x402-bazaar |

---

## 3. "등록만으로 판매가 나는 마켓" vs "외부 유입이 필요한 마켓"

| 구분 | 마켓 | 판단 근거 |
|---|---|---|
| **A. 등록만으로 판매 가능**(내부 수요가 크고 신규도 검색에 노출) | 카카오 이모티콘(심사 통과 시), LINE 스티커, Etsy, 크몽(정확도순) | 공식 규칙상 신규 샵·상품도 질의가 맞으면 노출되고, 마켓 자체 트래픽이 크다 |
| **B. 조건부**(틈새 또는 실적이 생기면 노출) | Apify Store(틈새 카테고리만), Fiverr, PromptBase, Shopify App Store | 포화 카테고리는 숨김(Apify), 신규 Gig 트래픽 열위(Fiverr), BFS 실적 요건(Shopify) |
| **C. 외부 유입 필수** | Gumroad(10달러 판매와 약 3주 검증 전에는 Discover 0), RapidAPI, n8n·Make(사실상 무료 공유), MCP 디렉터리(무료), x402(첫 결제 후 색인, 수요 미미), ACP(우리 에이전트 미노출), ChatGPT 앱(디지털 상품 판매 불가) | 공식 규칙 또는 다수 판매자 증언 |

---

## 4. 광고비 0원으로 첫 고객 10명을 얻는 마켓별 구체 경로

※ 모든 등록과 게시는 관리자 승인 후 관리자 계정으로 진행한다. 리뷰 대행·상호구매·지인 허위 후기는 금지한다.

| 마켓 | 판매 상품(우리 엔진 기준) | 첫 10명 경로 (단계) | 현금 비용 | 소요 | 목표 |
|---|---|---|---|---|---|
| **크몽** | "엑셀·CSV 데이터 정리 대행", "고객명단 개인정보 마스킹", "웹페이지 → 표·마크다운 정리" | ① 의뢰인이 실제로 쓰는 말(“엑셀 정리”, “중복 제거”, “개인정보 가리기”)을 제목에 넣는다(정확도순 대응). ② 기본 패키지는 5,000~10,000원 진입가로 둔다(LEVEL1 조건인 1건 또는 5,000원 충족). ③ 처리 전·후 샘플을 포트폴리오에 올린다(가상 데이터 사용). ④ 문의에 24시간 안에 답한다(응답률 90% 이상 유지). 엔진 자동 처리로 납기를 당일로 잡는다. ⑤ 납품 시 검수 보고서를 첨부한다. ⑥ 30일이 지나면 LEVEL1으로 올라 인기순 노출을 개선한다. 크몽 의뢰(요청서) 제안 기능의 존재·조건은 [확인 필요] | 0원(판매 수수료만 발생, 요율 확인 필요) | 등록 1일, 첫 주문까지 미상 | 30일 안에 3명, 60일 안에 10명 [추정] |
| **Apify Store** | 한국 특화 틈새 Actor 2~3종: 한국어 웹페이지 → LLM용 Markdown, 한국 주소·전화·주민번호 패턴 PII 마스킹, 공공데이터 CSV 정제·검증 | ① 포화된 범용 스크레이퍼 카테고리는 피한다(사용 실적이 없으면 숨김). ② 이벤트 과금으로 첫 N건을 무료로 둔다. ③ README에 입력·출력 예시와 MCP 호출 예시를 넣는다(Apify MCP 경유 AI 에이전트 노출). ④ Apify 권고대로 **직접 링크를 GitHub README, 기존 llms.txt, agent-card, 크몽 상세페이지에 배포**한다. ⑤ 품질 점수 항목(문서, 입력 스키마, 성공률)을 점검하고 유지보수 상태를 관리한다. 한국 스크레이퍼 13종이 3일에 2,000회 실행됐다는 경험담이 있다 [3자, 단일 사례] | 0원(무료 플랜 범위, 확인 필요) | Actor당 1~2일 | 60일 안에 유료 사용자 10명 [추정] |
| **무료 MCP / n8n 템플릿 → 유료 전환** | 무료 MCP 서버(제한 버전)와 n8n 템플릿 3종(CSV 정제, PII 마스킹, Web→MD) | ① MCP 공식 레지스트리에 무료로 등록한다. ② n8n 템플릿 3개 승인을 받아 인증 크리에이터가 된다. ③ 무료 버전은 건수를 제한하고, 대량 처리는 Apify Actor나 크몽 대행으로 안내한다. ④ Claude 커넥터 디렉터리는 유료 플랜이 있어야 제출할 수 있으므로 관리자가 판단한다 | 0원(Claude 디렉터리는 유료 플랜 필요, 월 약 2.8만원 [추정, 확인 필요]) | 2~4일 | 무료 사용자 100명 → 유료 전환 10명 [추정, 전환율 10% 가정] |
| **Etsy** | 디지털 다운로드: 데이터 정리 체크리스트, 엑셀 정리 템플릿 묶음, (권리 확인 후) 회사 캐릭터 디지털 굿즈 | ① 영문 제목 앞부분에 핵심 검색어를 둔다. 태그 13개를 모두 쓴다. ② 리스팅을 여러 개(10~20개) 올려 검색어 범위를 넓힌다. ③ 미리보기 이미지 3장 이상. ④ About 섹션 작성(순위 요소). ⑤ 미국 ChatGPT 쇼핑 자동 연동은 부수 효과로 본다. 신규 샵 개설 수수료는 [확인 필요] | 리스팅 20건 × 0.20달러 = 약 5,600원 [추정] | 2~3일 | 90일 안에 10명 [추정, 편차 큼] |
| **카카오 이모티콘 / LINE 스티커** | 회사 캐릭터(무슈붕·겨울곰) 이모티콘 — **권리 확인 필요** | ① 캐릭터 저작권과 상업적 이용 권리를 문서로 확인한다. ② 카카오: 미니 이모티콘 제안(누구나 가능, 2025-11 개편) → 약 2주 심사. ③ LINE: 수 시간~2일 심사 후 자동 판매. ④ 탈락하면 수정해서 재제안한다. 승인 후 노출은 내부 수요에 맡긴다 | 0원 | 제작 1~2주 + 심사 | 승인 시 첫 10명은 빠르게 달성 가능 [추정]. 미승인이면 0 |
| Fiverr(보조) | 영문 "CSV/Excel data cleaning", "PII redaction" Gig | 크몽과 같은 구조의 영문판. 신규 Gig 트래픽이 약하므로 크몽에서 쌓은 샘플을 재사용한다. Buyer Request·Briefs 기능의 현행 여부는 [확인 필요] | 0원(수수료만) | 1일 | 보조 |
| Gumroad(보조) | 데이터 템플릿·가이드 | 외부 유입(크몽·Apify·GitHub 링크)으로 10달러를 넘긴 뒤 약 3주 검증을 거쳐 Discover에 노출 | 0원(수수료만) | 0.5일 | 보조 |
| RapidAPI·x402·ACP | 기존 API | 등록만 유지한다(기존 엔진 재사용). 첫 10명의 경로로는 기대하지 않는다 | 0원 | 0.5일 | 옵션 |

---

## 5. 30일 실행 순서 (관리자 승인 전제)

| 주차 | 작업 | 자동화 | 성공 지표 |
|---|---|---|---|
| 1주 | 상품명·키워드 통일(한·영), 크몽 서비스 3종 상세페이지·샘플 작성, Apify 틈새 Actor 1종 개발 | 상세페이지·샘플 자동 생성 | 크몽 등록 승인, Actor 공개 |
| 2주 | Apify Actor 2~3종, MCP 레지스트리 등록, n8n 템플릿 3종 제출, GitHub README·구글 색인 | OpenAPI·README 자동 생성 | 첫 무료 사용자·문의 |
| 3주 | 크몽 문의 24시간 응답 체계(알림), Etsy 리스팅 10~20개(진행 결정 시), 캐릭터 권리 확인 착수 | 응답 템플릿, 납품 자동화 | 첫 유료 주문 |
| 4주 | 실적 점검. 마켓별 노출(검색 순위), 유입, 주문 수, 재주문 | 주간 보고서 자동 생성 | 누적 유료 고객 3명 이상이면 확대, 0명이면 상품·키워드 재설계 |

---

## 6. Top 5 요약

### 등록만으로 팔리는 마켓 Top 5 (내부 수요 강도 기준, 판매 보장 아님)

| 순위 | 마켓 | 이유 | 우리 적합도 |
|---|---|---|---|
| 1 | 카카오 이모티콘 | 카카오톡 내부 수요가 가장 크다. 심사만 통과하면 별도 유입이 필요 없다 | 회사 캐릭터 **권리 확인 필요**, 승인율 비공개 |
| 2 | 크몽 | 구매 의도가 분명한 국내 의뢰인이 내부 검색(정확도순)으로 찾는다. 신규도 키워드가 맞으면 노출된다 | **상**(데이터 정리 대행) |
| 3 | Etsy | 내부 검색과 ChatGPT 쇼핑 자동 연동. 광고 없이도 자연 순위를 얻을 수 있다 | 중하(데이터 엔진과 거리가 있음) |
| 4 | LINE 스티커 | 심사가 빠르고(수 시간~2일) 승인 후 자동 판매된다. 단, 공급 과잉 | 캐릭터 권리 확인 필요 |
| 5 | Apify Store(틈새 한정) | 사람 검색과 AI 에이전트(MCP) 검색에 동시 노출. 포화 카테고리는 실적 전까지 숨김 | **상**(한국 특화 데이터 Actor) |

### 광고 0원 첫 고객 확보 경로 Top 5

| 순위 | 경로 | 핵심 행동 |
|---|---|---|
| 1 | **크몽 데이터 정리 대행** | 의뢰인 언어로 된 제목, 5,000~10,000원 진입가, 처리 전·후 샘플, 24시간 응답, 당일 납품 → LEVEL1 |
| 2 | **Apify 한국 특화 틈새 Actor** | 포화 카테고리 회피, 첫 N건 무료 이벤트 과금, 직접 링크 배포(Apify 공식 권고), MCP 예시 |
| 3 | **무료 MCP·n8n 템플릿 → 유료 전환 깔때기** | 레지스트리·템플릿 갤러리에 무료로 노출하고, 대량 처리는 Apify·크몽으로 유도 |
| 4 | **카카오·LINE 이모티콘 제안**(권리 확인 후) | 미니 이모티콘 제안 → 심사 → 내부 수요 |
| 5 | **Etsy 디지털 다운로드 다수 리스팅** | 영문 제목·태그 최적화, 리스팅 10~20개(약 5,600원), About 섹션 작성 |

---

## 7. 확인 필요 목록

| 항목 | 상태 |
|---|---|
| 크몽·Fiverr·Gumroad·Etsy·RapidAPI 현행 수수료율, Etsy 신규 샵 개설비 | 최신 기준 확인 필요 |
| 크몽 신규 서비스 자연 노출 가점, 의뢰(요청서) 제안 기능 | 공식 자료 미확인 |
| Apify 무료 플랜 크레딧, 임대 방식 종료 원문 | 원문 미열람 |
| Shopify BFS 세부 요건(설치 수·후기 수) | 미확인 |
| Product Hunt·Show HN·Reddit의 효과 수치와 홍보 규칙 | 검색 한도 소진으로 미조사 |
| 카카오 이모티콘 2026 심사 기간·승인율 | 비공개(3자 자료로 약 2주) |
| 회사 캐릭터·로고의 외부 판매 권리 | **권리 확인 필요** |
