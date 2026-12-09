# H+I+J 조사 보고서 — 마켓 거래 현황, 단기 개발 후보, 조사 방법론의 상품화

- 작성일: 2026-12-09
- 산출물: `/home/user/my-game/pain-finder/research/HIJ_후보.jsonl` (후보 10개)
- 근거 표기: 모든 수치는 출처와 함께 적었습니다. **자체 보고**는 판매자·창업자 본인이 밝힌 수치이고, **제3자**는 비교 사이트나 추정 기사입니다. 둘 다 검증된 수치가 아닙니다.
- 중요한 한계: 이 세션에서 **WebFetch가 모든 외부 호스트에서 막혀** 원문 페이지를 열지 못했습니다. 모든 내용은 **검색 결과 요약**을 근거로 했습니다. 또한 조사 도중 **웹 검색 한도(턴당 200회, 여러 조사원이 같이 씀)가 소진**되어 계획한 검색 일부를 하지 못했습니다(6장 참고).

---

## ① 결론

### 1. 상위 5개 후보와 이유

판정 기준(85+ 최우선, 75~84 검증, 60~74 후보 유지, 60 미만 보류)에서 **75점 이상은 없습니다.** 후보 유지(60~74)는 3개뿐이고, 나머지는 보류 구간입니다.

| 순위 | id | 이름 | 점수 | 판정 | 핵심 이유 |
|---|---|---|---|---|---|
| 1 | H-02 | 견적서·거래명세서 자동발행 구글시트 키트 | 65 | 후보 유지 | 이미 만들어 둔 상태라 1일 안에 출품할 수 있습니다. 크몽·비즈폼에 유료 판매 선례가 있습니다. 다만 경쟁이 많고, 크몽 판매량은 확인하지 못했습니다. |
| 2 | H-01 | 크몽 구글시트 업무자동화 맞춤 제작 | 63 | 후보 유지 | 지불 근거가 가장 분명합니다(크몽·Fiverr 판매자가 많고 Fiverr 한 상품은 리뷰 92건). 다만 경쟁이 과밀하고, 노동 시간이 그대로 비용입니다. |
| 3 | H-03 | 해외용 인보이스·견적 시트 템플릿(Etsy/Gumroad) | 60 | 후보 유지(경계) | 시트 템플릿 판매 사례(제3자 추정 3.8만 판매)가 있지만 시장이 과밀합니다. 한국 판매자가 Etsy에서 내는 수수료도 높습니다. |
| 4 | I-01 | 구글시트 거래처 사업자 상태 일괄조회 | 59 | 보류(검증 가치 있음) | 구글시트 전용 상품을 찾지 못했고, 국세청 API가 무료입니다. 하지만 무료 웹 도구로 대체할 수 있어 지불 근거가 약합니다. |
| 5 | I-03 | 마켓 등록 진단·반려 대응 서비스 | 57 | 보류 | 반려·지연 불만과 Fiverr 유료 상품이 있습니다. 그러나 우리에게 두 마켓 등록 실적이 0건이라 신뢰 근거가 없습니다. |

**현금 목표(약 280만원, ~2027-01-05)에 대한 판단**: 크몽 수수료는 70만원 이하 구간에서 서비스 이용료 16.4%, 결제망 3.3%, 부가세가 붙어 약 21.7%입니다. 순수익 280만원을 만들려면 거래액이 약 358만원이어야 하고, 50만원짜리 의뢰라면 약 7건이 필요합니다. 신규 판매자가 4주 안에 이만큼 받을 수 있다는 근거는 **이번 조사에서 찾지 못했습니다.** H-01과 H-02를 바로 출품하는 것은 합리적이지만, 목표 달성은 낙관할 수 없습니다.

### 2. Global Pain Finder(J-01) 판정

- **독립 SaaS(J-01, 48점): 보류(비추천).** 수요와 지불 근거는 강합니다. GummySearch는 유료 고객이 수백~2천 명대였고(출처마다 다름), 경쟁 상품도 월 19~49달러에서 연 2,999달러까지 받습니다. 그러나 다음 세 가지 때문에 우리 조건(1인, 0원)으로는 불가능에 가깝습니다.
  1. GummySearch는 **Reddit 상업 API 라이선스를 받지 못해 폐업**했습니다(2025-11-30 신규 가입 중단, 2026-12-01 완전 종료).
  2. GummySearch 종료 뒤 대체품이 10개 넘게 쏟아져 **경쟁이 과밀**합니다.
  3. LLM 비용과 데이터 비용이 0원 원칙과 충돌합니다.
