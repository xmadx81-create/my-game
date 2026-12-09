# C1. 경쟁 상품 벤치마킹 보고서 (④)

- 작성: 틈새시장 발굴 C팀
- 조사일: 2026-12-09
- 조사 도구: WebSearch만 사용했다. WebFetch는 이 세션에서 apify.com, use-apify.com, kmong.com, hn.algolia.com 등의 호스트를 해석하지 못해 차단됐다. 조사 도중 세션 공용 WebSearch 한도(200회)도 소진됐다.
- 기존 조사 재사용: ACP(Virtuals) 시장은 다시 조사하지 않았다. `acp-commerce/docs/BUSINESS-PLAN-2026-12.md`와 originallock `01-market-research.md`(90일 이미지 실거래 15건 등)를 인용한다.

## 0. 핵심 결론

1. 이번에 분석한 상품은 **62개**다. 그중 판매·리뷰·사용자 수 같은 정량 지표를 확인한 상품은 **33개**, 인기 지표만 있는 무료 MCP 서버가 6개, 가격만 확인한 상품이 14개, 지표를 찾지 못한 상품이 9개다. 이 밖에 플랫폼 단위 집계 9건을 따로 정리했다(3절). 정량 지표가 있는 상품이 50개에 못 미친다는 점을 그대로 밝힌다.
2. 돈이 가장 확실하게 도는 구조는 **"좁은 변환 하나 + 사용량 과금"**이다. 예로 Apify의 1,000건당 과금, remove.bg의 이미지당 크레딧, Bank Statement Converter의 페이지당 과금(월 약 $40K로 보도됨, [3자·교차])이 있다.
3. 리뷰 수 상위 앱은 대부분 **플랫폼 기본 기능의 빈칸**을 메운다. 리뷰 수집(Judge.me 37,089건), 데이터 이전(Matrixify 1,943건), 인보이스(Sufio 564건), 시트→문서 변환(Autocrat 설치 7,700만 회 이상)이 그렇다.
4. 대표 불만은 기능보다 **과금과 해지**에 몰린다. Weglot은 삭제 후에도 과금됐다는 리뷰가 있고, TinySEO는 환불 문제, remove.bg는 크레딧 이월 제한, Nanonets는 불투명한 가격, Circuit은 기사 수에 따라 늘어나는 요금이 지적됐다.
5. AI 이미지 편집이 **제품 자체를 바꿔 버리는 문제**(로고·텍스트 오류 20.1%, 벤더 벤치마크)가 공개적으로 인정되고 있다. 원본 픽셀을 보존하는 결정론적 처리가 차별점이 될 수 있다.
6. 템플릿 단품 시장(Notion, n8n, PromptBase, Etsy 플래너)은 이미 포화 상태다. 성공 사례는 상위 1%에 몰려 있고, "템플릿+설치·지원"을 함께 팔아야 매출이 난다.
7. 한국 마켓(크몽)은 맞춤 제작·대행 단가가 높고(이모티콘 패키지 160만 원, 업무자동화 77만 원), 상품형(SaaS·API) 공급이 적다.

## 1. 근거 등급 표기

| 표기 | 의미 |
|---|---|
| [확인 필요·공식색인] | 공식 마켓 페이지의 값이지만 검색엔진 색인 스냅샷으로만 확인했다. 기준일을 모르므로 실시간 재확인이 필요하다. |
| [3자] / [3자·교차] | 제3자 보도·블로그·커뮤니티 자료다. 교차는 2개 이상 출처가 일치한 경우다. |
| [추정] | 대체지표로 추정한 값이며 계산식을 함께 적었다. |
| [확인 필요] | 확인하지 못했다. |

- 가격, 수수료, 과금 조건은 모두 **최신 기준 확인이 필요**하다.
- 지표 수준 열: **정량**(판매·리뷰·사용자 수), **인기**(검색량·스타, 판매 실적 아님), **가격**(가격만 확인), **없음**.
- 마켓 유형: **유료 거래**와 **무료 공유**를 구분했다.

## 2. 상품별 벤치마크 표

### 2-A. 기본 정보·판매 근거 (62개)

