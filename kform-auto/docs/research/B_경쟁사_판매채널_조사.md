# K-Form Auto — 경쟁사 및 판매 채널 조사 (Research B)

- 작성 기준일: 2026-12-09
- 목적: 창업자의 "경쟁 제품이 없다"는 가설을 **검증(반증 시도)** 하는 것
- 조사 방법과 한계: 모두 웹 검색(WebSearch)으로 조사했습니다. 이 세션에서는 WebFetch가 막혀 있었습니다(byline.network, developer.hancom.com, apify.com DNS 차단). 그래서 원문 페이지를 직접 열지 못했고, 각 항목은 **검색 결과에 나온 발췌/요약**을 근거로 했습니다. 가격은 공식 페이지 원문으로 재확인해야 합니다.
- 라벨
  - **확인됨**: 공식 페이지나 언론 보도에서 검색 결과로 직접 확인함
  - **추정**: 2차 자료(블로그, 리셀러, 커뮤니티)나 정황으로 판단함
  - **확인 불가**: 공개 정보가 없거나 서로 모순됨

---

## 0. 요약 결론 (먼저 읽기)

1. **"경쟁자 없음" 가설은 기능 단위로 보면 틀렸습니다 (확인됨).** 4개 기능 축마다 이미 무료이거나 저렴한 대체재가 있습니다.
   - **HWP→HWPX 변환**: 한컴이 공공기관용 전용 일괄 변환기를 공급하고, 2026-11 업데이트로 한글 기본 저장 형식을 HWPX로 바꿨습니다. 무료 브라우저 변환기(seoulstart.com, 폴더 일괄 변환과 점검 리포트 제공)와 오픈소스(kordoc, rhwp/HOP)도 있습니다. **단독 상품으로는 이미 범용품(commodity)이 됐습니다.**
   - **기존 HWP/HWPX 양식 자동 채움**: kordoc(`kordoc fill`, MCP 도구 15개), hwpx-skill(서식 보존형 필드 채우기), claw-hwp, HWP.works(Apify 유료 API와 MCP, 템플릿 채우기), n8n-nodes-hwpx(플레이스홀더 치환), 한컴 HWP SDK(한글 설치 없이 hwp/hwpx 처리, 함수 약 1,000개), 크몽 외주가 있습니다.
   - **시트 행 → 문서 대량 생성**: 영문 시장에는 Autocrat(설치 9천만~1.27억+), Form Publisher, Document Studio, Portant가 있지만 **HWP/HWPX 출력은 없습니다 (확인 불가 → 사실상 없음으로 추정).** 국내는 한/글 자체 메일머지 기능과 크몽 외주가 대체재입니다.
   - **AI 에이전트용 API/MCP**: 오픈소스 MCP가 다수 있습니다(hwpx-mcp-server, hwp-mcp, kordoc, On 문서 등). 유료 호스팅형으로는 HWP.works($0.001/call)가 있고, 한컴 Data Loader API(읽기/구조화 전용)도 있습니다. 폴라리스오피스는 2026-10에 "API·MCP 기반 에이전트 친화 SaaS" 전략을 발표했습니다.
2. **다만 "상용 수준의 통합 제품"은 비어 있습니다 (추정).** 아래 다섯 가지를 한 번에 하는 **호스팅형 상용 SaaS는 검색되지 않았습니다**.
   - 임의의 기존 한국 서식(표 셀, 반복 행, 도장)을 **레이아웃을 깨지 않고** 채움
   - 구글 시트/엑셀 행 단위로 **HWPX 또는 PDF를 대량 생성**
   - **결과물 검증**: 한/글에서 "손상/변조" 경고 없이 열리는지 확인
   - **원격 MCP(OAuth)와 디렉터리 등재**
   - **한국식 B2B 과금**(세금계산서, 조달)
   - 현재 시장은 오픈소스(개발자용, 무보증), 한컴(대형/공공, SDK는 견적형), 외주(일회성)로 쪼개져 있습니다.
3. **가장 큰 위협은 한컴 자체입니다 (추정).** 한컴은 한컴어시스턴트(유료 구독), 한컴독스 AI, Data Loader API, HWP SDK, LG 엑사원 연계 "문서 작성 에이전트"(2026-05 보도), "에이전틱 OS"를 갖고 있습니다. 같은 영역으로 들어올 자산과 유통망(행안부 70만 공무원 대상 사업)이 모두 있습니다.
4. **"ACP 마켓"은 실체가 불분명합니다.**
   - 가장 유력한 해석은 OpenAI·Stripe의 **Agentic Commerce Protocol**입니다. 그런데 이 프로토콜의 대표 기능인 Instant Checkout은 **2026-03에 중단**됐고(확인됨), 결제는 판매자 앱/사이트로 넘어갔습니다. 실물 상품 중심이라 API/SaaS 판매 채널로는 부적합합니다.
   - IBM의 Agent Communication Protocol은 2025-08 A2A로 흡수됐습니다(확인됨).
   - Zed의 Agent Client Protocol "ACP Registry"(2026-01)는 **코딩 에이전트 목록**이라 이 제품과 맞지 않습니다(확인됨).
   - → **창업자가 말한 "ACP 마켓"이 무엇인지 반드시 확인해야 합니다.** 실제 AI 에이전트 유통 채널은 Claude 커넥터 디렉터리, ChatGPT 앱 디렉터리, MCP 레지스트리, Apify입니다.

---

## 1. 한컴(한글과컴퓨터)