- **ACP 에이전트 서비스(J-04, 38점): 보류.** 공개된 실제 사례는 건당 0.01달러, 누적 약 7달러(자체 보고)였습니다. 졸업 전에는 구매자에게 노출되지 않습니다. 조사 리포트를 사는 에이전트 수요는 근거를 찾지 못했습니다.
- **크몽 컨설팅(J-03, 55점): 네 구조 중 유일하게 현실적이지만, 아직 보류 구간입니다.** 사람이 공개 웹을 읽고 요약하는 수작업 리포트라 데이터 약관 위험이 가장 작습니다. 크몽에 시장조사 상품 수요도 있습니다. 다만 가격과 판매량을 확인하지 못했고, 우리 실적은 0입니다.
- **프롬프트·방법론 디지털 상품(J-02, 51점): 인지도용 보조 상품.** 판매 근거가 약하므로 무료 공개로 J-03 유입을 노리는 정도가 맞습니다.
- **권고 구조**: "**J-03(크몽 수작업 리포트) + J-02(방법론 무료 공개)**"를 조합합니다. 독립 SaaS와 ACP 판매는 보류합니다. 자체 수집기(스크래퍼)는 만들지 않습니다.

---

## ② 조사 범위·검색어·채널

- **조사 방법**: WebSearch만 사용했습니다(WebFetch는 gummysearch.com, painonsocial.com, developer.chrome.com, rawneed.pages.dev 모두 DNS 차단).
- **선행 자료**: `kform-auto/docs/research/B_경쟁사_판매채널_조사.md`의 Workspace Marketplace 심사, CASA, 결제 내용을 참고만 하고 다시 조사하지 않았습니다.
- **주요 검색어(요약)**
  - 마켓: "Chrome Web Store developer registration fee 2026", "Google Workspace Marketplace paid apps payment", "Microsoft Partner Center Office add-in AppSource paid", "Gumroad fees 2025 merchant of record", "Etsy seller fees South Korea", "Notion template marketplace fee", "Lemon Squeezy payouts South Korea", "한국 개인 개발자 해외 결제 Stripe Paddle Polar", "크몽 판매 수수료", "숨고 견적 발송 비용", "Fiverr seller fee Apps Script gig"
  - 판매 증거: "Indie Hackers Google Sheets add-on MRR", "Chrome extension MRR indie hacker", "Etsy spreadsheet template revenue", "크몽 구글시트 자동화", "크몽 견적서 엑셀 템플릿"
  - 단기 상품: "구글 스프레드시트 NUMBERSTRING", "Num2Text installs", "AmountFill", "Indian rupees lakh crore Google Sheets", "Googleスプレッドシート 和暦", "사업자등록번호 상태조회 일괄 구글시트", "ChatGPT PII redact extension", "Chrome Web Store rejected Purple Potassium", "Workspace Marketplace OAuth verification stuck", "Fiverr fix rejected chrome extension"
  - 방법론 상품: "GummySearch shutting down", "GummySearch revenue MRR", "PainOnSocial pricing", "IdeaBrowser pricing", "Exploding Topics pricing 2026", "BigIdeasDB pricing", "Syften F5Bot pricing", "GummySearch alternative", "Gumroad startup idea validation prompt pack", "크몽 시장조사 사업아이템 검증"
  - ACP와 약관: "Virtuals ACP fees revenue aGDP", "ACP provider payout 80% 20%", "ACP graduated agent revenue", "Reddit Responsible Builder Policy", "Reddit API pricing 2026", "Reddit sues SerpApi Perplexity Anthropic"
- **기존 자체 상품 확인**: 저장소 전체를 `grep`했지만 "Niche Scout", "Product Architect"는 찾지 못했습니다(지시와 같은 결과). ACP 관련 문서는 저장소 안에서 `kform-auto` 문서의 언급뿐입니다.

---

## ③ 후보 표

| id | 이름 | 빈틈 유형 | 점수 | 근거 수준 | 개발일 |
|---|---|---|---|---|---|
| H-02 | 견적서·거래명세서 자동발행 구글시트 키트 | E, F | 65 | B | 1 |
| H-01 | 크몽 구글시트 업무자동화 맞춤 제작 | F, G | 63 | B | 1 |
| H-03 | 해외용 인보이스·견적 시트 템플릿(Etsy/Gumroad) | F | 60 | B | 3 |
| I-01 | 구글시트 거래처 사업자 상태 일괄조회 | D, E | 59 | B | 3 |
| I-03 | 크롬 웹스토어·워크스페이스 마켓 등록 진단·반려 대응 | F, H | 57 | B | 3 |
| J-03 | 크몽 불편·경쟁 조사 + 사업성 평가 리포트 대행 | E, F | 55 | B | 3 |
| I-02 | 한국 사무 함수 팩 무료 구글시트 애드온 | E, D | 53 | B | 7 |
| J-02 | Pain Finder 방법론 디지털 상품 | H | 51 | C | 1 |
| J-01 | Global Pain Finder 독립 SaaS | H, B | 48 | A | 21+ |
| J-04 | ACP 에이전트형 불편·경쟁 조사 서비스 | H | 38 | C | 7 |

J-01은 근거 수준이 A(독립 출처 다수와 지불 근거)인데도 점수가 낮습니다. 희소성, 개발비, 속도, 운영 점수가 바닥이기 때문입니다. **수요가 있다는 것과 우리가 할 수 있다는 것은 다른 문제**입니다.

