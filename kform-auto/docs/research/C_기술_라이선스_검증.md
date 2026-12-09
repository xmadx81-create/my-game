# K-Form Auto: 기술·라이선스 검증 보고서 (Research C)

- 작성일: 2026-12-09
- 범위: 리눅스 서버(한컴오피스 미설치)에서 HWP를 HWPX로 변환, HWPX 양식 자동 채움, HWPX를 PDF로 렌더링, 일괄 처리. 폐쇄형 상용 SaaS와 API로 판매하는 것을 전제로 함.
- 검증 방법
  - PyPI, npm, crates.io, Maven Central 메타데이터는 직접 조회함(라이선스 필드, 최신 버전, 업로드 시각).
  - 각 저장소의 README, LICENSE, pom.xml은 raw.githubusercontent로 직접 읽음.
  - 그 밖의 정보는 웹 검색으로 확인함.
- 접근 제약
  - 이 세션에서는 GitHub API와 github.com HTML, cdn.hancom.com, www.hancom.com, glama.ai, ask.libreoffice.org에 접근할 수 없었음. 그래서 **GitHub 별 수는 대부분 확인하지 못함**.
  - 활동성은 README의 변경 이력 날짜와 레지스트리 업로드 시각으로 판단함.
- 표기
  - "확인"은 1차 자료(LICENSE 파일, 레지스트리 메타데이터)로 직접 확인한 것임.
  - "2차"는 검색 요약이나 제3자 사본에 근거한 것임.
  - "추정"은 계산 또는 경험치임.
- 이 보고서는 법률 자문이 아님. 출시 전에 라이선스 고지 목록과 한컴 측 조건은 변호사 검토와 한컴 문의로 확정해야 함.

---

## 0. 핵심 결론 (요약)

| 과제 | 권장 경로 (라이선스 안전) | 대안 / 보조 | 피해야 할 것 |
|---|---|---|---|
| HWP를 HWPX로 변환 | **neolord0 `hwp2hwpx` + hwplib + hwpxlib (Java, Apache-2.0)**. hwplib 작성자가 만든 1:1 레코드 매핑이며, 2026-10-26 PR#18에서 "한글 저장본과 대조해 찾은 변환 차이 10가지"를 수정함 | **`rhwp` (Rust, MIT, 0.9.2, 2026-12-06)** `parse_document`에서 `serialize_hwpx_with_report`로 변환하고 손실 리포트를 받음. **`python-hwpx` (Apache-2.0, 7.3.1)** `HwpxDocument.open(".hwp")`로 열고 HWPX로 저장하며 `conversion_report` 제공 | `pyhwp` (AGPL-3.0+) |
| HWPX 양식 자동 채움 | **`python-hwpx` (Apache-2.0)** `mode="patch"`로 바뀐 값만 패치하고, 누름틀·표 칸 채움, FormFit 지원. 한/글 2024로 1,352건 열림을 검증함 | `hwpxlib` (Java, Apache-2.0). 직접 zip+lxml 패치도 가능 | `pyhwpxlib` (PolyForm-Noncommercial 포함, 상용 불가) |
| HWPX를 PDF로 렌더링 | **`rhwp export-pdf` (MIT, Rust, 자체 조판 엔진, `--features native-skia`)** | **LibreOffice(MPL-2.0) headless + H2Orestart 0.9.0 (GPL-3.0)**. 별도 프로세스로 호출하면 SaaS에서는 소스 공개 의무가 없음(GPL은 배포 시에만 적용). HWP 원본은 `hwpdrawer` (Java, Apache-2.0)로 PDF 출력 가능 | PyMuPDF/PyMuPDF Office (AGPL 또는 상용 라이선스) |
| 최고 충실도(유료) | 한컴 Hwp SDK, 한컴 전용 변환기 등 상용 계약 | 사이냅소프트, 이파피루스(PyMuPDF Office) 상용 제품 | 데스크톱 한/글 COM 자동화를 서버 서비스에 쓰는 것(EULA 리스크) |

**차단(blocking) 수준의 라이선스 이슈**
- 권장 스택 안에는 **없음**.
- 피해야 할 것은 다음과 같음.
  - (a) pyhwp는 AGPL-3.0+임.
  - (b) pyhwpxlib는 PolyForm Noncommercial 라이선스가 섞여 있음.
  - (c) PyMuPDF는 AGPL 또는 상용 라이선스임.
  - (d) 데스크톱 한/글을 서버에서 자동화하는 방식은 EULA상 허용이 확인되지 않음.
  - (e) 맑은고딕, 바탕, 굴림, 돋움 등 Windows 폰트를 리눅스 서버에 복사해 설치하는 것.
  - (f) 함초롬체 파일을 고객에게 재배포하는 것(상업적 배포는 금지).
- 의무 사항
  - HWP 공개 문서를 참고해 개발했다는 고지 문구를 UI, 매뉴얼, 도움말 등에 표기해야 함.
  - Apache-2.0과 MIT 라이선스 고지 및 NOTICE를 보존해야 함.
  - "한글", "HWP", "HWPX"는 한컴의 등록상표이므로 제품명에는 쓰지 말고 설명적으로만 사용해야 함.

---

## 1. 라이브러리, 도구 비교표