| 항목 | 내용 | 가격 | 라벨 | 출처(날짜) |
|---|---|---|---|---|
| 한컴오피스 2024 가정·학생용(영구) | Windows 영구 라이선스 | 정가 99,000원 (판매처 94,900원) | 확인됨(리셀러 표기) | https://www.e-himart.co.kr/app/goods/goodsDetail?goodsNo=0027812908 / https://www.mt.co.kr/stock/2024/10/07/2024100709389613610 (2024-10) / https://www.asiae.co.kr/en/article/2026042218032724007 (2026-04-22, "개인용 99,000원") |
| 한컴오피스 기업용(영구) | 한/글 단품, 한컴오피스 패키지 | 한/글 기업용 약 423,000~457,600원, 한컴오피스 기업용 528,000~566,500원 (판매처별 상이) | 추정(리셀러/블로그) | https://pickle.plus/blog/hancom-office-prices-subscription (2026) / compuzone 상품 페이지 |
| 한컴독스(구독) | 최신 한컴오피스 설치형 + 웹오피스 + 클라우드, 최대 5대 | 개인 월 6,900원(월간) / 12개월 약정 월 4,084원. 기업 1인 월 10,900원 / 약정 월 8,250원 (2022 출시 당시 기업 연 99,000원 보도) | 추정(리셀러 블로그), 기업 2022 가격은 확인됨(보도) | https://pickle.plus/blog/hancom-office-prices-subscription / https://v.daum.net/v/20220928161201537 (2022-09-28) |
| 한컴독스 AI | 유료 구독자에게 월 3,000 AI 크레딧, 기능별 차감 | 구독에 포함 | 확인됨 | https://www.cio.com/article/3542389/ (2024-09~10) |
| 한컴어시스턴트 | AI 문서 작성 도구. 초안·요약·교정은 무료. 유료는 고급 기능(에이전트 연동, 파일 탐색, 노션 연동, "사용자 맞춤 AI 서식 문서 제작") | 출시 프로모션 월 5,500원 / 연 54,000원(~2025-12-31). 현재 정가는 확인 불가 | 확인됨(프로모션), 현재가 확인 불가 | https://byline.network/2025/09/9253/ (2025-09-25), https://newstomato.com/ReadNews.aspx?no=1276327 |
| 행안부 공급 | 한컴어시스턴트·웹오피스를 2026년부터 전 부처로 확대, 약 70만 공무원 대상 | 조달 계약(비공개) | 확인됨 | https://www.ddaily.co.kr/page/view/2025051309515830201 (2025-05-13) |
| **"양식 자동 채우기" 기능** | 한컴 제품 중 "엑셀/시트 행 → 기존 서식 자동 채움 대량 생성"을 AI 기능으로 내세운 공식 자료는 검색되지 않음. 엑사원 연계 문서작성 에이전트가 "양식을 적용해 초안 생성"(2026-05 보도) | — | 확인 불가(기능 없음을 확인한 것은 아님) | https://v.daum.net/v/20260522105700572 (2026-05-22) |
| 한/글 메일머지(내장) | 한/글 자체 "메일 머지" 기능으로 데이터 파일(엑셀 등) 기반 반복 문서 생성 가능 | 한/글 라이선스에 포함 | 추정(널리 알려진 기능이나 이번 검색으로 공식 문서 미확보) | — |
| HWP SDK | 한/글 설치 없이 hwp/hwpx 처리하는 라이브러리, 함수 약 1,000개 | 비공개(구매 문의) | 확인됨(기능), 가격 확인 불가 | https://hancom.com/en/product/sdk/hwpSdk / https://sdk.hancom.com/en |
| Hancom Office SDK | 자체 오피스 SW를 만들 수 있는 UX 프레임워크 | 비공개 | 확인됨(기능) | https://www.hancom.com/en/product/sdk/officeSdk |
| DocsConverter | 개발자센터 문서변환 API(파라미터 문서 존재) | 비공개 | 확인됨(존재), 가격·HWPX 출력 확인 불가 | https://developer.hancom.com/docsconverter/guide/api/parameter |
| Data Loader (SaaS API) | HWP/HWPX/PDF → AI용 구조화 JSON. 읽기/추출 전용이며 생성·채움 기능 아님 | 페이지당 10크레딧, 크레딧 단가 비공개. 초당 20건 | 확인됨(구조), 단가 확인 불가 | https://blog.hancom.com/en/?p=1287 / https://www.hancom.com/en/ai/products/dataloader |
| HWP 자동화(OLE/HwpCtrl/HAction) | Windows와 한/글 설치가 전제인 COM 자동화. Python 래퍼 pyhwpx가 대표적 | 한/글 라이선스 필요 | 확인됨(pyhwpx 존재) | https://github.com/martiniifun/pyhwpx |
| 공공 HWPX 전환 | 2026-11-24 발표: 한글 2018~2024와 최신 버전 업데이트로 기본 저장을 HWPX로 전환(11-26까지). 기존 HWP는 **전용 변환기로 일괄 변환** | 변환기 가격 비공개 | 확인됨 | https://byline.network/2026/11/24-652/ / https://www.mt.co.kr/en/tech/2026/11/24/2026112409153573625 (2026-11-24) |
| 한컴 무료 변환기 | 한 번에 최대 30개 파일 일괄 변환 | 무료 | 추정(한컴 블로그 언급을 검색 요약으로 확인) | https://blog.hancom.com/en/?p=1184 |
| 정책 배경 | 온나라 HWP 첨부 제한(2026-05-18~), 공직자통합메일 HWPX 외 첨부 차단(2026-10~) | — | 확인됨 | https://news.mtn.co.kr/news-detail/2026042407250110165 / https://www.koreatimes.co.kr/southkorea/20260426/govt-to-phase-out-hwp-file-format-for-ai-compatibility (2026-04) |

**시사점**: "HWP→HWPX 변환"은 정부 정책 때문에 **한컴이 무료 또는 번들로 해결하는 방향**으로 가고 있습니다(확인됨). 이 기능을 주력 유료 상품으로 삼으면 시장이 빠르게 사라질 위험이 큽니다(추정).

---

## 2. 기타 국내 문서 자동화와 HWP 관련 서비스

### 2-1. 오피스/뷰어/변환