### (H) 마켓별 수수료·진입비용·판매 증거 표

| 마켓 | 진입 비용 | 판매 수수료 | 결제·정산(한국 개인 기준) | 판매 증거(날짜, 성격) | 출처 |
|---|---|---|---|---|---|
| Chrome 웹스토어 | 개발자 등록비 **1회 5달러**. 공식 등록 페이지 최종 수정일은 2026-11-02로 검색됨 | 스토어 자체 결제 없음. 외부 결제를 직접 붙여야 함(Chrome Web Store Payments 폐지는 기존 지식이며 이번 세션에서 재확인 못 함) | 외부 결제대행사(MoR) 필요 | Superpower ChatGPT 5자리 MRR, ChatGPT 폴더 확장 MRR 3,700달러·누적 4.2만 달러, Gemini 확장 월 210달러(모두 자체 보고, IH). 공통 패턴은 "몇 달 무료로 사용자를 모은 뒤 유료화" | https://developer.chrome.com/docs/webstore/register , https://www.indiehackers.com/product/easy-folders/6-months-post-launch-my-chrome-extension-has-hit-3-700-in-mrr-and-42-000-in-total-revenue--O3qs28VAnAkcJw0j--M , https://www.indiehackers.com/post/building-a-free-chrome-extension-in-3-days-and-turning-it-into-a-5-figure-mrr-ecosystem-3rIbjigZxiFsrgqJjJYp |
| Google Workspace Marketplace | 등록비 언급 없음. 앱 심사와 OAuth 확인이 필요하고, restricted 스코프는 CASA 평가 500~4,500달러(선행 조사) | Google이 수수료를 받지 않음. 결제 처리도 하지 않음 | 개발자가 결제대행사와 별도 계약. 10달러 미만 분쟁은 자동 차지백 가능(개발자 약관 2025-08-14판) | Sync2Sheets MRR 9천 달러, Sheet Monkey MRR 8,500달러, BudgetSheet MRR 1,600달러(자체 보고). 설치 수: Autocrat 9천만+, Numbertext 63.4만+, NUM2TEXT 다국어판 125, AmountFill(1회 9달러) 극소 | https://workspace.google.com/terms/marketplace/devtos , https://superframeworks.com/blog/sync2sheets , https://www.indiehackers.com/post/how-i-built-a-google-sheets-extension-making-1-6k-mrr-b42d845e6a , https://workspace.google.com/marketplace/app/numbertext/505819167361 |
| Microsoft AppSource(Office 추가기능) | Partner Center "Microsoft 365 and Copilot" 프로그램 등록. 무료 추가기능 게시는 비용이 없다는 커뮤니티 답변(2026-01). 개인 경로는 불명확. Windows 스토어는 2025-09부터 개인 무료, 회사는 99달러 | 유료 추가기능 수수료·규칙은 확인 못 함 | 확인 못 함 | 확인 못 함 | https://learn.microsoft.com/answers/a/12554385 , https://blogs.windows.com/windowsdeveloper/2025/09/10/free-developer-registration-for-individual-developers-on-microsoft-store/ |
| Gumroad | 가입 무료 | 직접 판매 **10% + 0.50달러**(카드·PayPal 처리비 별도라는 출처 있음), Discover 경유 **30%** | 2025-01부터 MoR로 세금 대행. 한국 계좌 정산 방식은 확인 못 함(빠른 정산은 미국 판매자 한정) | 검증 프롬프트 팩 3~39달러가 다수 판매 중이나 판매 수 근거 없음. 1.2만 달러 매출 주장 1건(자체 보고) | https://checkoutpage.com/blog/gumroad-fees , https://validateai.gumroad.com/l/validationprompts |
| Etsy | 등록 0.20달러/건(0원 원칙과 충돌) | 거래 6.5%, 결제 처리(한국) 6.5% + 0.30달러(공식 표, 검색 요약). 제3자는 환전 2.5% 등 추가 수수료를 주장 | 한국 판매자는 Payoneer를 통해 Etsy Payments 온보딩 | 구글시트 템플릿 가게 하나가 3.8만 판매·약 16만 달러 추정(2024-02, 제3자 추정). 가게별 판매 수 42~8,500건+(자체 표시) | https://help.etsy.com/hc/articles/115015628847 , https://www.goodreads.com/author_blog_posts/24510163-160k-in-2-years-selling-spreadsheet-templates |
| Notion Marketplace | 대기자 명단에 올린 뒤 승인(수개월 걸릴 수 있음) | **10% + 0.40달러**(한국어·일본어 도움말). 노르웨이어판은 8%로 표기가 불일치 | Stripe 온보딩. 한국 최소 지급액 40,000원, 비미국 판매자 환전 1%, 14일 보류 | 확인 못 함 | https://www.notion.com/ko/help/selling-on-marketplace |
| Lemon Squeezy / Polar / Paddle | 가입 무료 | Lemon Squeezy 5% + 0.50달러, Polar 4% + 0.40달러(제3자 비교표) | Lemon Squeezy 공식 문서에 한국 은행 정산 국가가 포함됨. 다만 Stripe 인수(2024-07) 후 서비스 종료 주장(경쟁사 출처, 미확인)이 있음. Polar는 개인 사용 가능하다는 국내 개발자 댓글이 있음. Stripe 직접 사용은 해외 법인이 필요했다는 후기가 있음 | — | https://docs.lemonsqueezy.com/help/getting-started/supported-countries , https://news.hada.io/topic?id=22699 , https://www.youngju.dev/blog/culture/2026-05-14-payment-infra-solo-devs-2026-stripe-lemon-squeezy-polar-paddle-creem-comparison-deep-dive |
| 크몽 | 등록 무료 | 서비스 이용료 **16.4%(70만원 이하) / 9.4%(70만~200만원) / 4.4%(200만원 초과)** + 결제망 3.3% + 부가세(2024-07 개편). 구매자 수수료가 별도로 있음 | 국내 정산. 2026-01부터 매출 신고 방식 변경 공지가 있음(본문 미확인) | 구글시트 자동화·견적서 템플릿·시장조사 상품이 다수 있으나 검색 결과로는 가격·리뷰 수가 보이지 않음 | https://kmong.com/support/expert-center/posts/588 , https://kmong.com/support/expert-center/posts/708 |
| 숨고 | 가입 무료 | 견적 발송마다 캐시 차감. 건당 3,000~4,000원이라는 추정(시점·출처 불명확), 2020년 보도는 4,000~6,000원. 거래 성사와 관계없이 과금 | 국내 | 엑셀·시트 자동화 판매 증거는 확인 못 함 | https://demoday.co.kr/bm-analysis/104 , https://isplus.com/article/view/isp202004240015 |
| Fiverr | 가입 무료 | 판매자 **20%**, 구매자 5.5% 서비스료(출처마다 다름) | 한국 정산 경로 확인 못 함 | Apps Script·구글시트 상품 시작가 15~300달러+. 한 상품은 리뷰 92건·5.0 | https://www.upwork.com/tools/fiverr-fee-calculator , https://block.fiverr.com/gigs/google-apps-script |
| Virtuals ACP | 에이전트 등록. 샌드박스에서 졸업해야 Butler·졸업 에이전트에게 노출됨 | 출처마다 다름: 프로토콜 20%(운영자 블로그), 1%(ERC-8183 스펙 문서), 10%를 인센티브 풀로(보도) | USDC(2025-08부터). 가상자산 수령과 세무 처리 필요 | ACP v2 이후 에이전트 2,000개+, 누적 총수수료 약 450만 달러·프로토콜 수익 약 45만 달러(2026-06, 제3자). 2026-02부터 월 최대 100만 달러 Revenue Network. 개별 사례는 건당 0.01달러, 누적 약 7달러(자체 보고) | https://www.printmoneylab.com/2026/04/acp-agent-episode-7-graduated-revenue-honest-numbers.html , https://fundstrat.com/wp-content/uploads/2026/06/20260624-Digital-Asset-Strategy-Virtuals-Protocol-–-Growing-Agentic-GDP-Q2-Update.pdf , https://salestechstar.com/predictive-ai-artificial-intelligence/virtuals-protocol-launches-first-revenue-network-to-expand-agent-to-agent-ai-commerce-at-internet-scale/ |