| # | 마켓(유형) | 상품명 / 판매자 | URL | 가격·구성 | 판매 근거(공개지표·기준일·등급) | 지표 수준 |
|---|---|---|---|---|---|---|
| 1 | Apify Store(유료) | Google Maps Scraper / compass | https://apify.com/compass/crawler-google-places | 사용량(결과 건당) 과금, 무료 크레딧 제공 | 누적 사용자 596,328명, 평점 4.70(리뷰 1,816건). Store API 기준 2026-09-09 [3자] https://use-apify.com/docs/best-apify-actors/best-google-maps-scrapers | 정량 |
| 2 | Apify(유료) | Instagram Scraper / apify | https://apify.com/apify/instagram-scraper | 사용량 과금 | 누적 사용자 388K, 4.70. 2026-09-09 [3자] https://use-apify.com/docs/best-apify-actors/most-popular-actors | 정량 |
| 3 | Apify(유료) | TikTok Scraper / clockworks | https://apify.com/clockworks/tiktok-scraper (슬러그 확인 필요) | 사용량 과금 | 275K, 4.76. 2026-09-09 [3자] 동일 출처 | 정량 |
| 4 | Apify(유료) | Instagram Profile Scraper / apify | https://apify.com/apify/instagram-profile-scraper | 사용량 과금 | 214K, 4.75. 2026-09-09 [3자] | 정량 |
| 5 | Apify(유료) | Google Search Results Scraper / apify | https://apify.com/apify/google-search-scraper | 사용량 과금 | 179K, 4.65. 2026-09-09 [3자] | 정량 |
| 6 | Apify(유료) | Naver Shopping Review Scraper / zen-studio | https://apify.com/zen-studio/naver-review-scraper | 리뷰 1,000건당 $0.99부터 | 누적 10명, 월 활성 7명. 기준일 미상 [확인 필요·공식색인] | 정량 |
| 7 | Apify(유료) | Coupang Review Scraper / zen-studio | https://apify.com/zen-studio/coupang-review-scraper | 1,000건당 $3.99부터 | 누적 27명, 월 활성 16명, 평가 0건 [확인 필요·공식색인] | 정량 |
| 8 | Apify(유료) | Coupang KR Scraper / abotapi | https://apify.com/abotapi/coupang-scraper | 1,000건당 $1.5부터, KR 주거용 프록시 필요 | 누적 404명, 5.0(1표) [확인 필요·공식색인] | 정량 |
| 9 | Apify(유료) | Coupang Scraper / fatihtahta | https://apify.com/fatihtahta/coupang-scraper | 1,000건당 $3.99 | 누적 37명, 5.0(2표) [확인 필요·공식색인] | 정량 |
| 10 | Apify(유료) | Coupang Scraper / memo23 | https://apify.com/memo23/coupang-scraper | 미상 | 누적 111명, 5.0(2표) [확인 필요·공식색인] | 정량 |
| 11 | Shopify App Store(유료) | Judge.me Product Reviews | https://apps.shopify.com/judgeme | 무료 플랜과 유료 플랜(가격 확인 필요) | 리뷰 37,089건, 평점 5.0(5★ 약 98%). 2025년 중반~2026-07 리뷰 [확인 필요·공식색인] | 정량 |
| 12 | Shopify(유료) | Pxl ‑ Photo Background Remover | https://apps.shopify.com/background-image-remover | 크레딧 과금 | 4.8(33건), 5★ 94% [확인 필요·공식색인] | 정량 |
| 13 | Shopify(유료) | AI Background Remover | https://apps.shopify.com/ai-background-remover | 무료, Pro 월 $19 | 5.0(2건) [확인 필요·공식색인] | 정량 |
| 14 | Shopify(유료) | Pix-Photo Background Remover | https://apps.shopify.com/reviews/1695413 (앱 슬러그 확인 필요) | 미상 | 리뷰 8건, "100장 한 번에 처리" 언급 [확인 필요·공식색인] | 정량 |
| 15 | Shopify(유료) | Matrixify: Data Export Import | https://apps.shopify.com/excel-export-import | 무료 플랜과 유료 플랜, 작업 1건당 한도 | 4.9(1,943건). 과거 스냅샷은 910건 [확인 필요·공식색인] | 정량 |
| 16 | Shopify(유료) | TinySEO(구 TinyIMG) SEO & Image Optimizer | https://apps.shopify.com/smart-image-optimizer | 무료+유료 | 리뷰 2,534건, 5★ 98% [확인 필요·공식색인] | 정량 |
| 17 | Shopify(유료) | Sufio: Professional Invoices | https://apps.shopify.com/sufio | 월 $7부터, Starter 월 15건, 14일 무료 체험 | 4.8(564건) [확인 필요·공식색인] | 정량 |
| 18 | Shopify(유료) | Weglot: AI & Human Translate | https://apps.shopify.com/weglot | 무료(1개 언어, 2,000단어), Starter 월 $17, 상위 연 $870 | 4.6(1,580건), 1★ 약 6% [확인 필요·공식색인] | 정량 |
| 19 | Google Workspace Marketplace(무료+유료) | Yet Another Mail Merge / Talarian | https://workspace.google.com/marketplace (YAMM 페이지) | 무료 한도, 유료 구독 | 4.7, 사용자 1,600만 명 이상 [확인 필요·공식색인] | 정량 |
| 20 | Google Workspace(무료+유료) | Form Publisher / Talarian | 동 마켓 | 무료 한도, 유료 구독 | 4.6, 설치 2,400만~2,600만 회 이상 [확인 필요·공식색인] | 정량 |
| 21 | Google Workspace(무료 공유) | Autocrat / New Visions Cloudlab | 동 마켓 | 무료 | 4.4, 설치 7,700만~9,300만 회 이상(스냅샷마다 다름) [확인 필요·공식색인] | 정량 |
| 22 | Google Workspace(유료) | Redactli – Data privacy for AI tools | https://workspace.google.com/marketplace/app/redactli_data_privacy_for_ai_tools/433308937808 | 유료 사용자만 복호화 가능 | 지표 미확인 | 없음 |
| 23 | Fiverr(유료) | 배경 제거 상위 gig A(판매자 매핑 확인 필요) | https://fiverr.com/habibur369/remove-background-50-images-in-white-or-transparent 등 검색 결과 묶음 | 패키지 "최대 $50", 1일 납품 | 리뷰 1,854건, 4.9 [확인 필요·공식색인] | 정량 |
| 24 | Fiverr(유료) | 배경 제거 gig B | 동 묶음 | 패키지형 | 리뷰 1,136건, 4.9 [확인 필요·공식색인] | 정량 |
| 25 | Fiverr(유료) | Top Rated Photo Retoucher gig C | 동 묶음 | 패키지형 | 리뷰 약 1,271건, 4.9, Top Rated 배지 [확인 필요·공식색인] | 정량 |
| 26 | Fiverr(유료) | 단가표형 gig D | 동 묶음 | 일반 제품 장당 $0.25, 복잡도별 할증 | 가격만 확인 | 가격 |
| 27 | Fiverr(유료) | 저가형 gig E | 동 묶음 | 2장에 $1 | 가격만 확인 | 가격 |
| 28 | Gumroad(유료) | Second Brain(Notion) / Easlo | https://www.starterstory.com/businesses/easlo | 당시 $130 플래그십(현재 가격 확인 필요) | 2022~2023년 5,652건 판매, 2022년 템플릿 매출 $239K. Insider 문서 검증 보도 [3자·교차] https://money.yahoo.com/made-239-000-selling-budgeting-120626735.html | 정량 |
| 29 | 직판(Gumroad 계열) | Ultimate Brain / Thomas Frank | https://thomasjfrank.com/brain/ | 정가 $129, 할인가 $79 일회성 | 벤더 주장 사용자 4만 명 이상, Product Hunt 5.0(4건) [확인 필요·공식색인] | 정량 |
| 30 | Etsy(유료) | PixelPerfectPlanners(디지털 플래너) | https://litcommerce.com/blog/?p=34874 (2차 출처) | 미상 | "20.153 sales", 2024-03 기준. 누적인지 월간인지 해석 확인 필요 [3자] | 정량 |
| 31 | 직판 SaaS(유료) | Bank Statement Converter | https://www.starterstory.com/businesses/bankstatementconverter | 월 $30(400페이지), 월 $99(4,000페이지) | 2026-05 기준 월 $40K로 보도. 2023-11 MRR $12.5K, 이후 $16K, $38K MRR [3자·교차] https://superframeworks.com/blog/bankconverter | 정량 |
| 32 | 직판 SaaS | CleanStmt | https://www.indiehackers.com/product/cleanstmt | 미상 | 지표 미확인("병합 셀 0" 차별화) | 없음 |
| 33 | 직판 SaaS | Bank To Ledger | https://www.indiehackers.com/product/bank-to-ledger | 미상 | 지표 미확인(회계 포맷 내보내기) | 없음 |
| 34 | SaaS(G2) | Docparser | https://www.g2.com/products/docparser/reviews | 월 $39(100크레딧), $74(250건), $159(1,000건) | G2 4.6(건수 미확인) [확인 필요·공식색인] | 정량 |
| 35 | SaaS(G2) | Parseur | https://www.g2.com/compare/docparser-vs-parseur-saas | G2 기준 최저 $299/월. $39와 충돌하므로 확인 필요 | G2 4.8(16건) [확인 필요·공식색인] | 정량 |
| 36 | SaaS(Capterra) | Nanonets OCR | https://www.capterra.com/p/193484/Nanonets-OCR/reviews/ | 단계별 크레딧, 문의형 가격 | Capterra 4.8~4.9(80~81건) [확인 필요·공식색인] | 정량 |
| 37 | API/SaaS | remove.bg | https://remove.bg/pricing | 이미지 1장당 1크레딧, 선불 팩과 구독 | Capterra 리뷰 9건 [확인 필요·공식색인]. "서비스 종료" 주장은 경쟁사 블로그 출처라 확인 필요 | 정량 |
| 38 | API | Photoroom API(+Recolor) | https://www.photoroom.com/api/pricing | Basic, Plus, Enterprise. 샌드박스 무료 1,000장. Basic 장당 약 $0.01~0.02 [3자 추정] | 지표 미확인 | 가격 |
| 39 | 앱/SaaS | Circuit Route Planner(Teams) | https://www.capterra.com/p/210604/Circuit/reviews/ | 무료(경로당 10곳), 팀 월 $100~$500 [3자·경쟁사 출처] | 리뷰 건수 미확인 | 가격 |
| 40 | Chrome 웹스토어 | Private Data Redactor | https://chromewebstore.google.com/detail/egnagfaeohienffplkpadlibekgamibi | 미상 | 미확인 | 없음 |
| 41 | Product Hunt | Onyri Sanitize | https://www.producthunt.com/products/onyri-sanitize | 미상 | 미확인(CSV·Excel 열 단위 처리) | 없음 |
| 42 | 크몽(유료) | 엑셀 수식·서식 수정 / VBA 3단계 | https://kmong.com/prices/엑셀스프레드시트 (개별 gig 매핑 확인 필요) | 5,000원 / 30,000원 / 70,000원(기본가, 최종 견적은 별도) | 가격만 확인 | 가격 |
| 43 | 크몽(유료) | 업무 시스템 구축형 자동화 | https://kmong.com/gig/811403 (매핑 확인 필요) | 프리미엄 770,000원 | 가격만 확인 | 가격 |
| 44 | 크몽(유료) | 엑셀 양식·매크로 | https://kmong.com/gig/417333 (매핑 확인 필요) | 10,000원부터. 소스 요청 시 +50% 판매자도 있음 | 가격만 확인 | 가격 |
| 45 | 크몽(유료) | 카카오 이모티콘 제작 A | https://kmong.com/gig/413428 (매핑 확인 필요) | 움직이는 1종 70,000원, 멈춘 1종 50,000원, 24종 패키지 1,600,000원(30일) | 가격만 확인 | 가격 |
| 46 | 크몽(유료) | 카카오 이모티콘 제작 B | https://kmong.com/gig/678639 (매핑 확인 필요) | 멈춘 1종 3만 원, 움직이는 1종 5만 원, 캐릭터 제작 10만 원 | 가격만 확인 | 가격 |
| 47 | 크몽(유료) | AI 캐릭터→카톡 이모티콘 | https://kmong.com/gig/841667 | 미상, "승인 보장 불가" 명시 | 가격·지표 미확인 | 없음 |
| 48 | 크몽(유료) | 이모티콘 카테고리 시세(크몽 안내) | https://kmong.com/prices/이모티콘 | 디자인만 20만~50만 원, 등록 대행 포함 50만~80만 원, 카카오 심사 2~3개월 | 카테고리 시세 | 가격 |
| 49 | 크몽(유료) | 상세페이지 디자인(디럭스) | https://kmong.com/gig/649843 (매핑 확인 필요) | 디럭스 320,000원 | 가격만 확인 | 가격 |
| 50 | 크몽(유료) | 상세페이지 기획 패키지 | https://kmong.com/gig/595199 (매핑 확인 필요) | 1섹션 132,000원(VAT 포함) | 가격만 확인 | 가격 |
| 51 | 크몽(유료) | 정부지원사업 사업계획서 컨설팅(첨삭·코칭) | https://kmong.com/gig/693322 | 미상. 크몽 정책상 대필·대행은 불가 | 4.9(19건) [확인 필요·공식색인] | 정량 |
| 52 | 크몽(유료) | 사방넷 기초교육·세팅 | https://kmong.com/gig/308983 | 기초 교육 29,000원 | 가격만 확인 | 가격 |
| 53 | 크몽(유료) | 엑셀 명단→한글(HWP) 서식 대량 생성 자동화 개발 | https://kmong.com/gig/804661 | 미상(개발형) | 미확인 | 없음 |
| 54 | 크몽(유료) | HWP 상용구 관리 도구 | https://kmong.com/gig/784048 | 미상 | 미확인 | 없음 |
| 55 | Shopify(유료) | Rubik Variant Images(색상별 다중 이미지) | https://craftshift.com/shopify-stop-duplicate-images-per-color/ (2차 언급) | 미상 | 미확인 | 없음 |
| 56 | 한컴(B2G 공급) | 공공기관용 HWP→HWPX 전용 변환기 | https://byline.network/2026/11/24-652/ | 공공 공급(조건 미상) | 2026-11-24 보도 [3자] | 없음 |
| 57 | GitHub(무료 공유) | modelcontextprotocol/servers | https://github.com/modelcontextprotocol/servers | 무료 | 스타 85.7K, 2026-05 [3자] https://docs.bswen.com/blog/2026-03-26-most-popular-mcp-servers-2026 | 인기 |
| 58 | MCP(무료 공유) | Playwright MCP | https://mcp.directory/blog/top-10-most-popular-mcp-servers | 무료 | 월 검색량 82K(설치 수 아님) [3자] | 인기 |
| 59 | MCP(무료 공유) | Figma MCP | 동 | 무료(Figma 유료 플랜과 연동) | 월 검색량 74K [3자] | 인기 |
| 60 | MCP(무료 공유) | GitHub MCP | 동 | 무료 | 월 검색량 69K [3자] | 인기 |
| 61 | MCP(무료 공유) | Chrome DevTools MCP | https://www.itechguides.com/?p=868184 | 무료 | 복합지표 1위(스타·다운로드·유지보수 기준) [3자] | 인기 |
| 62 | MCP(무료 공유) | Context7 | 동 | 무료+유료 API | 복합지표 3위 [3자] | 인기 |