| 제품 | HWP/HWPX | 주요 내용 | 가격 | 라벨 | 출처 |
|---|---|---|---|---|---|
| 폴라리스오피스 | HWP 편집(Mac은 제한) | 구독형/평생형/무료웹(광고). 2026-10 "API·MCP 기반 에이전트 친화 SaaS" 전략 발표 | Pro 월 4,025원(리셀러), API 가격 비공개 | 추정(가격), 확인됨(전략 보도) | https://www.polarisoffice.com/pcpricing / https://pickle.plus/blog/polaris-office-pricing-discount / https://www.mt.co.kr/stock/2026/10/02/2026100210299651010 (2026-10-02) |
| 사이냅소프트 | HWP~HWPX 뷰어(공공 60곳 이상), Google Workspace용 뷰어 | NIPA 2026 SaaS 사업화 지원 선정. 문서를 AI 데이터로 바꾸는 SaaS("문서 데이터 파운드리") 개발. 채움/생성보다 데이터화에 초점 | 비공개 | 확인됨 | https://www.synapsoft.co.kr/blog/39407/ / https://workspace.google.com/marketplace/app/synap_document_viewer/451168936263 / https://byline.network/2023/02/0207_02/ |
| 이파피루스 PyMuPDF Pro(→Office) | HWP·HWPX·PDF 통합 처리 | AI 전처리(JSON/Markdown/LlamaIndex) | 60일 무료 라이선스, 이후 비공개 | 확인됨 | https://www.ddaily.co.kr/page/view/2026060917322911791 (2026-06-09) |
| Libero AI | HWP/HWPX → Markdown, API | 하루 50건 무료(파일럿). OCR 한도와 같은 조건인지는 불명확 | 확인 불가(현재 조건) | 추정 | https://seenthis.kr/newspageeng/4540 (2025-12) |
| seoulstart.com | **HWP→HWPX 무료 브라우저 변환**, 폴더 일괄 마이그레이션 + 점검 리포트, HWP↔Word | 로컬 처리, 가입·워터마크·수량 제한 없음 | 무료 | 확인됨(사이트 표기) | https://seoulstart.com/tools/hwp-to-hwpx / https://seoulstart.com/hwpx-migration |
| CloudConvert | HWP 입력 → DOCX/PDF/PNG/JPG/ODT/XPS. HWPX 출력은 확인 안 됨 | 하루 25건 무료, 패키지/구독 $8~ | 확인됨(포맷), 가격 추정 | https://cloudconvert.com/hwp-converter / https://cloudconvert.com/pricing |
| Apify `minji_k/hwp-converter` | HWP/HWPX → PDF/DOCX (LibreOffice + H2Orestart) | $30 / 1,000건 | 확인됨(리스팅) | https://apify.com/minji_k/hwp-converter |
| rhwp / HOP (오픈소스) | Rust+WASM HWP/HWPX 뷰어·에디터(MIT), 크롬 확장, 데스크톱 HOP | 무료. HWPX 저장은 베타이며 서식 깨짐 후기 있음 | 확인됨 | https://github.com/edwardkim/rhwp / https://www.asiae.co.kr/en/article/2026042218032724007 (2026-04-22) |
| ChatGPT | HWP/HWPX **업로드·분석 지원**(2026-04-17). 생성은 공식 미지원이며 생성 파일에 손상 경고 사례 있음 | 구독 | 확인됨(읽기), 추정(생성 불안정) | https://www.digitaltoday.co.kr/en/view/48891/openai-chatgpt-supports-hancom-hwp-hwpx-documents / https://tilnote.io/pages/6b089b0becf888b4dae110a9 |
| 뤼튼·클로바X | HWP 생성/내보내기 근거 없음 | — | 확인 불가 | — |

### 2-2. 양식 채움 / HWPX 생성 (직접 경쟁, 대부분 오픈소스)

| 제품 | 형태 | 채움 | 대량 | API/MCP | HWP 바이너리 | 라벨 | 출처 |
|---|---|---|---|---|---|---|---|
| **kordoc** (chrisryugj, 현직 공무원 개발) | npm 라이브러리 + CLI + MCP + Claude 플러그인 | `kordoc fill 신청서.hwpx -f '성명=홍길동'`, 양식 필드 추출, 도장 날인, 서식 보존 셀 교체 | CLI 스크립트로 가능 | MCP 도구 15개 | HWP 3.x/5.x 읽기, 쓰기는 HWPX 중심 | 확인됨(최신 배포 2026-12-06 표기) | https://github.com/chrisryugj/kordoc / https://discuss.pytorch.kr/t/kordoc-hwp-pdf-mcp/11342 |
| **HWP.works** | Apify 호스팅 유료 API + MCP(Streamable HTTP, 도구 14개) | 템플릿 채우기, 문단 편집, 비교 | 가능 | O | Windows/한/글 불필요. HWPX는 "coming"(리스팅 기준) | 확인됨(리스팅) | https://apify.com/lurid_alley/hwp-works ($0.01/실행 + $0.001/호출) |
| hwpx-mcp-server (airmang) | PyPI, python-hwpx 기반 | HWPX 편집·검색 | — | MCP | .hwp 편집 불가 | 확인됨 | https://pypi.org/project/hwpx-mcp-server/ |
| hwp-mcp (treesoop) | PyPI/GitHub | replace_hwp_text, create_hwpx_document | — | MCP | HWP 쓰기 제한적 | 확인됨 | https://github.com/treesoop/hwp-mcp |
| HWP-MCP (jkf87) | Windows COM으로 한/글 제어 | 템플릿 기반 생성, 일괄 작업 | O | MCP | Windows+한/글 필요 | 확인됨 | https://mcpservers.org/servers/jkf87/hwp-mcp |
| hwpx-skill (jkf87) | AI 에이전트 스킬 | 행안부 기안문 생성, 양식 복제, **서식 보존형 필드 채우기** | — | 스킬 | HWPX | 확인됨 | https://github.com/jkf87/hwpx-skill |
| claw-hwp | Claude/Codex 스킬(MIT) | 엑셀·PDF 데이터를 한글 서식 칸에 채움 | — | 스킬 | .hwp/.hwpx | 확인됨 | https://github.com/DoHyun468/claw-hwp |
| On 문서 | MCP 서버 + 웹 편집기 | 공문서 생성, 결재 전 점검 | — | MCP | HWP·HWPX | 확인됨(소개글) | https://discuss.pytorch.kr/t/on-hwp-hwpx-mcp/12760 |
| n8n-nodes-hwpx | n8n 커뮤니티 노드 v0.1.4(MIT) | 생성, 플레이스홀더 치환, 검증, 변환 | 워크플로우로 가능 | AI Agent 도구 | HWPX | 확인됨 | https://www.pkgstats.com/pkg:n8n-nodes-hwpx |
| Make HWP 모듈 | — | — | — | — | — | 확인 불가(없음으로 추정) | — |
| document-adapter (PyPI) | DOCX/PPTX/HWPX/XLSX 템플릿 편집 + MCP | 템플릿 편집 | — | MCP + Claude tool-use | HWPX | 확인됨 | https://pypi.org/project/document-adapter/0.18.1/ |
| AI 서류 깔끔정리 (danbi2071) | 웹 | 빈 .hwpx 양식에 정보·서명 넣기 | — | — | .hwp 불가 | 확인됨 | https://github.com/danbi2071/danbi2071.github.io |
| 크몽 외주 | 사람 서비스 | 엑셀 명단 → 공문·증명서·계약서·상장 대량 HWPX/PDF | O | — | 한/글 미설치 PC 처리 주장 | 확인됨(판매 페이지) | https://kmong.com/gig/804661 / https://kmong.com/gig/661636 / https://kmong.com/gig/870944 |
| 위커밋 "젠닥(Gendoc)" | 문서 작성·심사 AI Copilot SaaS(기업·공공·전문직), 앤틀러·더벤처스 투자 | 구조화 문서 자동완성 | ? | ? | HWP 지원 여부 확인 불가 | 추정 | https://magazine.hankyung.com/job-joy/article/202511056567d (2025-11) |

### 2-3. 견적서·거래명세서·증명서 (업무 SaaS 쪽 대체재)