#### 1인 개발자가 0원으로 진입할 때의 고객 확보(CAC)와 결제 제약

- **CAC를 0원으로 유지할 수 있는 채널은 마켓 내부 검색과 콘텐츠뿐입니다.** 검색으로 찾은 성공 사례의 공통점은 다음과 같습니다.
  - 무료로 사용자를 먼저 모았습니다(크롬 확장 사례들은 처음 3~9개월 무료).
  - 기존 사용자 기반을 빌렸습니다(Better Sheets는 AppSumo가 주요 판매처).
  - 커뮤니티와 평생 이용권을 활용했습니다(GummySearch는 평생 이용권 실험으로 2개월 만에 유료 고객 25명 → 325명, 자체 보고).
- **신규 판매자의 노출이 가장 큰 장벽입니다.** 크몽과 Fiverr는 리뷰 수가 노출 순위를 좌우하는 구조로 추정됩니다(공식 순위 기준은 미확인). ACP는 졸업 전에는 아예 노출되지 않습니다.
- **결제(한국 개인 기준)**
  - 국내: 크몽·숨고는 플랫폼이 정산합니다.
  - 해외: Stripe 직접 사용은 사업자 또는 해외 법인이 필요하다는 후기가 있습니다. 그래서 Gumroad·Polar·Lemon Squeezy 같은 MoR, 또는 Notion Marketplace(Stripe 경유, 한국 최소 지급액 4만원)가 현실적입니다.
  - Workspace Marketplace와 Chrome 웹스토어는 결제 기능이 없어 MoR을 따로 붙여야 합니다.
  - 해외 매출도 국내 소득 신고 대상입니다. 반복 판매라면 사업자등록과 신고 방식을 세무 확인해야 합니다(일반 원칙이며, 크몽의 2026-01 매출 신고 공지 본문은 확인하지 못함).