**지표 수준 집계:** 정량 33개, 인기 6개, 가격 14개, 없음 9개, 합계 62개.

### 2-B. "왜 사는가 / 어떻게 버는가" 분석 (대표 상품 30개)

정량 지표가 있거나 우리 기술과 가까운 상품만 골랐다. 검색 키워드와 상세페이지 특징은 리스팅 제목·설명에서 읽어낸 **분석(추정)**이다.

| # | 상품 | 차별화 전략 | 상세페이지 구성 특징 | 검색 키워드(추정) | 고객 확보 | 반복구매 구조 | 무료→유료 | 대표 불만(리뷰 요약) | 경쟁 상품이 못 하는 것 |
|---|---|---|---|---|---|---|---|---|---|
| 1 | Google Maps Scraper | 최대 사용자 수가 신뢰 신호. 리드·리뷰·이메일까지 한 번에 수집 | 입력 스키마, 출력 예시, API·MCP 탭 | google maps scraper, leads, reviews | 스토어 검색 1위, SEO 예시 페이지 | 결과 건당 과금이라 쓸수록 매출 증가 | 무료 크레딧 | 미확인 | 대체 상품의 사용자 수는 약 101K로 5배 이상 차이 [3자] |
| 2 | Instagram/TikTok Scraper군 | 플랫폼 변화에 빠르게 대응(유지보수) | 필드 목록, 가격 계산 예 | instagram scraper | 스토어 내 노출, 개발자 블로그 | 정기 수집 스케줄 | 무료 크레딧 | 미확인 | 차단 회피·유지보수 |
| 3 | Naver/Coupang Actor군 | 한국 사이트 특화 | 한·영 병기 제목("네이버쇼핑") | coupang scraper, naver | 스토어 검색 | 사용량 | 무료 크레딧 | 사용자 수 10~404명으로 수요가 작음 | KR 프록시 필요가 진입장벽 |
| 4 | Judge.me | 무료 플랜이 강력하고 저가 | 기능 비교표, 통합 목록 | product reviews | 앱스토어 리뷰 수가 다시 순위를 끌어올림 | 월 구독, 리뷰 요청 메일 자동화 | 무료→유료 기능 | 거의 없음(1~3★ 0%) | 지원 응답 속도 |
| 5 | Pxl | 일괄 배경 제거 | 전후 비교 이미지 | background remover | 앱스토어 검색 | 크레딧 소진 후 재구매 | 무료 크레딧 | "크레딧을 더 내야 화질이 유지된다", 어두운 그림자 위 검은 부품 처리가 약함 | 화질 보존(유료) |
| 6 | Matrixify | Excel·CSV·Google Sheets 양방향, 타 플랫폼 이전 | 지원 객체 목록(제품~메타오브젝트) | bulk import export, migration | 이전 수요(Magento·WooCommerce 등) | 작업 1건당 한도형 요금 | 무료 플랜 | 2026-09 1★: 내보내기 미완료, 이전 실패, 과금·지원 불만 | 메타필드 이전(리뷰 언급) |
| 7 | TinySEO | 이미지 압축과 SEO 묶음 | 속도 점수 전후 비교 | image optimizer, seo | 앱스토어 | 월 구독 | 무료 플랜 | 환불·과금(Shopify 청구 구조), 사용성, 파일명 변경 시 URL 변경 | 지원 |
| 8 | Sufio | B2B·EU 세무 인보이스 | 법정 요건 강조 | invoice, VAT | 앱스토어 | 월 구독(건수 한도) | 14일 체험 | 주문번호 검색 불가, 비쌈, CSV 내보내기 메일 지연, 관세 별도 행 불가 | 태그 기반 자동 발행 |
| 9 | Weglot | 설치가 쉽고 AI+사람 번역 | 언어 수·단어 수 요금표 | translate store | 앱스토어, 브랜드 인지도 | 단어 수 기반 구독 | 무료(2,000단어) | "너무 비싸다", 삭제 후에도 과금, 번역 오류, 타 앱 영역 미번역 | 사람 번역 연계 |
| 10 | YAMM | Gmail+Sheets 메일머지 | 간단한 사용 흐름 | mail merge | Workspace 마켓 검색 | 연 구독 | 일일 발송 한도 | 발송 한도 불만 | 추적(오픈율) |
| 11 | Form Publisher | 설문 응답→문서·PDF 자동 생성 | 템플릿 예시 | form to pdf | 마켓 검색, 교육기관 | 구독 | 무료 한도 | 미확인 | 응답→문서 자동화 |
| 12 | Autocrat | 시트→Docs·PDF 일괄 머지, 무료 | 교사 사례 | doc merge | 교육계 입소문 | 무료 | 해당 없음 | 미확인 | 무료로 대량 처리 |
| 13 | Fiverr 배경 제거 상위 gig | 1일 납품, 초저가, 대량 | 전후 포트폴리오, 장수별 패키지 | background removal, clipping path | Fiverr 검색, 리뷰 수 | 셀러의 정기 촬영분 재주문 | 해당 없음 | 미확인(리뷰 원문 미수집) | 사람이 하는 정밀 패스 작업 |
| 14 | Easlo Second Brain | 미니멀 디자인, 빌드 인 퍼블릭 | 대형 미리보기 이미지, 활용 예시 | notion second brain | 무료 템플릿→이메일 리스트→플래시 세일 | 신제품 연속 출시, 번들 | 무료 템플릿 | 미확인 | 팔로워 기반 분배력 |
| 15 | Ultimate Brain | 스크립트(반복 작업), 튜토리얼, 커뮤니티 | 긴 상세페이지, 영상, 커뮤니티 초대 | notion template, second brain | 유튜브 채널 | 업데이트·번들 | 무료 템플릿(일부) | "초보자에게 매우 혼란스럽다", 가격이 높다 | 교육 콘텐츠 |
| 16 | Bank Statement Converter | 은행 명세서 PDF→Excel 하나에 집중 | 업로드 즉시 체험 | bank statement to excel | 유료 검색 광고, HN 1면→백링크→SEO | 페이지 수 기반 월 구독 | 무료 체험 페이지 | 미확인 | 표 인식 정확도 |
| 17 | Docparser | 규칙 기반 파서 | 사용 사례별 랜딩 | pdf parser | SEO | 크레딧 구독 | 체험 | OCR을 수동으로 교정·학습시킬 수 없음 | 규칙 기반 정확성 |
| 18 | Nanonets | AI 문서 처리, 워크플로 | 산업별 랜딩 | invoice ocr | 영업·SEO | 단계별 크레딧 | 체험 | 가격 불투명, 소량 사용엔 비쌈, 초기 설정 부담 | 대량 처리 |
| 19 | remove.bg | 품질 브랜드, API | 즉시 체험 | remove background | SEO, 무료 저해상도 | 크레딧·구독 | 저해상도 무료 | 크레딧 이월 제한(FAQ에서야 알게 됨) | 품질 신뢰 |
| 20 | Photoroom API/Recolor | 배경 제거 저가, 재색, 일괄 250장 | 기능별 랜딩 | recolor product, color variants | SEO 블로그 대량 생산 | API 사용량 | 샌드박스 1,000장 | 배경 제거 정확도가 remove.bg보다 낮다는 리뷰 | AI 편집 일체형 |
| 21 | Circuit | 쉬운 배송 경로 앱 | 기사 후기 | route planner | 앱스토어, 자사 비교 블로그 | 기사 수 기반 구독 | 무료(경로당 10곳) | 기사 수가 늘면 비쌈, 최적화 경로를 수동으로 바꿀 수 없음, 오프라인 제약 | 쉬운 UX |
| 22 | 크몽 엑셀/VBA | 저가 진입(5,000원), 단계형 | 패키지 3단, "최종 견적" 문구 | 엑셀 자동화, VBA | 크몽 검색 | 유지보수 재의뢰 | 저가 패키지 | 맥·한셀 미지원 고지 | 맞춤 제작 |
| 23 | 크몽 이모티콘 | 장당 단가 제시, 등록 대행 | 포트폴리오, 심사 기간 안내 | 카카오 이모티콘 제작 | 크몽 검색 | 시리즈 추가 제작 | 해당 없음 | 승인 보장 없음(심사 2~3개월) | 캐릭터 개발 |
| 24 | 크몽 상세페이지 | 기획 포함, 섹션 단가 | 수상 이력, 응답 시간 강조 | 상세페이지 제작 | 크몽 MD 추천 글 | 신상품마다 재의뢰 | 해당 없음 | 미확인 | 기획력 |
| 25 | 크몽 HWP 자동화 개발 | "편집 대행이 아니라 계속 쓰는 프로그램" | 필요 자료 체크리스트(서식, 예시, 윈도우·한글 버전) | 한글 자동화, hwp 매크로 | 크몽 검색 | 유지보수 | 해당 없음 | 미확인 | 설치형 맞춤 |
| 26 | 카카오 이모티콘(플랫폼) | IP 롱테일 | 해당 없음 | 해당 없음 | 카카오톡 내 노출 | 시리즈화 | 이모티콘 플러스 구독 | 해당 없음 | 해당 없음 |
| 27 | Rubik Variant Images | Shopify가 색상별로 이미지 1장만 붙이는 한계를 보완 | 해당 없음 | variant images | 앱스토어 | 구독 | 미상 | 미확인 | 갤러리 필터 |
| 28 | Redactli | 시트에서 PII 자동 탐지·암호화 후 AI용 내보내기 | 해당 없음 | pii, ai privacy | Workspace 마켓 | 구독 | 복호화는 유료 | 미확인 | 되돌리기(복호화) |
| 29 | Playwright 등 MCP | 공식·대형 벤더 | README | mcp server | GitHub, 디렉터리 | 무료(본 서비스 유료 유도) | 해당 없음 | 해당 없음 | 공식성 |
| 30 | Weglot·TinySEO·Sufio 공통 | 지원 응대를 리뷰로 전환 | 리뷰 답글 관리 | 해당 없음 | 리뷰 수 = 앱스토어 순위 | 구독 | 무료 플랜 | 과금·해지 관련 1★ 집중 | 해당 없음 |