| 제품 | 내용 | HWP | 가격 | 라벨 | 출처 |
|---|---|---|---|---|---|
| 이카운트 ERP | 견적서/거래명세서 출력은 ERP 기본 기능 | 출력 포맷은 HWP 아님(추정) | 확인 불가(이번 검색) | 확인 불가 | — |
| 얼마에요(아이퀘스트) | 견적/발주서 출력 설정, 더존 양식 전송 | HWP 아님(추정) | 확인 불가 | 추정 | https://blog.iquest.co.kr/entry/기능업데이트-1 |
| 위하고/자비스/세모장부/캐시노트 | 견적서·거래명세서 발행 기능은 검색으로 확인 안 됨 | — | — | 확인 불가 | https://apps.apple.com/us/app/-/id1470013890 |
| 견적왕(앱) | 견적서·거래명세서·영수증·발주서 작성 | HWP 아님(추정) | 확인 불가 | 확인됨(기능) | https://apps.apple.com/kr/app/id6472875718 |
| 네이버웍스 | 모바일 견적서 작성(재무 상품 신청 시) | — | — | 확인됨 | https://help.worksmobile.com/ko/admin-guides/manage-service/sales/mobile-sales/write-estimate/ |
| 비즈폼 | 견적서/거래명세서 엑셀 템플릿 판매, "비즈폼 AI" | HWP/엑셀 양식 판매 | 건별/회원제 | 확인됨 | https://www.bizforms.co.kr/form/excel/generalaffairs/30000562 |
| 모두싸인 | 템플릿 + **엑셀 업로드 대량전송**(TEAM PRO 이상) | PDF 중심 | TEAM 연 382,800원, 추가 1건 1,900원 | 확인됨 | https://docs.channel.io/modusign_faq/ko/articles/b4c43f2c-대량전송이란 / https://docs.channel.io/modusign_faq/ko/articles/8a0f022c-요금제-안내 |
| 이폼사인 | 전자계약 | — | 확인 불가 | 확인 불가 | — |
| 시프티 / 플렉스 | 증명서 발급 요청 워크플로우, 발급 내역 | HWP 아님(추정) | 비공개 | 확인됨(기능 일부) | https://shiftee.io/ko/help/article/customRequestUseCaseDocumentation |

**시사점**: SMB의 견적서·거래명세서는 **엑셀, ERP, PDF가 주류**입니다(추정). HWP 수요가 가장 강한 곳은 **공공, 교육, 공공 지원사업 신청서, 공문, 협회·단체**입니다(추정). 거래명세서·견적서를 대표 사례로 내세우면 고객이 "ERP 쓰면 되는데?"라고 반응할 위험이 있습니다.

---

## 3. Google Workspace Marketplace 문서 생성 애드온

| 애드온 | 기능 | 가격 | 설치 수 | HWP/HWPX | 라벨 | 출처 |
|---|---|---|---|---|---|---|
| Autocrat (New Visions Cloudlab) | 시트 → Docs/PDF 병합 | 무료(가격 미공개) | 90M+ ~ 127M+ | 미지원(추정) | 확인됨(설치수 스니펫) | https://www.g2.com/products/autocrat/pricing / Marketplace 스니펫 |
| Form Publisher (Talarian) | Forms/Sheets → 문서·PDF | 무료 월 20건, 유료 ~$590/년(추정 범위) | 26M+ ~ 59M+ (스니펫 상이) | 미지원(추정) | 추정(가격) | https://workspace.google.com/marketplace/app/form_publisher/827172627657 / https://www.jotform.com/google-forms/form-publisher-pricing/ |
| Document Studio (Digital Inspiration) | 시트/폼 → 문서·PDF·메일 | Starter $49.95/년, Pro 가격 미확인 | 6M+ | 미지원(추정) | 확인됨(Starter) | https://digitalinspiration.com/docs/document-studio/pricing |
| Portant | Docs/Slides 데이터 병합 + 전자서명 | Free / Team $30/월 / Pro $42~49/사용자/월(출처 상이) | 확인 불가 | 미지원(추정) | 추정 | https://pricingsaas.com/companies/portant / https://www.g2.com/products/portant/pricing |
| YAMM | Gmail 메일머지 | Free(20~50명/일), Personal $25/년, Pro $50/년(2024 기준). 2026-05 기준 영업 문의형이라는 자료도 있음 | 확인 불가 | 해당 없음 | 확인 불가(모순) | https://g2.com/products/yet-another-mail-merge-yamm/pricing / https://www.xpay.sh/saas-pricing/yet-another-mail-merge/ |
| DocuMerge, Formmule, Doc Appender, DataToDoc, DocForge 등 | 유사 병합 | 다양 | — | HWP 언급 없음 | 확인 불가 | https://workspace.google.com/marketplace/app/doc_appender/96438787371 |
| Synap Document Viewer | HWP/HWPX **보기** | — | — | 보기만 | 확인됨 | https://workspace.google.com/marketplace/app/synap_document_viewer/451168936263 |

→ **"시트 → HWPX 대량 생성" 애드온은 검색되지 않았습니다**(확인 불가, 부재로 추정). 이 부분이 가장 뚜렷한 빈자리입니다. 다만 Apps Script나 Python으로 직접 만드는 것도 기술적으로 쉽습니다(진입장벽 낮음, 추정).

### Marketplace 등재 요건

| 항목 | 내용 | 라벨 | 출처 |
|---|---|---|---|
| 앱 심사 | 보통 "며칠". 반려 시 문서 받고 재제출. 2025-07부터 게시 후 이름·설명·통합 변경도 수동 재심사 | 확인됨 | https://developers.google.com/workspace/marketplace/about-app-review?hl=ko / https://developers.google.com/workspace/marketplace/release-notes |
| OAuth 검증 | 민감 스코프 3~5영업일. 제한(restricted) 스코프는 추가 시간과 보안평가 필요. 앱 심사와 병행 가능. 8주 이상 지연 사례 있음 | 확인됨(공식), 지연 사례는 일화 | https://discuss.google.dev/t/oauth-verification-for-workspace-add-on-stuck-for-8-weeks-client-critical/318451 |
| CASA 보안평가 | Drive 전체 접근 등 restricted 스코프에 필요. 평가기관 수수료 **$500~$4,500**. Tier2 2~3주, Tier3 4~6주. **12개월마다 재평가**. Tier2 셀프스캔 폐지(2024) | 확인됨(공식 범위) | https://developers.google.com/identity/protocols/oauth2/production-readiness/restricted-scope-verification / https://groups.google.com/g/google-apps-script-community/c/XgsHT2Fr7u8 |
| 우회 | `drive.file` 같은 좁은 스코프(사용자가 고른 파일만)를 쓰면 restricted 검증을 피할 수 있음 | 추정(설계 권고) | — |
| 결제 | Google은 결제를 처리하지 않음. 개발자가 결제대행사(Payment Processor)로 직접 과금하고 세금도 직접 처리. licenseNotification API는 2026-01-08 폐기 | 확인됨 | https://workspace.google.com/terms/marketplace/devtos / https://developers.google.com/workspace/marketplace/release-notes |