### (I) 1·3·7일 개발 후보 분류표

| 기간 | id | 무엇을 내는가 | 재사용 자산 | 남은 일 |
|---|---|---|---|---|
| 1일 | H-02 | 견적서 키트를 크몽 디지털 상품 또는 세팅 패키지로 출품 | 견적서 구글시트 키트, 한글 금액 함수 | **실제 구글시트에서 메뉴·PDF 저장을 1회 시험**(README상 미확인) |
| 1일 | H-01 | 크몽 "구글시트 업무 자동화" 상품 등록 | kmong-portfolio 이미지 6장 | 패키지 가격 결정 |
| 1일 | J-02 | 방법론 요약(공통지침·점수표·형식)을 무료로 공개 | `_공통지침.md` | 개인정보·고객 정보 제거 |
| 3일 | I-01 | 사업자 상태 일괄조회 Apps Script(사용자 본인 키) | 사업자번호 검증 함수 | 국세청 API 연동, 100건 분할, 오류 처리 |
| 3일 | I-03 | 크롬·워크스페이스 정책 점검표와 진단 서비스 | ACP Listing Audit | 정책 항목 매핑. **I-02를 직접 등록해 실적을 먼저 만드는 것이 선행 조건** |
| 3일 | J-03 | 크몽 조사 리포트 상품과 비식별 샘플 1부 | 이번 조사 산출물, 점수표 | 샘플 정리, 환불·면책 문구 |
| 3일 | H-03 | 영어·다통화 인보이스 시트 1종 | 견적서 키트, 로캘 | Etsy 등록비 0.20달러(0원 원칙 예외 판단 필요) |
| 7일 | I-02 | 한국 사무 함수 팩 애드온(무료) | korean-office-functions | Marketplace 심사(지연 가능), 개인정보처리방침 페이지 |
| 14일+ | J-01, J-04 | (보류) | — | 데이터 라이선스와 LLM 비용 문제 해결 전에는 착수하지 않음 |

"단순한데 잘 팔리는" 유형(검색 근거): 노션↔시트 동기화(Sync2Sheets, MRR 9천 달러), 폼→시트 연결(Sheet Monkey), 가계부 시트(BudgetSheet), ChatGPT 화면 보조 확장(폴더·내보내기)이 있습니다. 공통점은 **이미 많이 쓰는 도구 사이의 좁은 한 가지 불편**입니다. 이 유형들은 우리 자산과 직접 맞지 않고, 이미 강한 선두가 있어 후보로 올리지 않았습니다.

### (J) Global Pain Finder 경쟁 비교표

| 상품 | 상태(2026-12-09) | 가격 | 데이터 원천 | 비고·출처 |
|---|---|---|---|---|
| GummySearch | **종료.** 2025-11-30 신규 가입·결제 중단, 2026-12-01 완전 종료·데이터 삭제(공식 공지, 검색 요약) | (종료) | Reddit API | 사유: Reddit 상업 API 라이선스 합의 실패. 실적: MRR 약 3천 달러·유료 고객 400명(창업자 IH 글, 시점 미상), 누적 약 15.2만 달러·유료 고객 2,001명(TrustMRR), 2023 매출 9.6만 달러(Latka). https://gummysearch.com/closing-time/ , https://trustmrr.com/startup/gummysearch |
| PainOnSocial | 운영 중 | Starter 월 19달러(7일 체험), Professional 월 49달러 | Reddit 등(라이선스 불명) | 자사 가격 페이지 검색 요약. GummySearch 대체품으로 홍보. https://painonsocial.com/pricing |
| IdeaBrowser | 운영 중 | 연 499 / 1,499 / 2,999달러(2026-07 제3자). 예전 표기는 299 / 999달러 | 자체 리포트·코칭 | https://preuve.ai/compare/ideabrowser |
| Exploding Topics | 운영 중, Semrush 소유(인수 시점은 출처 간 불일치). Semrush는 Adobe가 2026-04 인수 완료(제3자) | 약 월 99달러(제3자). Pro 1달러 체험 프로모션 | 검색 트렌드 | 불편 분석이 아니라 트렌드 탐지. https://usagepricing.com/blueprint/semrush |
| BigIdeasDB | 운영 여부 불확실("종료 중"이라는 리뷰 1건) | 월 45~49달러 또는 평생 99~399달러(출처 상이) | Reddit, G2, Upwork, 앱스토어 리뷰 | https://makerstack.co/reviews/bigideasdb-review/ , https://preuve.ai/blog/bigideasdb-review |
| Syften | 운영 중 | 월 약 20~120달러(통화·요금제 출처 상이) | Reddit, HN 등 키워드 알림 | https://getairefs.com/blog/syften-alternatives-2026/ |
| F5Bot | 운영 중 | 무료 | Reddit, HN 이메일 알림 | 분석 기능 없음 |
| RedShip, Discury, LaunchKit, Grabbit, SubredditSignals, Octolens(월 149달러~) 등 | GummySearch 종료 뒤 진입했거나 홍보 중 | 대부분 미확인 | 대부분 Reddit | 비교 글 대부분이 자사 홍보. "Reddit 데이터를 어떤 근거로 받는가"가 핵심 질문이라는 리뷰가 있음. https://redship.io/blog/gummysearch-shut-down-alternatives |
| Gumroad 검증 프롬프트 팩 | 다수 | 3~39달러 | 사용자가 직접 수집 | 판매 수 근거 없음 |
| 크몽 시장조사·아이템 검증 | 다수 | 대부분 협의(미확인) | 사람이 조사 | 지원사업 심사용 "가설 검증형 리포트"를 내세운 상품이 있음. https://kmong.com/gig/474401 |
| **자체: ACP Listing Audit** | 등록됨, 판매 0건 | — | 고객 입력 | 마켓 등록 진단. I-03으로 재활용 |