| 라이브러리 | 기능 | 언어 | 라이선스 (SPDX) | 최근 릴리스 / 활동 | 상업 SaaS 사용 가능성 | 비고 |
|---|---|---|---|---|---|---|
| **한컴 "한글 문서 파일 형식 5.0" 공개 문서** (rev 1.3, 2018-11-08) | HWP 5.0 바이너리 규격서 | 문서(PDF) | SPDX 없음. 한컴 고유 이용조건 | rev1.3 (2018) | **가능**. 누구나 열람, 복사, 배포, 사용할 수 있음. 결과물의 저작권은 개발자에게 있음. 단, 고지 문구를 표기해야 함(2차) | 필수 문구: "본 제품은 한글과컴퓨터의 한글 문서 파일(.hwp) 공개 문서를 참고하여 개발하였습니다." 규격서를 배포할 때는 수정하지 않은 원본만 허용. 원문 PDF(cdn.hancom.com)는 이 세션에서 열지 못해 재확인이 필요함 |
| **pyhwp** (`hwp5`, mete0r) | HWP5 파싱, 스트림 추출, ODT/TXT 변환(실험적) | Python | **AGPL-3.0-or-later** (확인: COPYING, PyPI 분류자) | PyPI 0.1b15, **2020-05-30** 이후 릴리스 없음 | **비권장**. AGPL §13 네트워크 조항 때문에 수정하거나 결합해 네트워크로 서비스하면 소스 공개 리스크가 있음 | 사실상 유지보수가 멈춤. Python 3.11까지만 명시 |
| **hwplib** (neolord0) | HWP 5.0 읽기, 쓰기 | Java | **Apache-2.0** (확인: Maven POM) | Maven `kr.dogfoot:hwplib` **1.1.11** (2026-09-09 등록), README 이력 **2026-11-20** | **가능** | Apache POI(Apache-2.0)에 의존. 실무 레퍼런스가 가장 많음. 저자가 "이 라이브러리 기반 상용 제품이 개발되어 판매 중"이라고 명시 |
| **hwpxlib** (neolord0) | HWPX 읽기, 쓰기 | Java (Java 7 호환) | **Apache-2.0** (확인: Maven POM) | Maven **1.0.9** (2026-01-23), README 이력 **2026-08-31** | **가능** | 암호화된 HWPX는 `hwpxlib_ext`로 처리 |
| **hwp2hwpx** (neolord0) | **HWP를 HWPX로 변환** | Java | **Apache-2.0** (README 명시. LICENSE 파일은 raw에서 찾지 못함) | pom 1.0.0. Maven Central에는 없어서 소스 빌드가 필요함. README 이력 **2026-10-26** | **가능** | `Hwp2Hwpx.toHWPX(HWPReader.fromFile(...))`. 2026년에 substFont 매핑, 서로게이트 쌍, 선 종류 버그 등을 수정함. PyPI `hwp2hwpx` 1.0.1(Apache-2.0, 2026-05)은 이를 감싼 별도 프로젝트임 |
| **hwpdrawer** (neolord0) | **HWP를 PNG, SVG, PDF, HTML, TXT로 렌더링** | Java 9+ | **Apache-2.0** (확인: LICENSE) | 2.0.0 (pom) | **가능**. 의존성(PDFBox, Batik, TwelveMonkeys)도 Apache-2.0 또는 BSD | **HWPX는 지원하지 않고 .hwp만 지원**. 폰트 폴더와 대체 매핑을 설정할 수 있음. "한글 출력과 거의 같지만 픽셀 단위로 같지는 않음" |
| **rhwp** (edwardkim) | HWP/HWPX/HML 파싱, 편집, 조판. SVG/PNG/**PDF** 출력. HWP와 HWPX 사이 저장 경로. PDF를 HWPX로 가져오기. 웹 에디터, WASM, MCP 서버 | Rust (+WASM, TS) | **MIT** (확인: LICENSE, crates.io, npm) | crates.io **0.9.2 (2026-12-06)**, npm `@rhwp/core` 0.9.2 | **가능** | 2026-04 공개 후 화제가 됨. 외부 기여자 40명 이상, 테스트 3,400개 이상, 시각 회귀 CI(PDF 2% 하드 게이트). 0.9.x 소스 호환 계약을 둠. 번들 폰트는 OFL이고 한컴·MS 폰트는 포함하지 않음. 나무위키(2026-05)는 베타 단계이고 표가 많은 문서가 깨질 수 있다고 기술(2차) |
| **python-hwpx** (airmang) | HWPX 읽기, 편집, 생성. **양식 채움(patch 모드)**. .hwp를 열어 HWPX로 저장 | Python 3.10+ | **Apache-2.0** (확인: PyPI license_expression) | **7.3.1 (2026-12-09)**, 2025-09 이후 89회 릴리스 | **가능** | 의존성은 lxml 하나. 쪽 배치는 하지 않음(바뀐 문단의 lineseg를 지우고 한/글이 다시 배치하게 함). HWP 쓰기는 실험 기능. 암호·배포용 문서는 지원하지 않음 |
| python-hwpx-automation | 변환, 메일머지, 보고서 서식, CLI, MCP | Python | Apache-2.0 | 8.3.0 (2026-12-09) | 가능 | PDF 렌더 기능(`[oracle]`)은 **한컴오피스 설치를 전제로 함**. 리눅스 서버용이 아님 |
| **hwp.js** (hahnlee) | HWP 뷰어, 파서(Canvas/DOM) | TypeScript | **Apache-2.0** (확인) | npm 0.0.3, **2022-05** | 가능하지만 **사실상 중단** | HWPX 미지원. 서버 PDF 용도로는 부적합 |
| **hwp-rs / libhwp** (hahnlee) | 저수준 HWP 파서(Rust), Python 바인딩 | Rust/Python | **Apache-2.0** (확인) | crate `hwp` 0.2.0, PyPI `libhwp` 0.2.0, **2022-11** | 가능하지만 **중단** | 읽기 전용. 저자가 메인테이너를 구하는 중 |
| hwpers (Indosaram) | HWP 파서, 작성 | Rust | MIT OR Apache-2.0 | 0.5.0 (2026-01) | 가능 | 참고용 |
| hwpforge / unhwp | HWP/HWPX 읽기, 생성 / 추출 | Rust+Py | MIT OR Apache-2.0 / MIT | 0.20.4 (2026-12-03) / 0.25.0 (2026-12-06) | 가능 | 텍스트 추출, RAG 용도. 렌더링 용도는 아님 |
| pyhwpxlib (ratiertm) | HWPX 생성, 편집 | Python | **LicenseRef-PolyForm-Noncommercial-1.0.0 AND Apache-2.0** | 0.18.3 (2026-05) | **불가(비상업 전용)** | 이름이 비슷하므로 혼동 주의 |
| **hwpx-owpml-model** (hancom-io, 한컴 공식) | OWPML(HWPX) 필터 모델. 엘리먼트 추출, 저장 | C++ (VS2017, Windows) | **Apache-2.0** (확인: LICENSE.txt) | 활동 낮음 | 가능 | 한컴 공식 오픈소스. 빌드 환경이 Windows/VS 중심이라 리눅스 이식에 공수가 듦. 예제는 첫 섹션 텍스트 추출 수준. 관련 예제로 hancom-io/metatag-ex가 있음 |
| **LibreOffice 내장 hwpfilter** | HWP **3.0 (HWP 97)** 가져오기 | C++ | MPL-2.0 | LO 26.8 (2026-08-26) | 가능 | **HWP 5.0과 HWPX는 지원하지 않음**. 26.2, 26.8 릴리스 노트 보도에서도 HWPX 언급을 찾지 못함. KS X 6101 번역 요청(버그 165215)으로 네이티브 HWPX 작업이 진행 중인 것으로 보이나 상태는 확인하지 못함 |
| **H2Orestart** (ebandal) | LibreOffice 확장. **HWP 5.0과 HWPX 가져오기**. headless로 PDF 변환. HWPX 저장은 실험 기능 | Java (LO 확장) | **GPL-3.0** (확인: COPYING. README에 "GNU GPLv3"라고만 적혀 있어 -only/-or-later 여부는 미확인) | `description.xml` **0.9.0** (GitHub main). Debian/Ubuntu 패키지는 0.7.x | **가능(조건부)**. SaaS 내부에서 별도 프로세스(soffice)로 쓰면 "배포"가 아니므로 GPL 소스 제공 의무가 없음. 온프레미스로 고객에게 함께 배포하면 해당 확장의 GPL 의무(소스 제공 등)가 생김. 자사 코드와 링크하지 말 것 | HWP 3.x 미지원. Skia 크래시 회피용으로 `SAL_DISABLESKIA=1` 권장 |
| 한컴 Hwp SDK | 한/글 없이 HWP/HWPX 처리. 약 1,000개 함수. HTML/PDF 변환 | (비공개) | 상용 | - | 계약에 따름 | 가격과 리눅스 지원 여부는 공개되지 않음. 문의처 contact_sdk@hancom.com. 개발자 포럼에 "서버 미들웨어 문의에 무응답" 사례가 있음(2차) |
| 한컴 HWP를 HWPX로 바꾸는 변환기 | 일괄 변환(무료판은 1회 30개) / 공공용 전용 변환기 | Windows 앱 | 상용, 무료 | 2026-11-24 발표 | SaaS 백엔드로는 부적합 | 데스크톱 도구임 |
| HwpAutomation (한/글 COM) | 한/글 데스크톱 자동화 | Windows COM | 한컴오피스 EULA | - | **리스크 높음** | 아래 4절 참고 |
| Thinkfree/한컴 DocsConverter | 오피스 문서를 PDF/HTML/이미지로 변환하는 서버 | (비공개) | 상용(AWS Marketplace, 2017) | - | 계약에 따름 | 공개 자료는 MS Office 형식 중심. HWP 지원 여부와 가격은 확인하지 못함 |
| 사이냅 문서뷰어 / 변환 | HWP/HWPX를 HTML로 변환하는 뷰어. 구축형과 SaaS(2024-11~) | (비공개) | 상용 | - | 계약에 따름 | 서버에서 PDF로 변환하는 기능과 가격은 확인하지 못함 |
| 이파피루스 PyMuPDF Office (구 PyMuPDF Pro) | HWP/HWPX, 오피스, PDF 통합 처리 | Python | **상용** (`pymupdf-office` 2.2. 의존하는 `pymupdf`는 AGPL-3.0과 상용의 듀얼 라이선스) | 2.2 (2026-11-25) | 상용 라이선스를 구매하면 가능 | AGPL판을 무상으로 쓰는 것은 폐쇄 SaaS에 부적합 |
| unoserver | LibreOffice 상주(listener) 변환 서버 | Python | MIT (기억 기반, 재확인 권장) | - | 가능 | 콜드스타트를 제거하고 처리량을 높임 |

> 별 수: 이 세션에서는 GitHub API가 차단되어 확인하지 못함. 성숙도는 릴리스와 이력 날짜로 판단함. 2026년 12월 현재 **활발**한 것은 rhwp, python-hwpx, hwplib, hwpxlib, hwp2hwpx, hwpdrawer, H2Orestart임. **중단**된 것은 pyhwp, hwp.js, hwp-rs, libhwp임.

---

## 2. HWPX / OWPML 표준

- **KS X 6101** (개방형 워드프로세서 마크업 언어(OWPML) 문서 구조)
  - 2011-12-30에 제정되었고, **2024-10-30에 개정(고시 2024-15)** 되었음(e나라표준인증).
  - 범위는 개방형 텍스트 문서 규격, HWP 바이너리 호환 규격, 호환성 평가 기준, 메타데이터 확장임.
  - **원문 입수**
    - KS 원문은 KSSN(한국표준정보망)에서 유료로 구매해야 함.
    - e나라표준인증에서 원문을 열람할 수 있다는 2차 정보가 있음(무료 범위는 직접 확인 필요).
    - 한컴도 OWPML 문서를 hancom.com 자료실(`/etc/hwpDownload.do`)에서 무료로 공개함. hwpxlib, hwp2hwpx는 이 문서를 근거로 개발되었음.
  - 표준 문서를 구현에 참고하는 것은 저작권 문제가 아님(표현이 아니라 아이디어와 규격을 구현하는 것이기 때문). 다만 한컴 공개 문서의 고지 문구는 동일하게 표기할 것을 권장함.
- **정책 동향 (시장 근거)**
  - 2026-11-24 한컴이 공공기관 한/글의 기본 저장 형식을 HWPX로 전환함(한글 2018~2024 순차 업데이트). 기존 HWP 일괄 전용 변환기도 공급함.
  - 행정안전부는 온나라에서 HWP 첨부를 제한(2026-05-18부터)했고, 공직자 메일에서도 HWP 첨부를 제한(2026-10)할 예정이라고 보도됨(2차).
  - 따라서 HWP를 HWPX로 변환하는 수요와 HWPX 처리 수요가 커지는 추세임.
- **구조 기본 (ZIP + XML, OPC와 유사)**
  - `mimetype`
    - 첫 엔트리여야 하고 **무압축(STORED)** 이어야 함.
    - 값은 `application/hwp+zip`임.
  - 메타 파일
    - `version.xml`, `settings.xml`이 있음.
    - `META-INF/container.xml`과 `manifest.xml`이 있음.
  - `Contents/content.hpf`
    - OPF 형식의 매니페스트와 스파인임.
    - 섹션 파일, BinData 목록이 들어 있음.
  - `Contents/header.xml` (`hh:` 네임스페이스)
    - 글꼴(fontfaces), 글자모양(charPr), 문단모양(paraPr), 테두리와 채우기(borderFill), 스타일이 정의됨.
    - 본문은 `charPrIDRef`, `paraPrIDRef` 같은 ID 참조로 이 정의를 가리킴.
  - `Contents/section0.xml` … `sectionN.xml` (`hs:` 루트, `hp:` 문단)
    - 문단 계층은 `hp:p` > `hp:run`(charPrIDRef) > `hp:t`(텍스트)임.
    - `hp:linesegarray`는 줄 배치 캐시임. **텍스트를 바꾸면 해당 문단의 lineseg를 지우거나 다시 계산해야 함.**
  - 표
    - 계층은 `hp:tbl` > `hp:tr` > `hp:tc`임.
    - 셀 안에서 `hp:subList` > `hp:p` …로 문단이 이어짐.
    - 셀 위치는 `hp:cellAddr colAddr= rowAddr=`로 표현함.
    - 병합은 `hp:cellSpan colSpan= rowSpan=`으로 표현함. 병합 기준 셀에 span을 주고, 덮이는 셀은 존재하지 않음.
    - 크기는 `hp:cellSz`, 여백은 `hp:cellMargin`으로 지정함.
  - 누름틀(필드)
    - `hp:fieldBegin`/`hp:fieldEnd` 쌍 사이의 run이 값임.
    - 양식 채움에서는 **누름틀 이름**을 기준으로 채우는 방식이 가장 견고함. 표 좌표 기반 채움은 보조 수단으로 씀.
  - 단위: HWPUNIT은 1/7200 인치임(mm × 7200/25.4).
  - 그림: `BinData/`에 들어 있음.
  - 미리보기: `Preview/PrvText.txt`, `PrvImage.png`가 있음. 채운 뒤에는 PrvText 갱신을 권장함.

---

## 3. 리눅스에서 HWPX/HWP를 PDF로 렌더링하는 옵션

| 옵션 | 입력 | 라이선스 | 충실도 (보고된 내용) | 운영 특성 |
|---|---|---|---|---|
| **rhwp CLI `export-pdf`** | HWP, HWPX, HML | MIT | 자체 조판 엔진(문단, 표 병합과 쪽 나눔, 다단, 머리말, 바탕쪽, 각주, 수식, 차트). 한컴 PDF 대비 시각 회귀 CI(2% 게이트)를 운영함. 프로젝트도 "한컴 PDF도 버전과 경로에 따라 다르다"고 명시함. 2026 상반기까지는 "표가 많으면 깨질 수 있음"이라는 평가가 있었음(2차) | 단일 바이너리이고 JVM이나 LO가 필요 없음. `--font-path`로 폰트를 지정하고 `--text-as-paths`를 쓸 수 있음. 바이트 단위로 재현 가능. **가볍고 빠름(추정 0.2~1초/문서)** |
| **LibreOffice headless + H2Orestart 0.9.0** | HWP 5.0, HWPX | LO는 MPL-2.0, 확장은 GPL-3.0 | 한/글 모델을 ODF 모델로 옮긴 뒤 LO가 레이아웃함. 줄 간격, 표, 글꼴 폭 차이로 **쪽수와 줄바꿈이 달라질 수 있음**. 과거 릴리스에서 표 안 텍스트 잘림 등을 수정함 | 프로세스당 메모리 약 150~250MB, 문서당 CPU 1코어. 웜 상태에서 1~3초, 콜드 상태에서 3~6초(추정). unoserver나 JODConverter로 풀링. `SAL_DISABLESKIA=1` 필요 |
| **hwpdrawer** | HWP만 | Apache-2.0 | "한글 출력과 거의 같으나 픽셀 동일은 아님". 합성 굵게는 윤곽선으로 처리됨 | JVM 기반. HWPX 미지원이므로 HWPX를 HWP로 되돌려야 함(rhwp 경로 등) |
| hwp.js 캔버스 (헤드리스 브라우저) | HWP | Apache-2.0 | 미완성이고 2022년에 중단됨 | 비권장 |
| 한컴 Hwp SDK / 한컴 변환 서버 | HWP, HWPX | 상용 | 가장 높을 것으로 예상(원 제작사) | 가격과 리눅스 지원은 문의 필요. 계약 리드타임이 있음 |
| 사이냅, 이파피루스 등 국내 상용 | HWP, HWPX | 상용 | 뷰어 수준으로는 검증된 공공 레퍼런스가 많음 | 견적 필요 |
| 데스크톱 한/글 자동화(Windows VM) | HWP, HWPX | 한컴 EULA | 최고 수준 | **EULA상 서버 서비스 사용 허용이 확인되지 않음**. 비권장 |

**충실도 핵심 리스크: 폰트.**
- 한/글 문서는 대부분 함초롬바탕·돋움, 맑은 고딕, 바탕, 굴림, 휴먼, HY 글꼴을 지정함.
- 메트릭이 다른 대체 폰트를 쓰면 줄바꿈이 바뀌고, 그 결과 쪽수가 바뀜.
- 따라서 렌더러 선택보다 **폰트 확보와 대체 매핑 품질**이 결과를 더 크게 좌우함.

---

## 4. 한컴 공식 자동화, SDK

- **한컴 개발자 센터 (developer.hancom.com / 포럼)**
  - 한/글 오토메이션(HwpAutomation, COM/OLE) 문서를 제공함.
  - HWPCtrl(OCX)은 지원이 종료되었음. 웹 기반은 "웹 HWP 컨트롤/웹한글기안기"로 이전하는 흐름임.
  - 한/글 오토메이션은 Windows 전용이고 **설치된 한컴오피스의 정품 라이선스가 필요함**.
- **서버에서 데스크톱 한/글을 자동화하는 것이 EULA상 허용되는가**
  - 이번 조사에서 한컴오피스 EULA 원문의 서버, 다중 사용자 조항은 **찾지 못함**.
  - 일반적인 데스크톱 오피스 EULA(MS Office 등)는 "서버 소프트웨어로 사용하거나 다중 사용자 시나리오에 쓰는 것"을 금지함.
  - 한컴 구독(한컴독스)도 1인, 최대 5대 기기 사용을 전제로 함.
  - 따라서 **불특정 다수 고객의 문서를 처리하는 SaaS 백엔드로 데스크톱 한/글을 쓰는 것은 허용되지 않을 가능성이 높다고 보고 서면 확인 전에는 채택하지 말 것.**
  - 사내 QA PC(정품, 개인 사용)에서 결과물이 한/글에서 열리는지 확인하는 용도는 일반적인 사용 범위로 봄.
- **한컴 Hwp SDK**
  - 한/글을 설치하지 않고 HWP/HWPX를 처리하는 라이브러리이며 약 1,000개 함수를 제공함. HTML/PDF 변환을 지원함.
  - 플랫폼, 가격, 서버 라이선스 모델은 공개되지 않음(sdk.hancom.com, contact_sdk@hancom.com).
  - Office SDK 페이지도 별도로 있음.
- **웹한글기안기 (Web HWP Control)**
  - 웹 환경에서 HWPX, 공문서 형식, ODF, PDF를 지원하는 편집기임. 서버 OS로 Windows, Linux, Unix를 지원함.
  - 공공·기업용 구축형으로 판매되며 가격은 비공개임.
  - SaaS에 임베드(OEM)하려면 별도 계약이 필요함.
- **DocsConverter (Thinkfree, 한컴 계열)**
  - 오피스 문서를 PDF, HTML, 이미지로 변환하는 서버 제품임. 2017년 AWS Marketplace에 등록되었고, 인스턴스와 구독 조건에 따라 과금됨.
  - 현재 HWP/HWPX 지원 여부와 가격은 확인하지 못함.
- **hancom-io GitHub**
  - `hwpx-owpml-model`(Apache-2.0, C++/Windows), `metatag-ex`(HWPX 메타태그 추출 예제)가 있음.
  - 오픈소스 쪽에서는 한컴이 HWPX 생태계에 우호적이라는 신호임.
  - 2026-11에는 OpenDataLoader PDF도 오픈소스로 공개함(2차).
- **권장**
  - MVP는 오픈소스(Apache/MIT)로 구성함.
  - "한컴 수준 충실도 보장" 요금제나 B2G 납품이 필요해지면 한컴 SDK, 변환 서버의 OEM 견적을 병행 요청함.

---

## 5. 한국어 폰트 라이선스

| 폰트 | 라이선스 | 서버 설치 / PDF 임베딩 | 재배포 | 대체 권장 |
|---|---|---|---|---|
| **함초롬바탕, 함초롬돋움** (한컴) | 한컴 고유 무료 라이선스. 개인과 기업이 무료로 사용 가능하고 출판물에 자유롭게 쓸 수 있음. **상업적 목적의 배포와 수정은 금지**(산돌구름 게재 원문, 2차) | 산돌구름 요약표에는 "임베딩(웹사이트·프로그램 서버 내 탑재) 가능"으로 표시됨. 다만 같은 페이지의 ③항과 모순되는 부분이 있음. 서버에 설치해 렌더링하고 결과 PDF에 서브셋으로 임베딩하는 것은 일반적인 사용으로 볼 여지가 크지만 **한컴 서면 확인을 권장함** | 고객이나 온프레미스에 폰트 파일을 동봉하면 **위반 소지가 있음** | Noto Serif KR / 본명조(바탕 계열), Noto Sans KR / Pretendard(돋움 계열) |
| **맑은 고딕** (Microsoft) | Windows 구성요소인 MS 독점 폰트 | 문서에 임베딩하는 것은 fsType 허용 범위에서 가능함. 다만 **리눅스 서버에 폰트 파일을 복사해 설치하는 것은 Windows 라이선스 밖임**. 서버 설치는 별도 라이선스 경로가 필요함(Monotype 등) | 불가 | Pretendard, Noto Sans KR, 나눔고딕 |
| **바탕, 굴림, 돋움, 궁서** (Windows 한국어 글꼴) | MS(Windows 동봉) | 맑은 고딕과 같음 | 불가 | 바탕/궁서는 Noto Serif KR, 나눔명조, 고운바탕. 굴림/돋움은 Noto Sans KR, 나눔고딕 |
| **나눔** 고딕, 명조 등 (네이버) | **OFL-1.1** | 가능 | 가능(폰트 단독 판매는 금지) | - |
| **Noto Sans/Serif CJK KR** (Google/Adobe) | **OFL-1.1** | 가능 | 가능 | - |
| **본명조 / 본고딕** (Source Han Serif/Sans, Adobe) | **OFL-1.1** | 가능 | 가능 | - |
| **Pretendard** | **OFL-1.1** | 가능 | 가능 | - |
| HY·휴먼 계열(한컴 번들 상용 글꼴) | 상용(한컴오피스 번들) | 서버 사용 불가로 간주해야 함 | 불가 | 나눔명조, Noto 계열 |

- **대체에 따른 영향**
  - 메트릭(글자 폭, ascent, descent)이 다르면 줄바꿈과 쪽수가 바뀜.
  - 양식 칸이 넘치는 문제는 python-hwpx의 FormFit(자동 줄바꿈, 글자 축소)으로 일부 완화할 수 있음.
- **품질 확보 순서**
  - (1) 함초롬을 서버에서 사용해도 되는지 한컴에 확인함. 허용되면 가장 큰 개선 효과가 있음(공공 양식의 기본 글꼴이기 때문).
  - (2) rhwp가 이미 정리해 둔 OFL 대체 매핑표(함초롬은 Noto Serif/Sans KR, 맑은 고딕은 Pretendard, 굴림/돋움은 Noto Sans KR 경량 웨이트 등)를 출발점으로 삼음.
  - (3) 고객 양식 코퍼스로 쪽수 일치율 KPI를 측정함.

---

## 6. Google Sheets / Apps Script 연동

- **쿼터** (공식 quotas 페이지 기준. Google이 사전 공지 없이 변경할 수 있음)
  - 실행 시간: **실행 1회당 6분**(일반 계정과 Workspace 동일).
  - 트리거 총 실행 시간
    - 일반 계정: 90분/일.
    - Workspace: 6시간/일.
  - **UrlFetch 호출 수**
    - 일반 계정: 20,000회/일.
    - Workspace: 100,000회/일.
  - UrlFetch 1회당 한도
    - POST 50MB, 응답 50MB.
    - URL 2KB, 헤더 100개 또는 8KB.
  - 설계 원칙
    - Sheets 쪽에서는 "행 묶음을 JSON으로 만들어 API에 한 번 POST"만 함.
    - 무거운 처리(변환, 렌더링, 일괄 처리)는 서버 큐에서 비동기로 처리함.
    - 결과는 Drive 링크나 웹훅 폴링으로 돌려줌.
    - 6분 제한에 걸리지 않도록 하는 것이 핵심임.
- **Editor add-on과 Workspace add-on 비교**
  - Editor add-on
    - Apps Script 전용이고 Sheets 안의 메뉴, 사이드바, 대화상자로 동작함.
    - `spreadsheets.currentonly`(열린 시트만 접근) 같은 좁은 범위를 쓸 수 있음.
    - **양식 일괄 채움 UX에 적합함**(MVP 권장).
  - Workspace add-on
    - 카드 UI이고 Gmail, Drive, Calendar 등 여러 앱에서 동작함.
    - 대체 런타임(HTTP 엔드포인트, 임의 언어)을 쓸 수 있음.
    - Sheets 안에서의 상호작용은 Editor add-on보다 제한적임.
- **OAuth 범위와 검증**
  - `drive.file`
    - **non-sensitive**이고 Google이 권장하는 범위임.
    - 사용자가 Picker로 고르거나 앱이 만든 파일에만 접근함.
    - 결과 PDF와 HWPX를 저장하는 데 충분함.
  - `drive` / `drive.readonly`
    - **restricted** 범위임.
    - 허용되는 앱 유형이 좁고(백업, 동기화 등), 서버에 저장하거나 전송하면 **CASA 보안 평가(연 1회, 비용 발생)** 가 필요함.
    - **사용 금지 권장.**
  - `script.external_request`(UrlFetch)
    - 커뮤니티 보고에 따르면 sensitive로 취급되어 **OAuth 앱 검증 대상**임(통상 수일~수주 소요. 2026-10에도 장기 지연 사례 보고).
    - 같은 Workspace 도메인 내부 배포는 검증이 면제됨.
  - `spreadsheets.currentonly`
    - 일반적으로 non-sensitive임.
  - Marketplace 공개 게시에는 OAuth 동의 화면 검증, 개인정보처리방침, 도메인 소유 확인이 필요함.

---

## 7. 서버 비용 추정 (모두 **추정**, 환율 1 USD = 1,450원 가정)

**처리 시간 가정 (추정, 2~3쪽 공공 양식 기준)**

| 작업 | CPU 시간 | 메모리 | 비고 |
|---|---|---|---|
| HWPX 채움 (python-hwpx: zip 해제, lxml 파싱, 패치, 재압축) | 20~100ms (평균 50ms) | 100~300MB | 대형 BinData 포함 시 증가 |
| HWP를 HWPX로 변환 (hwp2hwpx, JVM 웜) | 100~500ms | JVM 0.5~1GB | JVM 콜드스타트 1~2초. 상주 워커 권장 |
| HWP를 HWPX로 변환 (rhwp 네이티브) | 50~300ms | 50~200MB | |
| PDF 렌더 (rhwp export-pdf) | 0.2~1초 | 100~300MB | |
| PDF 렌더 (LibreOffice + H2Orestart, 웜) | 1~3초 (평균 2초) | 150~400MB | 콜드 3~6초. 문서당 1코어 |

**A. 서버리스 (Cloud Run 요청 기반, 서울 asia-northeast3)**
- 단가
  - Tier1 단가 vCPU $0.000024/s, GiB $0.0000025/s에 서울(Tier2) 할증 약 1.4배를 가정함.
  - 결과적으로 vCPU 약 $0.0000336/s, GiB 약 $0.0000035/s로 계산함(추정, 공식 가격표 재확인 필요).
- 문서당 비용

| 작업 | 문서당 비용 |
|---|---|
| 채움(0.05 vCPU·s) | 약 $0.0000018, 약 **0.003원** |
| HWP를 HWPX로 변환(0.3s, 1GiB) | 약 $0.000011, 약 **0.016원** |
| rhwp PDF(0.5s, 0.5GiB) | 약 $0.000018, 약 **0.03원** |
| LibreOffice PDF(웜 2s, 1GiB) | 약 $0.000074, 약 **0.11원** |
| LibreOffice PDF(콜드 5s) | 약 **0.27원** |

- 무료 구간(월 vCPU 180,000초)만으로도 LibreOffice 렌더링 약 9만 건, rhwp 렌더링 약 36만 건을 처리할 수 있음(추정).
- **결론**: 컴퓨팅 원가는 **문서당 1원 미만**임. 비용을 좌우하는 것은 상주 인스턴스, 스토리지, 송신 트래픽임.

**B. 상주 VM / 컨테이너 (월정액)**
- 소형 인스턴스 비용

| 구성 | 월 비용 |
|---|---|
| 2 vCPU / 4GB급 (AWS t4g.medium 서울, Lightsail 4GB 등) | 월 약 $24~35, **약 3.5만~5만원** |
| Cloud Run min-instance 1개 상시(1 vCPU, 2GiB, 인스턴스 기반 과금, 서울) | 월 약 $80, **약 11~12만원** |

- 처리량은 2 vCPU에서 LO 워커 2개 기준 시간당 약 2,400건임. rhwp라면 시간당 1만 건 이상임(추정).
- 문서당 고정비 배분(4.4만원/월 VM 기준)

| 월 처리량 | 문서당 고정비 |
|---|---|
| 1만 건 | 약 **4.4원** |
| 10만 건 | 약 **0.44원** |
| 100만 건 | 증설 필요. 문서당 약 0.2~0.5원 |

- 그 밖의 비용
  - 송신 트래픽: PDF 300KB × 10만 건이면 약 30GB이고, 월 약 $4~6(0.6만~0.9만원)임.
  - 스토리지: 결과물을 30일 보관하면 GCS/S3 기준 월 수천 원 수준임.
- **가격 설정 시사점**: 원가는 문서당 수 원 이하이므로 가격 결정은 가치 기반(건당 수십~수백 원, 또는 좌석제)으로 하는 것이 타당함.

---

## 8. MVP 권장 기술 스택 (라이선스 안전)

```
[Google Sheets Editor add-on (Apps Script)]
   scopes: spreadsheets.currentonly, script.external_request, drive.file(결과 저장 시)
        │ JSON(행 데이터 + 템플릿 ID)  ── 1회 POST, 비동기 job id 반환
        ▼
[API 게이트웨이: FastAPI (Python)]  ── 인증/과금/쿼터
        ▼  큐 (Cloud Tasks / SQS / Redis)
[워커 컨테이너 (Linux, 비root, 네트워크 차단 샌드박스)]
   1) 입력 판별 → .hwp 이면 HWP→HWPX
        - 1순위: hwp2hwpx+hwplib+hwpxlib (Java 17 상주 워커, Apache-2.0)
        - 교차검증/대안: rhwp serialize_hwpx_with_report (MIT) / python-hwpx open(.hwp) (Apache-2.0)
   2) HWPX 채움: python-hwpx (Apache-2.0) mode="patch", 누름틀 이름 우선, 표 좌표 보조, FormFit
   3) PDF: rhwp export-pdf --features native-skia (MIT)
        - 폴백: LibreOffice 26.x headless + H2Orestart 0.9.0 (GPL-3.0, 별도 프로세스, unoserver 풀링)
   4) 폰트: Noto Sans/Serif CJK KR, 본명조/본고딕, 나눔, Pretendard (모두 OFL-1.1)
            + (한컴 서면 허락 시) 함초롬바탕/돋움 서버 설치 — 고객 배포 금지
   5) 산출물: GCS/S3 (서명 URL, 보존기간 정책) → Drive(drive.file)로 복사 옵션
```

**구현 시 체크리스트**
1. **코퍼스 기반 선택**
   - 실제 고객 양식 200~500건으로 변환기 2종(hwp2hwpx, rhwp)과 렌더러 2종(rhwp, LO+H2O)을 비교함.
   - 비교 지표는 다음과 같음.
     - 한/글에서 열림 여부(사내 정품 QA PC에서 수동 확인).
     - 쪽수 일치율.
     - 표와 셀 병합 보존.
     - 처리 시간.
2. **보안**
   - HWP 파서는 신뢰할 수 없는 바이너리를 다루므로 워커를 격리하고, 메모리와 시간 제한, 네트워크 차단을 적용함.
   - 암호화 문서와 배포용 문서는 명시적으로 거부함.
3. **고지 의무 패키지**
   - 앱의 "오픈소스 고지" 페이지에 Apache-2.0 NOTICE(hwplib, hwpxlib, hwp2hwpx, hwpdrawer, python-hwpx, Apache POI, PDFBox 등)를 포함함.
   - MIT 저작권 표시(rhwp와 그 서드파티. rhwp의 THIRD_PARTY_LICENSES 참고)를 포함함.
   - OFL 폰트 라이선스 전문을 포함함.
   - UI, 매뉴얼, 도움말에 한컴 HWP 공개 문서 참고 문구를 표기함.
4. **GPL, AGPL 격리**
   - H2Orestart는 soffice 프로세스 안에서만 사용하고 자사 코드와 링크하거나 결합하지 않음.
   - AGPL 패키지(pyhwp, PyMuPDF 무상판)는 의존성에서 차단함(CI에 라이선스 스캐너 적용. 예: pip-licenses, cargo-deny, Maven license plugin).
5. **상표**
   - "한글", "HWP", "HWPX"는 한컴 등록상표이므로 "HWP/HWPX 파일 지원"처럼 설명적으로만 사용함.
   - 한컴과 제휴했거나 승인받았다는 오인을 주지 않는 문구를 씀.

---

## 9. 리스크 목록

| # | 리스크 | 영향 | 가능성 | 완화 |
|---|---|---|---|---|
| R1 | 비한컴 렌더러의 **레이아웃 차이**(줄바꿈, 쪽수, 표) | 높음(고객 신뢰) | 중~높 | 2종 렌더러 교차 사용, 폰트 확보, FormFit, "원본 HWPX도 함께 제공"(한/글에서 열면 재배치됨), 품질 KPI 측정 |
| R2 | 폰트 라이선스(함초롬 서버 사용, MS 폰트) | 중 | 중 | OFL 폰트를 기본으로 하고 함초롬은 한컴 서면 확인 후에만 사용. MS 폰트는 서버에 설치하지 않음 |
| R3 | HWP를 HWPX로 바꿀 때 **정보 손실**(OLE 개체, 특수 컨트롤, 매크로, 양식 컨트롤) | 중 | 중 | rhwp `ContentLossReport`, python-hwpx `conversion_report`로 손실을 감지하고 사용자에게 경고함 |
| R4 | 오픈소스가 1인 메인테이너에 의존(hwplib 계열 neolord0, python-hwpx airmang, rhwp edwardkim) | 중 | 중 | 버전 고정, 포크 대비, 유지보수 후원 또는 기술지원 계약(neolord0는 메일로 계약 가능하다고 명시) |
| R5 | 데스크톱 한/글 자동화 EULA 위반 | 높음(법적) | 채택 시 높음 | 채택하지 않음. 필요하면 한컴 SDK OEM 계약 |
| R6 | GPL/AGPL 오염(H2Orestart, pyhwp, PyMuPDF) | 높음 | 낮음(통제 가능) | 프로세스 격리, 라이선스 스캐너. 온프레미스 판매 시 GPL 컴포넌트 소스 제공 절차 마련 |
| R7 | 한컴의 형식 변경, 신규 기능 / 공공 전용 변환기 경쟁 | 중 | 중 | HWPX 표준(KS X 6101:2024)을 따르고 회귀 테스트. 차별점은 "일괄 채움 + 시트 연동 + API" |
| R8 | 한컴 공개 문서 이용조건 원문 미확인 | 낮음 | 낮음 | cdn.hancom.com의 rev1.3 PDF "저작권" 절을 원문으로 재확인해 보관함 |
| R9 | Google OAuth 검증 지연(external_request), restricted 범위 요구 | 중(출시 일정) | 중 | `drive.file`과 `currentonly`만 사용. 검증을 조기에 신청. 초기에는 도메인 내부(B2B Workspace) 배포 |
| R10 | 악성 HWP(파서 취약점), 개인정보(양식 내 주민번호 등) | 높음 | 중 | 샌드박스, 보존기간 최소화, 암호화 저장, 개인정보 처리방침과 위탁 고지 |

---

## 10. 출처

**레지스트리, 저장소 (직접 조회)**
- PyPI: https://pypi.org/project/pyhwp/ (0.1b15, AGPLv3+, 2020-05-30)
- PyPI: https://pypi.org/project/python-hwpx/ (7.3.1, Apache-2.0, 2026-12-09)
- PyPI: https://pypi.org/project/python-hwpx-automation/
- PyPI: https://pypi.org/project/hwp2hwpx/
- PyPI: https://pypi.org/project/pyhwpxlib/
- PyPI: https://pypi.org/project/pymupdf-office/
- PyPI: https://pypi.org/project/hwpforge/
- PyPI: https://pypi.org/project/unhwp/
- PyPI: https://pypi.org/project/libhwp/
- Maven Central: https://repo1.maven.org/maven2/kr/dogfoot/hwplib/ (1.1.11, apache-2.0)
- Maven Central: https://repo1.maven.org/maven2/kr/dogfoot/hwpxlib/ (1.0.9)
- crates.io: https://crates.io/crates/rhwp (0.9.2, MIT, 2026-12-06)
- crates.io: https://crates.io/crates/hwp
- crates.io: https://crates.io/crates/hwpers
- npm: https://www.npmjs.com/package/@rhwp/core
- npm: https://www.npmjs.com/package/hwp.js
- https://github.com/edwardkim/rhwp (README, LICENSE, THIRD_PARTY_LICENSES.md, assets/fonts/FONTS.md, packaging/crates-io/README_PACKAGE.md)
- https://github.com/airmang/python-hwpx
- https://github.com/airmang/python-hwpx-automation
- https://github.com/neolord0/hwplib
- https://github.com/neolord0/hwpxlib
- https://github.com/neolord0/hwp2hwpx
- https://github.com/neolord0/hwpdrawer
- https://github.com/ebandal/H2Orestart (README, COPYING = GPLv3, description.xml 0.9.0)
- https://github.com/hancom-io/hwpx-owpml-model (LICENSE.txt Apache-2.0)
- https://github.com/hancom-io/metatag-ex
- https://github.com/mete0r/pyhwp
- https://github.com/hahnlee/hwp.js
- https://github.com/hahnlee/hwp-rs

**웹 (검색으로 확인)**
- 한컴 HWP 5.0 공개 문서: https://cdn.hancom.com/link/docs/한글문서파일형식_5.0_revision1.3.pdf (원문에 접근하지 못함. 이용조건은 2차 사본으로 확인)
- 한컴 OWPML 등 자료실: https://www.hancom.com/etc/hwpDownload.do
- KS X 6101: https://www.standard.go.kr/KSCI/standardIntro/getStandardSearchView.do?ksNo=KSX6101
- 한컴 Hwp SDK: https://www.hancom.com/en/product/sdk/hwpSdk
- 한컴 SDK 사이트: https://sdk.hancom.com/en
- 한컴 개발자 페이지: https://www.hancom.com/en/service/developer
- 한컴 개발자 포럼: https://forum.developer.hancom.com/t/hancom-api/2477
- 웹한글기안기: https://www.hancom.com/en/product/solution/officesolution/hangulgiangi
- 한컴 HWPX 전환 지원(2026-11-24): https://byline.network/2026/11/24-652/
- 한컴 기본 저장 형식 HWPX 전환: https://www.digitaltoday.co.kr/en/view/129802/hancom-to-switch-hangul-default-save-format-to-hwpx
- 정부 HWP 단계적 퇴출: https://www.koreatimes.co.kr/southkorea/20260426/govt-to-phase-out-hwp-file-format-for-ai-compatibility
- 한컴 블로그(무료 HWP→HWPX 변환기, hwplib 언급): https://blog.hancom.com/en/?p=1184
- Thinkfree DocsConverter(AWS Marketplace): https://www.kmworld.com/Articles/News/News/Thinkfree-DocsConverter-Adds-Office-Document-Conversion-Services-to-AWS-Marketplace-117223.aspx
- 사이냅 문서뷰어 SaaS: https://m.boannews.com/html/detail.html?idx=134562
- 이파피루스 PyMuPDF Pro(Office): https://www.ddaily.co.kr/page/view/2026060917322911791
- 이파피루스 PyMuPDF Office 소개: https://discuss.pytorch.kr/t/pymupdf-office-pdf-hwp-python-pymupdf-pro/12453
- LibreOffice hwpfilter: https://docs.libreoffice.org/hwpfilter.html
- LibreOffice 버그 128907: https://www.libreoffice.org/bugzilla/show_bug.cgi?id=128907
- LibreOffice HWPX 번역 요청(버그 165215): https://ask.libreoffice.org/t/call-for-translators-to-help-bug-165215-fixed/118797
- LibreOffice 26.8: https://phoronix.com/news/LibreOffice-26.8
- H2Orestart 확장 페이지: https://extensions.libreoffice.org/en/extensions/show/27504
- H2Orestart Debian 패키지: https://packages.debian.org/trixie/libreoffice-h2orestart
- rhwp 보도: https://www.asiae.co.kr/en/article/2026042218032724007
- rhwp 보도: https://www.wikitree.co.kr/articles/1132526
- rhwp 나무위키: https://namu.moe/w/rhwp
- 함초롬바탕 라이선스(산돌구름 게재): https://www.sandollcloud.com/free-font/16657/HCR-Batang-TTF
- MS 폰트 임베딩 Q&A: https://learn.microsoft.com/en-nz/answers/questions/5825216/windows-system-font-document-embedding-restriction
- 맑은 고딕 폰트 정보: https://learn.microsoft.com/typography/font-list/malgun-gothic
- Apps Script 쿼터: https://developers.google.com/apps-script/guides/services/quotas
- Apps Script OAuth 클라이언트 검증: https://developers.google.com/apps-script/guides/client-verification
- Drive API 범위: https://developers.google.com/workspace/drive/api/guides/api-specific-auth
- Editor add-on 범위: https://developers.google.com/workspace/add-ons/concepts/editor-scopes
- external_request 검증 지연 사례: https://security.googlecloudcommunity.com/cloud-security-foundation-7/oauth-data-access-verification-under-review-since-4-oct-no-trust-safety-contact-no-reply-path-sensitive-scope-script-external-request-8375
- Cloud Run 가격: https://cloud.google.com/run/pricing
- AWS Fargate 가격: https://aws.amazon.com/fargate/pricing/
- LibreOffice 병렬 처리 성능 참고(Stirling PDF): https://docs.stirlingpdf.com/Configuration/LibreOffice-Parallel-Processing/
- unoserver: https://www.github.com/unoconv/unoserver

**접근 불가 (네트워크 정책)**
- GitHub API 및 HTML: 별 수를 확인하지 못함.
- cdn.hancom.com, www.hancom.com: HWP 5.0 공개 문서 원문을 확인하지 못함.
- glama.ai, ask.libreoffice.org, sources.debian.org, repos.ecosyste.ms, deps.dev.
- 위 항목은 원문 재확인을 권장함.