---

## 4. "ACP 마켓"과 AI 에이전트/API 마켓플레이스

### 4-1. "ACP" 후보 해석

| 후보 | 상태(2026-12 기준) | 판매자 등록 | 수수료 | 디지털/API 상품 | 한국 판매자 | 라벨 | 출처 |
|---|---|---|---|---|---|---|---|
| **Agentic Commerce Protocol** (OpenAI + Stripe, 2025-09) | 프로토콜은 유지. **Instant Checkout은 2026-03-05 중단 발표**. 결제는 판매자 사이트나 ChatGPT 앱으로 이관. 실제 가동 판매자는 12~30곳 수준이었다는 보도 | Stripe/Shopify 등 연동 또는 ChatGPT 앱 개발 | 출시 당시 "건당 비공개 수수료" | 스펙상 디지털·구독도 지원하나 실제 운영은 실물 중심 | 출시 당시 미국 판매자만 | 확인됨 | https://stripe.com/newsroom/news/stripe-openai-instant-checkout / https://www.digitalcommerce360.com/2026/03/06/openai-shifts-checkout-plans-agentic-commerce-strategy/ / https://www.forrester.com/blogs/what-it-means-that-the-leader-in-agentic-commerce-just-pulled-back |
| Agent Communication Protocol (IBM/BeeAI) | **2025-08 A2A(리눅스재단)로 합류, 개발 중단**. 마켓 아님 | — | — | — | — | 확인됨 | https://research.ibm.com/projects/agent-communication-protocol / https://lfaidata.foundation/?p=7689 |
| Agent Client Protocol (Zed/JetBrains) "ACP Registry" | 2026-01-28 출시. **코딩 에이전트**(Claude Code, Codex CLI, Gemini CLI 등)를 IDE에 붙이는 레지스트리. GitHub PR로 등재, 무료, 결제 없음 | PR 제출 | 없음 | 문서 서비스는 해당 없음 | 무관 | 확인됨 | https://zed.dev/blog/acp-registry / https://heise.de/-11160709 |
| 한국의 "ACP 마켓"이라는 별도 플랫폼 | 검색되지 않음 | — | — | — | — | 확인 불가 | — |

**판단(추정)**: 창업자가 "ACP 마켓"이라고 한 것은 (a) OpenAI 에이전틱 커머스(ChatGPT 내 판매)이거나, (b) "에이전트용 마켓" 전반을 뭉뚱그린 표현일 가능성이 큽니다. (a)는 디지털/API 판매 채널로서 사실상 작동하지 않습니다. **용어를 창업자와 반드시 맞춰야 합니다.**

### 4-2. AI 에이전트 / API 유통 채널

| 채널 | 등재 방식/조건 | 결제·수수료 | 디지털/SaaS 과금 | 한국 판매자 | 라벨 | 출처 |
|---|---|---|---|---|---|---|
| **Claude 커넥터 디렉터리** | claude.ai/directory/manage에서 "MCP connector" 제출(유료 플랜 계정). 원격 MCP, OAuth 2.0, 모든 도구에 title + readOnlyHint/destructiveHint 주석. 자동 정책 스캔 후 기본 "커뮤니티 커넥터"로 등재. SLA 없음 | 수수료 없음(결제 기능 없음, 과금은 자체) | 자체 계정·API키 과금 가능(추정) | 가능(추정) | 확인됨(절차) | https://claude.com/docs/connectors/building/submission / https://claude.com/docs/connectors/building/review-criteria |
| **ChatGPT 앱 디렉터리** (Apps SDK, MCP 기반) | 2025-12-17 제출 개시, 심사 후 2026 초부터 노출 | — | **2026-01 기준 디지털 상품·구독·크레딧 판매 금지(프리미엄 업셀 포함)**. 실물만 외부 결제 허용. 이후 변경 여부 확인 불가 | 확인 불가 | 확인됨(2026-01 기준) | https://openai.com/index/developers-can-now-submit-apps-to-chatgpt/ / https://community.openai.com/t/chatgpt-app-monetization-apps-sdk/1372343 |
| 공식 MCP Registry | `server.json` + `mcp-publisher` CLI. 메타데이터만 보관(패키지는 npm/PyPI 등). 네임스페이스 소유 검증(GitHub `io.github.<user>/*` 또는 DNS TXT). 사람 심사 없음 | 무료 | 해당 없음 | 가능 | 확인됨 | https://modelcontextprotocol.io/registry/about / https://blog.modelcontextprotocol.io/posts/2025-09-08-mcp-registry-preview/ |
| Smithery | 레지스트리 + 호스팅(배포 탭). STDIO는 HTTP로 감싸 호스팅. Free/Pro/Enterprise. 2026-01-14 호스팅 정책 변경 공지(내용 미확인) | 확인 불가 | 확인 불가 | 가능(추정) | 추정 | https://smithery.ai/docs/build/deployments / https://smithery.ai/blog/updates-to-our-hosting-plan |
| mcp.so / glama / lobehub 등 | 디렉터리(제출형) | 무료 | — | 가능 | 추정 | https://glama.ai/mcp/servers/fmk4n2bpg9 |
| **Apify Store** | Actor 게시, KYC 필수. MCP 엔드포인트 제공. 이미 HWP 변환기·HWP.works가 입점 | **수수료 20%**(대여형) / 이벤트·결과당 과금형은 플랫폼 비용 차감 후 이익의 20%. 매월 11일 정산, PayPal/Wise 최소 $20 | 가능(종량제) | 가능(KYC) | 확인됨 | https://docs.apify.com/platform/actors/publishing/monetize / https://help.apify.com/en/articles/8684010-how-does-actor-monetization-work |
| RapidAPI (현 Rapid, Nokia 인수) | API Hub 등록 | **25%**(2025-11-15부터, 이전 20%), PayPal 정산 수수료 별도, 7일 전 통지로 요율 변경 가능 | 가능 | 가능(PayPal) | 확인됨 | https://docs.rapidapi.com/docs/payouts-and-finance / https://geekflare.com/guides/sell-apis/ |
| AWS Marketplace | SaaS 공개 오퍼 **3%**, 비공개 오퍼 3%/2%/1.5%(TCV 구간별). 한국 구매자는 +1% 지역 수수료(2025-04-01~). AWS Korea가 한국 구매 운영자이고 한국 ISV 판매 가능, KYC 필요 | 3%(+1%) | 가능 | 가능(2025-04~) | 확인됨 | https://docs.aws.amazon.com/marketplace/latest/userguide/listing-fees.html / https://aws.amazon.com/about-aws/whats-new/2025/04/aws-automates-vat-korean-won-south-korea-marketplace |
| x402 / 에이전트 결제 | 호출당 결제("payment required" → 결제 → 응답) 개념. 블로그 수준 | — | — | — | 추정 | https://dev.to/kirothebot/the-paid-mcp-server-wave-why-x402-is-the-missing-money-layer-ja4 |