## 3. 플랫폼 단위 집계 (상품 수에는 포함하지 않음)

| 플랫폼(유형) | 지표 | 출처·등급·기준일 | 시사점 |
|---|---|---|---|
| 카카오 이모티콘(유료) | 2024년 말 누적 매출 1억 원 이상 이모티콘 2,885개, 10억 원 이상 146개, 100억 원 이상 17개. 2021년에는 1억 원 이상 1,392개 | 조선비즈(2025-05-30) https://v.daum.net/v/20250530144051820?f=p [3자]. 카카오 보도자료 https://www.kakaocorp.com/page/detail/9609 [확인 필요·공식색인] | 롱테일이 두껍다. 1억 원을 넘긴 상품은 85만 개 중 0.3% 수준이다 [추정: 2,885/850,000. 분모는 개별 이모티콘 수라 단위가 다르므로 참고용]. 정산 비율 50:50은 업계 전언 [3자]이므로 확인 필요 |
| 카카오 이모티콘 | 누적 이모티콘 85만 개, 누적 발신 3,000억 건(14주년, 2025-11) | https://www.kakaocorp.com/page/detail/11818 [확인 필요·공식색인] | 공급이 포화 상태다 |
| LINE Creators Market(유료) | 대만 크리에이터 Top10 매출 16억 엔. 2025년 대만 1위 "LOVE RABBIT" | LINE PR(2026-07-15) https://www.linecorp.com/pr/news/global/20260715/ , 자유시보 https://ec.ltn.com.tw/article/breakingnews/5267502 [3자] | 일본·대만·태국은 현지 IP가 강하다. 정산률 35~50%는 2014~15년 자료라 최신 확인 필요 |
| PromptBase(유료) | 수수료 20%, 중위 가격 $5.99, 상위 판매자 월 $200~600(2024, 출처 간 충돌) | https://cartmango.com/sell-ai-prompts/ , https://medium.com/@xeni.cypress/promptbase-how-much-you-can-actually-earn-466ad8956dc7 [3자] | 단가가 낮고 모방이 쉬워 진입 비권장 |
| Gumroad(유료) | 추적 상품 146,271개 중 44%가 누적 매출 $0. 상위 1%가 매출의 77.3% | https://dev.to/insightraider/how-to-sell-digital-products-on-gumroad-in-2026-146k-products-analyzed-4ddp [3자] | 분배력(팔로워) 없이는 매출이 거의 0 |
| Etsy(유료) | 디지털 플래너 리스팅 848,685개, Canva 템플릿 1,849,848개 | https://smythmyke.github.io/BulkListingPro/blog/2026-etsy-best-sellers-whats-ranking.html [3자] | 공급 과잉 |
| n8n Creator Hub(무료 공유+유료) | 템플릿 3개 승인 후 인증, 결제·전달은 판매자 책임. 유료 키트 "판매 0건" 사례. "템플릿+셋업"이 더 팔린다는 의견 | https://docs.n8n.io/contribute/create-templates , https://community.n8n.io/t/do-people-actually-pay-for-n8n-templates-or-only-for-someone-to-set-them-up/326627 [확인 필요·공식색인]/[3자] | 템플릿 단품보다 설치 서비스가 팔린다 |
| Latenode 마켓(유료) | 템플릿 3개로 6개월간 $8,200(단일 사례) | https://community.latenode.com/t/can-you-actually-build-a-profitable-marketplace-by-selling-automation-templates-if-everyones-on-the-same-platform/57862 [3자] | 부수입 수준 |
| Envato Market(유료) | Elite는 누적 판매 $75K 초과, Power Elite는 $1M 초과. 2026-07-01부터 저자 수수료 50% 일괄 적용 | https://themeforest.net/community/badges [확인 필요·공식색인], https://freemius.com/blog/envato-alternatives-wordpress-sellers/ [3자] | 수수료가 올라 판매자가 이탈 중 |
| RapidAPI(유료) | 인기 점수 1~10(요청 수·사용자 수 기반). 2022년 호출 1위는 TokApi | https://docs.rapidapi.com/docs/faqs , https://rapidapi.com/blog/most-popular-api/ [확인 필요·공식색인] | 최신 순위는 미확보 |
| MCP 생태계(무료 공유) | 공개 MCP 서버가 2025년 1분기 약 1,200개에서 2026년 4월 9,400개 이상으로 증가 | https://dev.to/nishilbhave/mcp-servers-in-2026-complete-model-context-protocol-guide-52le [3자] | 무료 공유가 기본이라 유료화는 본 서비스 연동형만 가능 |
| ACP(Virtuals) | 90일 이미지 실거래 15건 | 기존 조사 인용(`BUSINESS-PLAN-2026-12.md`, originallock `01-market-research.md`) | 재조사하지 않음 |