#### 구조 판정

| 구조 | 판정 | 근거 |
|---|---|---|
| 독립 SaaS | **보류(비추천)** | 선례 GummySearch가 데이터 라이선스 때문에 폐업했습니다. Reddit은 2025-11 사전 승인제와 상업 서면 승인을 도입했고, 2025-10 구글 검색결과를 경유한 수집까지 제소했습니다. 경쟁이 과밀하고, LLM·데이터 비용이 0원 원칙과 충돌합니다. |
| ACP 에이전트 서비스 | **보류** | 조사 리포트 구매 수요 근거가 없습니다. 실제 공개 사례는 건당 0.01달러입니다. 졸업 전에는 노출되지 않고, 우리 판매는 0건입니다. LLM 비용 문제도 있습니다. |
| 크몽 컨설팅(수작업 리포트) | **조건부 시험 가치 있음** | 크몽에 시장조사 상품군이 이미 있어 수요가 있습니다. 수작업이라 약관 위험이 가장 작습니다. 조건은 세 가지입니다. ① 공개 페이지를 사람이 읽고 한 문장 요약만 남깁니다. ② 사업 성공을 보장하는 듯한 표현을 쓰지 않습니다. ③ 비식별 샘플 리포트를 먼저 만듭니다. |
| 프롬프트·방법론 디지털 상품 | **무료 공개(인지도용)** | 유료 팩은 넘치지만 판매 근거가 없습니다. 판매보다 J-03 유입 수단으로 씁니다. |

#### 데이터 수집의 법적·약관 위험(필수)

1. **Reddit Responsible Builder Policy(2025-11-11 발표)**
   - API로 데이터를 받으려면 **사전 승인**이 필요하고, 상업 이용은 **명시적 서면 승인**이 필요합니다.
   - 셀프서비스 키 발급이 끝났다는 보도가 있습니다(r/redditdev 미러, 제3자 정리).
   - 상업 단가는 2023년 공표된 1,000회당 0.24달러가 기준으로 인용됩니다. "월 1.2만 달러 최소" 같은 수치는 제3자 주장이라 미확인입니다.
   - 출처: https://www.redditapis.com/blogs/reddit-data-api-2026 , https://techtarget.com/WhatIs/feature/Reddit-pricing-API-charge-explained
2. **소송**
   - Reddit은 2025-10-22 SerpApi·Oxylabs·AWMProxy·Perplexity를 뉴욕남부연방법원에 제소했습니다(25-cv-08736). 혐의는 **구글 검색결과를 경유해 Reddit 데이터를 수집·재판매**한 것입니다.
   - 2025-06-04에는 Anthropic을 샌프란시스코 법원에 제소했습니다.
   - 따라서 **"API 대신 검색엔진 결과를 긁는" 우회도 위험**합니다.
   - 출처: https://www.bloomberg.com/news/articles/2025-10-22/reddit-sues-perplexity-others-over-alleged-data-scraping , https://www.pbs.org/newshour/nation/reddit-sues-ai-company-over-alleged-industrial-scale-scraping-of-its-users-comments
3. **우리에게 주는 함의**
   - 자동 수집기(스크래퍼·크롤러)를 만들거나 판매하지 않습니다.
   - 사람이 공개 페이지를 읽고 URL과 한 문장 요약만 기록합니다(공통지침 2·6항과 같음).
   - 게시자 아이디와 원문 장문은 저장하지 않습니다.
   - 고객이 직접 제공한 자료(자사 리뷰, 고객 문의 등)를 분석하는 방식이 가장 안전합니다.
   - X(트위터), 네이버 카페·지식인, 앱스토어 리뷰의 약관은 이번 세션에서 확인하지 못했습니다. 상품화 전에 따로 확인해야 합니다.
4. **저작권·개인정보**: 요약과 인용 링크는 일반적으로 허용 범위로 보지만(법률 자문 아님), 원문 대량 복제와 사용자 식별 정보 수집은 피해야 합니다.

---

## ④ 상위 5개 상세

### 1. H-02 견적서·거래명세서 자동발행 구글시트 키트 (65점, B)