참고: MCP 생태계에는 서버가 수천~1만5천 개 있지만 "대부분 수익 없음"이라는 실무자 글이 다수입니다(추정, 자가홍보성 글).

---

## 5. 국내 판매 채널

| 채널 | 입점 조건 | 결제 | 수수료 | 고객층 | 등록 방식 | 홍보 | 라벨 | 출처 |
|---|---|---|---|---|---|---|---|---|
| **크몽** | 전문가 등록(사업자/개인) | 크몽 에스크로 | 판매자: 거래액 구간별 **15%(~50만) / 8%(~200만) / 3%(200만 초과)** + 결제망 이용료 + VAT(블로그 정리). 구매자 수수료 3.5~4.5%(자료 상이). 2026-10 전문가 멤버십 2배 인상 보도 | 소상공인, 개인, 소기업. "엑셀→한글 대량 생성" 외주 수요가 이미 존재 | 서비스(긱) 등록 | 플랫폼 광고, 멤버십 | 추정(요율), 확인됨(정책 구조, 수요) | https://wikidocs.net/blog/@knarchive/26221/ / https://kmong.com/support/expert-center/posts/751 / https://biz.sbs.co.kr/amp/article/20000342955 (2026-10-29) |
| 숨고 | 고수 등록 | 고객 직거래 | 견적 발송 시 크레딧 차감(단가 비공개). 멤버십 인상 보도 | 생활서비스 중심. IT 외주는 부차적 | 요청 → 견적 | 견적 경쟁 | 확인 불가(단가) | https://biz.sbs.co.kr/amp/article/20000342955 |
| 탈잉 | 튜터 등록 | 플랫폼 결제 | 확인 불가 | 강의(교육) 고객 → "HWP 자동화 강의"로 우회 판매 가능 | 강의 등록 | — | 확인 불가 | — |
| 네이버 스마트스토어 | 사업자 | 네이버페이 | 2025-06-02부터 판매수수료 **2.73%**(마케팅 링크 유입 시 0.91%) + 네이버페이 주문관리수수료(별도, 2025-10 인하설) | 대중 소비자 | 상품 등록 | 검색, 마케팅 링크 | 확인됨(판매수수료), 디지털 SW/이용권 판매 가능 여부는 확인 불가 | https://www.windly.cc/blog/windly-cc-blog-2025-naver-smartstore-fee-update-summary / https://byline.network/2025/03/04_naver |
| **조달청 디지털서비스몰** | 디지털서비스 심사 후 카탈로그계약. GS인증 등이 유리. 2025-12-22 카탈로그계약 특수조건 개정, 2026-10-14 상용SW 다수공급자계약 규정 개정 | 조달 대금 | 플랫폼 수수료(조달수수료) 확인 불가 | **공공기관(HWPX 전환 수요의 핵심)**. 공공 SaaS 계약 2026 1Q 49.3억원(+116%) | 디지털서비스 이용지원시스템 신청 | 조달총판 협력 | 확인됨(제도·시장), 절차 세부는 확인 불가 | https://www.pps.go.kr/kor/bbs/list.do?key=00638 / https://www.ddaily.co.kr/page/view/2026051608494544776 (2026-05-16) |
| 바우처(공급기업 등록) | NIPA 등 공고별 공급기업 선정 | 정부 보조 + 자부담 | — | 중소기업 수요처 | 공급기업 신청 | 바우처 풀 노출 | 확인됨(2026 사업 존재). AI 바우처 최대 2억, AI통합(클라우드) 바우처 최대 80%(6,910만), SaaS 개발환경 1,000만. 2026년 공고는 대부분 마감, 2027 공고 대기 | https://www.venturesquare.net/1075477/ / https://www.venturesquare.net/announcement/1041059 |
| 한컴 애드온 마켓 | addons.hancom.com 존재 | — | 확인 불가 | 한/글 사용자 | 확인 불가 | — | 확인 불가 | https://addons.hancom.com/en |

### 결제 수단

| 수단 | 조건 | 수수료 | 라벨 | 출처 |
|---|---|---|---|---|
| 토스페이먼츠 | 국내 사업자 | 카드 일반 **3.4%**, 가입비 22만원(1회), 연관리비 11만원(계약별 상이). 신규 사업자는 첫 신고 전 일반 가맹점 요율. 2026 하반기 영중소 우대 신용 0.4~1.45% | 확인됨(공식 요금 페이지) | https://www.tosspayments.com/about/service/fee / https://www.tosspayments.com/blog/articles/semo-135 |
| 포트원 | PG 통합(토스·KG 등) | 포트원 패키지로 가입 시 PG 가입비 면제(평균 22만원) | 확인됨(포트원 블로그) | https://blog.portone.io/opi_pg-comparison2026/ |
| Stripe | **한국 법인 직접 가입은 불가로 보임**(국내 블로그). 해외 법인(미국 등)으로 한국 카드 결제 수취는 가능 | 국가별 상이 | 추정(공식 국가 목록 미확인) | https://docs.stripe.com/payments/kr-market / https://brunch.co.kr/@chunja07/196 |
| Paddle (MoR) | 승인된 SW·디지털 상품의 판매대행. 한국 결제수단(Payco, 국내 카드)은 KRW 가격·한국 주소일 때 표시 | 5% + $0.50 | 확인됨 | https://www.paddle.com/paddle-101 / https://developer.paddle.com/concepts/payment-methods/korean/payco |
| Lemon Squeezy | 79개국 은행 + PayPal 정산. **2026-11-16 신규가입 종료, 2027-03-31 결제 중단 주장(경쟁사 페이지)** | 비미국 카드 6.5%+$0.50(한국 기사) | 확인 불가(중단설) | https://payproglobal.com/ko/?p=23838 / https://lemonsqueezy.com/blog/new-bank-payouts |

**참고**: 국내 B2B·공공 고객에게는 **세금계산서 발행과 계좌이체/CMS** 지원이 카드 결제보다 중요할 수 있습니다(추정).

---

## 6. 경쟁 비교표 (핵심)

O = 지원, △ = 부분/제한, X = 미지원, ? = 확인 불가