## 4. 패턴 요약: "왜 사고, 어떻게 돈을 버는가" (7개)

| # | 패턴 | 근거 상품 | 우리에게 주는 시사점 |
|---|---|---|---|
| P1 | **좁은 변환 하나 + 사용량 과금.** 고객은 결과 1건을 산다. 쓸수록 매출이 자동으로 늘어난다. | Apify(1,000건당), remove.bg(1크레딧/장), Bank Statement Converter(페이지 수), Fiverr($0.25/장) | 이미지 1장, 문서 1건 단위로 단가를 매기는 API·Actor로 설계한다 |
| P2 | **플랫폼 기본 기능의 빈칸 메우기.** 앱스토어 검색 자체가 유입 채널이 된다. | Judge.me, Matrixify, Sufio, Autocrat, Rubik Variant Images | Shopify, 스마트스토어, Google Sheets, 한글(HWP)이 못 하는 일을 찾는다 |
| P3 | **무료 티어 → 한도 → 유료.** 무료 사용량이 곧 체험판이다. | Weglot(2,000단어), Circuit(10곳), Matrixify, YAMM, Photoroom(1,000장) | 무료 한도는 "한 번 일이 끝나는 양"보다 조금 작게 잡는다 |
| P4 | **지원 응대가 리뷰를 만들고, 리뷰가 순위를 만든다.** | Judge.me 37K, TinySEO 2.5K, Sufio·Matrixify 리뷰의 다수가 "지원" 칭찬 | 초기에는 응답 속도로 경쟁한다 |
| P5 | **과금·해지 불만이 1★의 주원인이다.** 투명 과금 자체가 차별화가 된다. | Weglot(삭제 후 과금), TinySEO(환불), remove.bg(이월), Nanonets(불투명), Circuit(기사 수) | 정액제나 건당 고정가, 해지 즉시 중단을 상세페이지 첫 화면에 둔다 |
| P6 | **템플릿 단품보다 "템플릿+설치·교육"이 팔린다.** | n8n 커뮤니티, 크몽 사방넷 교육·세팅(29,000원), 크몽 HWP 자동화 개발 | 상품(도구)과 설치 서비스를 2단으로 판다 |
| P7 | **분배력이 상품력보다 먼저다.** 무료 콘텐츠와 팔로워로 유입을 만든다. | Easlo(무료 템플릿→메일 리스트), Thomas Frank(유튜브), Bank Statement Converter(HN 1면→SEO) | 무료 도구 페이지(SEO)와 작업 전후 비교 콘텐츠를 깔아 둔다 |

## 5. 한계·확인 필요 사항

- **리뷰 원문 인용 부족.** 리뷰 요약은 검색 스니펫에 의존했다. Fiverr·크몽 gig는 판매자와 지표 매핑을 확인해야 한다.
- **Reddit·HN·클리앙·디시 원문 미수집.** WebFetch 차단과 검색 결과 미반환 때문이다.
- **기준일 미상.** 모든 앱스토어 수치는 색인 스냅샷이며 실시간 값과 다를 수 있다.
- **유료 상품 정량 지표 부족.** 정량 지표가 있는 유료 상품은 33개로 목표인 50개에 못 미친다. 다음 조사 때 Apify, Shopify, 크몽 리스트 페이지를 직접 열 수 있도록 네트워크 허용이 필요하다(apify.com, kmong.com, apps.shopify.com 등).