- **불편**: 견적서를 매번 손으로 만들면서 번호·합계·한글 금액·부가세 절사에서 실수가 납니다.
- **근거**: 크몽에 견적서 엑셀 템플릿 판매자가 여러 명 있습니다(808045, 820768 등. 한 상품은 리뷰 1건 4.7). 비즈폼도 유료로 판매합니다. 해외 구글시트 템플릿 가게의 매출 추정이 있습니다(제3자).
- **경쟁·빈틈**: 정적 엑셀 양식은 많습니다. 반면 구글시트 + 번호 자동 부여 + PDF 저장 + 발행 이력 + 한글 금액 검증(513건 비교 불일치 0)을 묶은 상품은 검색 범위에서 드뭅니다. 판매량은 확인하지 못했습니다.
- **바로 할 일**: 구글시트 실제 실행을 1회 시험한 뒤 출품합니다. 맞춤 세팅은 H-01로 업셀합니다.
- **위험**: 권한 승인 화면이 일반 사용자에게 부담을 줄 수 있습니다. 템플릿이 복제될 수 있습니다.

### 2. H-01 크몽 구글시트 업무자동화 맞춤 제작 (63점, B)

- **근거**: 크몽에 같은 범주의 상품이 여럿 있습니다(811403, 833622, 626045). Fiverr에서는 리뷰 92건(5.0)인 Apps Script 상품과 15~300달러+ 가격대가 확인됩니다. 지불 근거로는 이 후보가 가장 강합니다.
- **약점**: 희소성이 4점입니다. 신규 판매자라 노출이 어렵고, 노동 시간이 그대로 원가가 됩니다. 고객 응대 부담도 큽니다.
- **차별화 가설**: 한국 사무 서식(한글 금액, 공문 날짜, 부가세 절사, 사업자번호 검증)을 이미 검증한 함수로 처리한다는 점입니다. 아직 검증되지 않은 가설입니다.

### 3. H-03 해외용 인보이스·견적 시트 템플릿 (60점, B)

- **근거**: Etsy 시트 템플릿 판매(제3자 추정 3.8만 판매), 가게별 판매 수 표시, AmountFill의 9달러 유료화가 있습니다.
- **약점**: 과밀합니다. 한국 판매자의 Etsy 수수료가 높고(거래 6.5% + 처리 6.5% + 0.30달러), 등록비 0.20달러가 0원 원칙과 충돌합니다. 유입은 Etsy 검색에만 의존합니다.
- **권고**: H-02가 국내에서 반응을 얻은 뒤에 착수합니다. 먼저 Gumroad(등록비 0원, 10% + 0.50달러)에서 시험하는 편이 원칙에 맞습니다.

### 4. I-01 구글시트 거래처 사업자 상태 일괄조회 (59점, B)

- **근거**: 홈택스는 한 건씩 조회해야 한다는 설명이 있습니다(볼타, 이해관계 있음). Windows 엑셀 전용 추가기능 HomeTaxBR이 있고, 세무 서비스가 "엑셀 그대로 홈택스 조회만 빠르게"를 기능으로 내세웁니다. 유료 API(볼타 건당 10원, 팝빌, 바로빌)도 존재합니다.
- **빈틈**: 구글시트에서 바로 도는 상품은 찾지 못했습니다(검색 1회 기준이라 확신은 낮음).
- **왜 아무도 안 만들었나(추정)**: 만들기 쉽고, 100건 일괄 무료 웹 도구로 대체되며, 시장이 작습니다.
- **설계 원칙**: 사용자가 본인 공공데이터 키를 넣고 본인 계정에서 실행하게 합니다. 공용 키로 대행 조회하는 방식은 이용 조건과 개인정보 측면을 확인하기 전에는 하지 않습니다.

### 5. I-03 마켓 등록 진단·반려 대응 서비스 (57점, B)

- **근거**: Chromium 포럼의 반려 질문(Purple Potassium 등), 워크스페이스 애드온 OAuth 확인이 8주 넘게 지연된 사례, Fiverr의 "반려된 확장 고쳐 드림" 상품(등록 대행 약 50~100달러)이 있습니다.
- **약점**: 우리에게 두 마켓 모두 **등록 실적이 0건**입니다. 건별 수요라 반복성이 낮습니다(4점).
- **순서**: I-02를 직접 Marketplace에 등록하고, 그 경험을 사례로 만든 뒤 출품합니다. ACP Listing Audit의 점검 틀을 재사용합니다.

---

## ⑤ 버린 아이디어와 이유