| 제품 | 형태 | 가격 | HWP | HWPX | 서식보존 | 자동채움 | 대량생성 | API/MCP | 강점 | 약점 | 라벨 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 한컴 한/글 + 메일머지 | 데스크톱 | 99,000원(개인 영구)~ | O | O | O(원본 엔진) | △(메일머지 필드) | △(메일머지) | X(COM 자동화는 Windows) | 완벽한 렌더링, 압도적 설치 기반 | 자동화가 Windows/수작업 의존, 시트 연동 불편 | 추정(메일머지) |
| 한컴 HWP SDK / DocsConverter / Data Loader | SDK/API | 비공개 / 10크레딧/페이지 | O | O | O(SDK) | △(SDK로 구현 가능) | 구현 필요 | O(API) | 공식 포맷 소유자 | 가격 비공개, 대기업·SI 대상, 셀프서브 아님 | 확인됨(존재), 가격 확인 불가 |
| 한컴어시스턴트 / 한컴독스 AI | SaaS/AI | 월 5,500원(프로모션), 독스 월 4,084원~ | O | O | O | △(AI 서식 문서) | ? | X(공개 API 없음) | 공공 70만 유통, 엑사원 연계 | 시트 행 일괄 생성 근거 없음 | 확인됨/확인 불가 |
| 한컴 HWPX 일괄 변환기 | 툴 | 공공 공급(무료/번들 추정) | O→ | O | O | X | O(변환) | X | 공식 변환 | 변환만 | 확인됨 |
| seoulstart.com | 웹(로컬) | 무료 | O→ | O | ?(점검 리포트) | X | O(폴더) | X | 무료, 점검 리포트 | 서식 보존 품질 미검증 | 확인됨 |
| kordoc | OSS(CLI/MCP) | 무료 | O(읽기) | O | O(셀 교체 방식 주장) | O | △(스크립트) | O(MCP 15) | 공문 특화, 활발한 개발, 도장 날인 | 무보증, 개발자용, 호스팅 없음 | 확인됨 |
| HWP.works | 호스팅 API(Apify) | $0.01/실행 + $0.001/호출 | O | △("coming") | ? | O(템플릿) | O | O(MCP 14) | 셀프서브 종량제 API | 신생, 품질·지원 미확인 | 확인됨(리스팅) |
| hwpx-mcp-server, hwp-mcp, HWP-MCP, On 문서 등 | OSS MCP | 무료 | △ | O | △ | △ | △ | O | 무료, 다수 | 파편화, 무보증 | 확인됨 |
| n8n-nodes-hwpx | OSS 노드 | 무료 | X | O | △ | O(플레이스홀더) | O(워크플로우) | 에이전트 도구 | 노코드 자동화 | v0.1, 초기 단계 | 확인됨 |
| 이파피루스 PyMuPDF Office, 사이냅, Libero, 한컴 Data Loader | 라이브러리/API | 60일 무료~ 비공개 | O | O | 해당없음(추출) | X | O(추출) | O | AI 전처리 | 생성·채움 아님 → 인접 시장 | 확인됨 |
| CloudConvert / Apify hwp-converter | 변환 API | $8~ / $30 per 1k | O(입력) | △ | △ | X | O | O | 글로벌 API | HWPX 출력 없음, 서식 손실 가능 | 확인됨 |
| Autocrat / Form Publisher / Document Studio / Portant | GWS 애드온 | 무료~$590/년 | X | X | (Docs 기준 O) | O | O | △ | 압도적 설치 수, 검증된 UX | **HWP/HWPX 출력 없음** | 추정(HWP 미지원) |
| 모두싸인 대량전송 | 전자계약 SaaS | 연 38만원~ | X | X | PDF | O(엑셀) | O | O(API 별도) | 서명까지 일괄 | HWP 아님 | 확인됨 |
| 크몽 외주 | 사람 | 건별 | O | O | O | O | O | X | 맞춤 | 일회성, 비확장 | 확인됨 |
| ChatGPT / Claude / Gemini | 범용 AI | 구독 | 읽기 O | 읽기 O | X(생성 불안정) | △ | X | — | 사용자 습관 | 손상 경고 사례 | 확인됨(읽기) |

---

## 7. 니치/빈틈 분석 (아무도 잘 하지 못하는 것)

1. **"시트/엑셀 행 → 한국 서식 HWPX(+PDF) N건"을 셀프서브 SaaS나 GWS 애드온으로 제공하는 곳이 없습니다 (확인 불가 = 부재로 추정).** Autocrat류는 HWP가 없고, 한컴은 메일머지(데스크톱)뿐이며, 오픈소스는 개발자용입니다.
2. **"임의의 기존 양식" 자동 매핑.** 기존 도구는 필드명/플레이스홀더(`{{성명}}`)나 누름틀이 있어야 동작합니다(추정). 아래 작업을 신뢰성 있게 하는 상용 서비스는 확인되지 않았습니다.
   - 빈 표 칸을 인식해서 라벨 옆 칸에 값을 채움
   - 거래명세서 품목 행을 **반복 행으로 자동 확장** 또는 페이지 넘김 처리
   - 금액 한글 표기("일금 일백만원정"), 부가세 계산, 사업자번호 검증
   - 도장/서명 이미지 위치 지정
3. **출력 품질 보증(QA).** "한/글에서 손상 경고 없이 열린다"와 "원본 대비 레이아웃 차이 리포트"를 보장하는 곳이 없습니다(추정). 오픈소스 후기에는 서식 깨짐과 HWPX 저장 베타 문제가 반복해서 나옵니다(확인됨, rhwp/HOP 후기).
4. **에이전트용 '호스팅 + OAuth + 과금 + 디렉터리 등재' 조합.** MCP 서버는 많지만 대부분 로컬 stdio이고 무보증입니다. Claude 디렉터리 요건(OAuth, 도구 주석)을 갖춘 HWPX 원격 커넥터는 검색되지 않았습니다(확인 불가).
5. **한국형 B2B 거래 요건.** 세금계산서, 조달 등록(디지털서비스몰), 개인정보 처리(재직증명서 등 PII)를 갖춘 소규모 문서 자동화 SaaS가 드뭅니다(추정).

**주의할 반대 근거**
- HWPX는 개방형 XML(KS X 6101)이라 **기술 진입장벽이 낮습니다**. MIT 오픈소스가 빠르게 따라잡고 있습니다(kordoc 2026-12-06 배포).
- 한컴이 같은 방향으로 움직이고 있습니다. 2026년 AI 매출 135억원 보도, 에이전틱 OS, 엑사원 문서 에이전트가 근거입니다(https://www.ddaily.co.kr/page/view/2026080517084056671).
- ChatGPT 앱은 디지털 과금을 금지합니다(2026-01 기준). AI 플랫폼 안에서 직접 돈을 받기 어렵습니다.
- SMB의 견적서·거래명세서는 HWP가 아니라 엑셀/ERP로 처리하는 경우가 많습니다(추정). HWP 수요가 큰 곳은 공공·교육·지원사업 신청서입니다.

---

## 8. 채널 비교표 (요약)

| 채널 | 입점 조건 | 결제 | 수수료 | 고객층 | 등록 방식 | 홍보 효과 | 적합도(추정) |
|---|---|---|---|---|---|---|---|
| Google Workspace Marketplace | OAuth 검증, restricted면 CASA($500~4,500/년) | 개발자 자체(토스/Paddle 등) | 0%(Google) + PG | 글로벌, 학교·기관 GWS 사용자 | 앱 심사(며칠) + OAuth(3~5일~수주) | 검색 노출 | 상(시트→HWPX는 빈자리). `drive.file` 스코프로 CASA 회피 권장 |
| Claude 커넥터 디렉터리 | 원격 MCP, OAuth, 도구 주석 | 자체 | 0% | Claude 사용자(개인~기업) | 제출 → 자동 스캔 → 커뮤니티 등재 | 중상 | 상 |
| ChatGPT 앱 디렉터리 | Apps SDK 심사 | 디지털 과금 금지(2026-01) | — | 대중 | 제출·심사 | 상(노출) | 중(인지도용, 과금은 외부. 정책 재확인 필요) |
| 공식 MCP Registry / Smithery / mcp.so | 네임스페이스 검증 | 없음/자체 | 0% | 개발자 | CLI/제출 | 중 | 중(필수 등록, 무료) |
| Apify Store | KYC | Apify 대행 | 20% | 개발자·자동화 사용자 | Actor 게시 | 중. 이미 HWP 경쟁자 입점 | 중상(종량제 API를 빠르게 출시) |
| RapidAPI | 계정 | Rapid 대행 | 25% + PayPal | 개발자 | API 등록 | 하락세 | 하 |
| AWS Marketplace | 판매자 등록, KYC | AWS 대행 | 3%(+한국 1%) | 엔터프라이즈 | SaaS 리스팅 | 중(대기업) | 하~중(초기에는 과함) |
| OpenAI ACP | Stripe/ChatGPT 앱 | 판매자 사이트 | 비공개 | 소비자 | — | — | 하(Instant Checkout 중단) |
| 크몽 | 전문가 등록 | 에스크로 | 15/8/3%(추정) | 소상공인·개인 | 긱 등록 | 중상(**수요 검증됨**) | 상(초기 매출, 고객 발굴) |
| 숨고 / 탈잉 | 고수/튜터 | 직거래/플랫폼 | 크레딧/확인 불가 | 생활/교육 | 견적/강의 | 하 | 하(탈잉은 교육 콘텐츠로 가능) |
| 스마트스토어 | 사업자 | 네이버페이 | 2.73%(+주문관리) | 대중 | 상품 등록 | 중 | 하(SaaS 이용권 판매 가능 여부 확인 필요) |
| 디지털서비스몰(조달) | 디지털서비스 심사, 카탈로그계약 | 조달 | 확인 불가 | **공공(HWPX 핵심 수요)** | 신청·심사 | 상(공공) | 중장기 상 |
| 바우처 공급기업 | 공고별 선정 | 정부 + 자부담 | — | 중소기업 | 공급기업 신청 | 중 | 중(2027 공고 대기) |

---

## 9. "경쟁자 없음" 가설에 대한 판정

**판정: 기각(Rejected). 다만 "상용 통합 제품으로서의 빈자리"는 존재합니다.**

- **기능별 경쟁자는 분명히 있습니다(확인됨).**
  - 변환: 한컴 공식 변환기, seoulstart, rhwp/HOP, kordoc
  - 채움: kordoc, HWP.works, hwpx-skill, claw-hwp, n8n-nodes-hwpx, 한컴 SDK, 크몽 외주
  - 에이전트 API/MCP: 10여 개 오픈소스 MCP, HWP.works, 한컴 Data Loader, 폴라리스(전략 발표)
  - 시트 병합: Autocrat 등(HWP는 미지원)
- **직접 경쟁(같은 고객, 같은 기능, 유료 상용)은 드뭅니다(추정).**
  - 가장 가까운 상용 서비스는 **HWP.works**(Apify, 종량제 API+MCP)입니다.
  - 잠재적으로 가장 강력한 경쟁자는 **한컴**입니다(어시스턴트, 에이전트, SDK).
- **창업자 표현의 수정 제안**: "경쟁자가 없다" 대신 **"HWPX 양식 자동화는 오픈소스와 외주로 파편화돼 있고, 신뢰할 수 있는 셀프서브 상용 서비스(시트 연동, 품질 보증, 에이전트 커넥터, 국내 B2B 과금)가 없다"**고 말하는 것이 근거에 맞습니다.
- **전략적 함의(추정)**
  1. HWP→HWPX 변환은 단독 상품이 아니라 **미끼(무료) 기능**으로 둡니다. 정부·한컴이 무료로 해결하는 중입니다.
  2. 핵심 가치는 **"기존 양식을 그대로 쓰는 고충실도 채움 + 행 단위 대량 생성 + QA 리포트"**에 둡니다.
  3. 초기 채널은 **크몽(수요 검증됨)**, **GWS 애드온(빈자리)**, **Claude/ChatGPT 디렉터리 + MCP 레지스트리(인지도)** 순으로 잡고, 이후 **디지털서비스몰(공공)**으로 확장합니다.
  4. 오픈소스(kordoc 등)는 경쟁자이면서 동시에 **기반 기술이나 파트너 후보**입니다(라이선스 확인 필요).
  5. 한컴 애드온 마켓, 한컴 AI 얼라이언스(https://hancom.com/en/ai/alliance)를 통한 **협력 포지셔닝**도 검토할 만합니다(확인 불가).

---

## 10. 확인 필요 목록 (원문 확인 권장)

- 한컴 DocsConverter, HWP SDK, Data Loader 크레딧 단가(영업 문의 필요)
- 한컴어시스턴트 2026 현재 정가와 "AI 서식 문서" 기능의 실제 범위
- HWP.works의 HWPX 지원 상태와 출력 품질(샘플 테스트)
- kordoc 라이선스(상업적 재사용 조건)와 `fill` 기능의 표/반복행 처리 수준
- ChatGPT Apps의 2026년 하반기 디지털 과금 정책 변경 여부
- 디지털서비스몰 등록 요건(GS인증, CSAP 필요 여부)과 수수료
- Stripe의 한국 법인 직접 가입 가능 여부, Lemon Squeezy 서비스 종료설
- 스마트스토어에서 SaaS 이용권(디지털 상품) 판매가 정책상 가능한지