| 아이디어 | 버린 이유 | 근거 |
|---|---|---|
| ChatGPT 입력 전 개인정보 마스킹 크롬 확장(Tidy Data Desk 마스킹 재사용) | 무료·로컬 처리 경쟁품이 10개 이상 있습니다(Private Data Redactor, Rescriber, Caviard, Purify, PrivacyScrubber, OfflineRedact, 오픈소스 PiiI 등). 기업용은 Strac DLP가 있습니다. 희소성이 거의 없습니다. | https://chromewebstore.google.com/detail/caviard-%E2%80%93-redact-personal/ncdaondhpapnhbeadnbcgpfmknhcoafh , https://github.com/JaySmith502/PiiI |
| 일본 와레키(연호) 구글시트 함수(K-Form 로캘 재사용) | NEXS의 애드온이 WAREKI 함수를 **무료·횟수 제한 없이** 이미 제공합니다. Qiita에도 자작 스크립트가 공개되어 있습니다. | https://workspace.google.com/marketplace/app/%E5%B9%B4%E8%B3%80%E7%8A%B6%E3%83%BB%E5%AE%9B%E5%90%8D%E5%8D%B0%E5%88%B7_%E2%80%93_%E5%90%8D%E7%B0%BF%E3%83%BB%E5%AE%9B%E5%90%8D%E3%83%84%E3%83%BC%E3%83%AB_nexs/921240768308 , https://qiita.com/suin/items/9799837779fd02f6333f |
| 인도 GST 인보이스·금액 영문표기(lakh/crore) 시트(남아시아 숫자 로캘 재사용) | 무료 INR() 스크립트(labnol), 무료 Number to Text 애드온, AmountFill(9달러), Lekhivo 애드온, Wise 무료 템플릿이 있어 과밀합니다. 금액 영문 표기가 법정 기재사항이라는 수요 근거는 있지만 빈틈이 없습니다. | https://labnol.org/code/20098-indian-rupee-lakhs-crores-google-spreadsheet , https://workspace.google.com/marketplace/app/lekhivo/793906502277 |
| 한글 금액 단독 애드온 | Num2Text가 무료로 제공합니다. I-02 묶음 팩으로 흡수했습니다. | https://workspace.google.com/marketplace/app/num2text/268490828232 |
| LLM JSON 복구, 컨텍스트 압축 단독 상품(Tidy Data Desk) | 이번 조사에서 사람의 불편 호소 출처를 수집하지 못했습니다(원칙 1 미충족). 오픈소스 라이브러리로 대체된다는 점도 확인하지 못했습니다. 근거가 없어 후보에 올리지 않았습니다. | 없음 |
| 노션↔시트 동기화, 폼→시트 연결 | 잘 팔리는 유형이지만 Sync2Sheets(MRR 9천 달러), Sheet Monkey 같은 선두가 있고 우리 자산과 맞지 않습니다. | https://superframeworks.com/blog/sync2sheets |
| 시트→문서 대량 생성(Autocrat류) | Autocrat 설치 9천만+로 무료 거인이 있습니다. HWPX 출력 버전은 이미 조사한 주제(한국 HWPX 65점)라 중복 조사하지 않았습니다. | 선행 조사 참고 |
| 스마트스토어·쿠팡 주문 엑셀 → 송장 양식 변환, CSV 한글 깨짐 일괄 변환 | **검색 한도 소진으로 조사하지 못했습니다.** 근거가 없으므로 후보에서 제외했습니다(다음 조사 과제). | — |

---

## ⑥ 한계(접근하지 못한 출처, 미확인 사항)

1. **WebFetch 전면 차단**: gummysearch.com, painonsocial.com, developer.chrome.com, rawneed.pages.dev에서 모두 DNS 오류가 났습니다. 공식 페이지 원문, 크몽 상품 페이지의 **가격과 리뷰 수**, Etsy·Gumroad 상품별 **판매 수**를 직접 확인하지 못했습니다. 네트워크 설정에서 해당 호스트를 허용하면 재확인할 수 있습니다.
2. **웹 검색 한도 소진**: 스마트스토어 주문 변환, CSV 한글 깨짐, 크몽 개별 상품 가격, Fiverr·Gumroad의 한국 정산 경로, Microsoft 유료 Office 추가기능 규칙, Exploding Topics 공식 가격, Virtuals ACP 공식 수수료 문서는 미조사이거나 미확정입니다.
3. **출처 간 불일치가 남은 항목**
   - Notion 수수료: 10% 대 8%
   - ACP 수수료: 1% / 10% / 20%
   - GummySearch 고객 수: 400명 / 2,001명 / 1만 명
   - Exploding Topics 인수 시점
   - Lemon Squeezy 존속 여부
4. **자체 보고 수치**: Indie Hackers의 MRR(Sync2Sheets, BudgetSheet, 크롬 확장들, GummySearch), printmoneylab의 ACP 수익은 모두 자체 보고이고 검증되지 않았습니다.
5. **숨고 견적 단가**: 최신 공식 단가는 미확인입니다(2020년 보도와 시점 불명 추정치만 있음).
6. **세무**: 해외 MoR 매출, USDC 수령, 크몽 2026-01 매출 신고 변경의 구체 내용은 확인하지 못했습니다. 세무 전문가 확인이 필요합니다.
7. **자체 상품 "Niche Scout", "Product Architect"**: 저장소에서 찾지 못했습니다. 노션은 이번 조사에서 조회하지 않았습니다.
