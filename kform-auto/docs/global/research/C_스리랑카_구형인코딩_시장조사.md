# C팀: 스리랑카 구형(비유니코드) 싱할라·타밀 폰트 문서 변환 시장조사 — "Lanka Form Lock" 후보 검토

- 작성일: 2026-12-09
- 작성: C팀 (조사 자동화 에이전트)
- 대상 제품안: Lanka Form Lock (DOCX/XLSX(필요시 PDF) 안의 구형 폰트 텍스트를 구조 보존 상태로 유니코드로 일괄 변환하고 서식(템플릿) 채우기까지 하는 도구)

---

## 0. 핵심 요약 (결론 먼저)

1. **결론: 중단(Drop), 총점 45/100.** 개발하지 않는다. 아래 "재진입 조건" 중 하나가 확인될 때만 다시 검토한다.
2. 정책은 있다. 공공행정 회람 11/2024(2024-11-12)는 정부 문서·웹페이지, 그리고 정부인쇄국 제출 문서(PDF·Word)를 유니코드 호환 폰트로 작성하라고 한다. 다만 **새 문서 작성 규칙**일 뿐 기존 문서 전환 의무나 예산은 확인되지 않았다. 2025년 12월 관보에서도 여전히 구형 인코딩이 보인다(추정).
3. 구형 폰트 문서 재고는 크다(관보·법령은 FM Abhaya 계열, 2017년 관보는 구형 폰트 20종 이상). 하지만 **"구조를 유지한 DOCX 변환"은 이미 무료다.** pitaka.lk는 브라우저 안에서 .docx 서식을 유지하며 변환한다고 밝히고 있고, 오픈소스 매핑(MIT)도 여러 개 있다.
4. **유료 지불 의사를 보여 주는 근거가 없다.** 변환 전용 유료 서비스·가격표를 찾지 못했다. 보이는 것은 Fiverr 타이핑 상품("최대 $50"), 월급 LKR 25,000~40,000 수준의 조판 인력, 대형 디지털화 입찰(OCR·스캔)뿐이다.
5. 차별화 여지는 일괄(batch) 처리, XLSX, 타밀(Bamini·Kalaham) DOCX, "글자 외에는 바뀐 것이 없음" 검증 리포트 정도다. 이는 기존 엔진과 맞물리지만 현재는 지불 주체가 보이지 않는다.

---

## 1. 조사 방법과 한계

| 항목 | 내용 |
|---|---|
| 방법 | WebSearch(영어·싱할라어·타밀어 질의 약 30회), WebFetch(열린 페이지만 직접 확인) |
| 사용 질의 예 | "FM Abhaya to Unicode", "සිංහල යුනිකේත පරිවර්තකය", "Bamini to Unicode", "யூனிகோட் மாற்றி", "Public Administration Circular 11/2024 Unicode", "SLS 1134", "legacy Sinhala font Word convert keep formatting", Fiverr/ikman 가격, 디지털화 입찰 |
| 직접 연 페이지 | GitHub(Open-SL, sinhalanorm, SanTyper, geezorg DocxConverter, prabhavalabs/lipi PR #4), PyPI(pandukabhaya) |
| **열지 못한 페이지** | 이 세션의 네트워크 제한으로 `.lk` 도메인 전체(pubad.gov.lk, ft.lk, pitaka.lk, universalacceptance.lk, akuruliyo.com 등)와 arxiv.org, dev.to, unpkg.com, marketplace.microsoft.com은 DNS 단계에서 막혔다. npmjs.com은 403이었다. 이 출처들은 **검색엔진 요약(스니펫)만** 근거로 썼고, 해당 항목은 "보도·단일 출처" 이하로 태그했다. |
| 핵심 한계 | (1) 회람 11/2024 원문 PDF를 직접 읽지 못했다. 조항 문구는 검색 요약에 의존한다. (2) Facebook 그룹과 ikman.lk 서비스 목록은 검색되지 않았다. (3) 사용량 통계(구형 폰트를 쓰는 기관 비율 등)는 공식 수치가 없다. (4) 연락·가입·구매는 하지 않았다(지시 준수). |
| 태그 정의 | **확인된 사실**: 원문을 직접 열어 확인했거나, 공식 출처 여러 곳의 요약이 일치함 / **보도·단일 출처**: 검색 요약 하나 또는 업체 주장 / **추정**: 간접 근거로 추론함 / **확인 불가**: 근거를 찾지 못함 |

---

## 2. Findings

### 2-1. 공식 유니코드 정책과 그것이 만드는 변환 수요 (질문 1)

| # | 내용 | 태그 | 출처 |
|---|---|---|---|
| P1 | 공공행정 회람 **No. 11/2024**, 2024-11-12, 제목 "Using Unicode Compatible Fonts for tasks performed using the computer in the Government Sector". 영어·싱할라어·타밀어판이 있다. | 확인된 사실(공식 목록과 제3자 게시가 일치) | [S1][S2][S3][S4] |
| P2 | 내용(요약 기준): 정부기관은 시각장애인 접근성을 위해 3개 언어 문서·웹페이지를 유니코드 호환 폰트로 작성한다. SLSI가 인정한 유니코드 폰트 소프트웨어를 쓸 수 있다. **정부인쇄국에 제출하는 모든 문서·공고는 유니코드 호환 폰트로 PDF·Word 형식으로 준비해야 한다.** 이 회람은 2007년 회람 SP/SB/01/07과 공공행정 회람 26/2015를 대체하며, 대법원 지시와 관련 부처 서신을 근거로 한다. | 보도·단일 출처(검색 요약. 원문 PDF는 열리지 않음) | [S1] |
| P3 | 기존 문서를 일괄 전환하라는 의무, 기한, 예산 조항 | 확인 불가 | — |
| P4 | 국가 표준: 싱할라 문자코드 **SLS 1134**(2004, 2011 개정, 이후 3차 개정 언급), 타밀은 **SLS 1326:2008**. ICTA는 유니코드 폰트 Bhashitha·SriTamil을 무료로 배포한다. | 확인된 사실(ICTA 문서 여러 건의 요약이 일치) | [S5][S6][S7][S9] |
| P5 | 과거 대통령 회람 이후 공무원들이 싱할라 문서에 Iskoola Pota(유니코드)를 고집했다는 서술이 있다. 즉 유니코드 권고 자체는 2007년부터 있었다. | 보도·단일 출처 | [S8] |
| P6 | 2025-12 특별관보(2468-14_S)를 비롯해 2021·2023년 싱할라 관보 PDF의 검색 요약에 "w;s úfYI"처럼 깨진 라틴 문자가 보인다. **정부인쇄국 산출물에도 구형 인코딩이 남아 있을 가능성이 크다.** | 추정(스니펫 형태로 추론) | [S10] |

**판단**: 정책은 "앞으로 유니코드로 작성하라"는 것이다. 수요는 ① 구형 템플릿을 재사용해 새 문서를 만들 때 생기는 변환, ② 인쇄국 제출 전 변환에서 간접적으로 생긴다. 이 둘은 대부분 무료 웹 변환기로 개인이 처리하는 소량 작업으로 보인다(추정). 기관 단위로 구매하게 만드는 강제 조항은 확인하지 못했다.

### 2-2. 구형 폰트 문서 재고와 현재 사용 (질문 2)

| # | 누가 / 무엇을 | 규모·근거 | 태그 | 출처 |
|---|---|---|---|---|
| U1 | 정부 관보·법령(유니코드 이전 발행분) | 구형 플래그가 붙은 싱할라·타밀 PDF 200건(1,106쪽)을 조사한 결과 FM Abhaya 173건/803쪽, Bamini 13건, Kalaham 5건. "대부분의 스리랑카 관보와 유니코드 이전 법령"을 FM Abhaya 계열로 조판했다는 서술이 있다. (표본이 구형 플래그 문서라 선택 편향이 있음) | 확인된 사실(PR 원문 직접 확인. 단 개발자 자체 조사) | [S12] |
| U2 | 2017년 정부 관보 | 타밀·싱할라 구형 폰트 **20종 이상**을 사용했다. 폰트가 임베드되지 않아 텍스트 추출이 어렵다. | 보도·단일 출처(논문 요약) | [S11] |
| U3 | 정부 문서·아카이브·교육자료 전반 | "수십 년 분량의 정부 문서·아카이브·교육자료가 구형 폰트 때문에 색인·검색·기계처리가 되지 않는다"(모라투와대, 2025) | 보도·단일 출처 | [S13] |
| U4 | DTP 업계·국가기관·출판사·학위논문 | FM Abhaya는 DTP 업계에서 가장 널리 쓰인 싱할라 폰트이고, 국가기관·출판사·학부 논문의 사실상 표준이었다(검색 요약. 정확한 원 페이지는 특정하지 못함). | 보도·단일 출처 | [S14] |
| U5 | 정부 사무실(오래된 템플릿) | "정부 사무실에서 여전히 Unicode→FM 변환이 필요하다. 오래된 템플릿 기반 문서 때문"이라는 변환기 업체 블로그 주장이 있다. | 보도·단일 출처(이해관계 있는 업체) | [S15] |
| U6 | 타밀 인쇄·DTP | Bamini는 스리랑카 전통 인쇄매체의 기본 표준이라는 업체 블로그 주장이 있다. 수치는 없다. | 보도·단일 출처(업체) | [S16] |
| U7 | 디자이너·인쇄소(역방향 수요) | Adobe 포럼에서는 InDesign·Photoshop 같은 조판 SW가 싱할라 유니코드 결합을 잘 처리하지 못해, **유니코드를 FM으로 되돌려** 쓰는 관행이 보고된다. 인쇄 업계에서 구형 폰트가 오래 남는 구조적 이유다. | 보도·단일 출처(포럼 여러 건) | [S40] |
| U8 | 시험지(Department of Examinations) | 구형 폰트 사용 여부를 확인하지 못했다. | 확인 불가 | — |
| U9 | 사용 비율이나 기관 수 같은 정량 통계 | 찾지 못했다. ICTA LLI 평가보고서(2013) 본문은 열지 못했다. | 확인 불가 | [S5] |

**판단**: 재고는 주로 **PDF(관보·법령·아카이브)** 이고, 이쪽은 OCR·PDF 텍스트 추출 문제에 가깝다. 우리 강점인 **DOCX/XLSX 내부 변환**의 대상, 즉 사무실에 쌓인 Word·Excel 원본의 양은 확인하지 못했다.

### 2-3. 기존 변환기 (질문 3)

| 도구 | 유형 | 지원 폰트 | DOCX 구조 보존 | 일괄 처리 | 가격 | 태그 / 출처 |
|---|---|---|---|---|---|---|
| **pitaka.lk FM→Unicode** | 웹(브라우저 로컬 처리) | FM Abhaya, FM Malithi, Isi | **.docx 업로드 지원, "서식은 그대로 두고 글자만 유니코드로 바뀐다"고 명시** | 확인 불가 | 무료 | 보도·단일 출처(검색 요약, 페이지 열리지 않음) [S17] |
| text.sanjana.dev file-to-unicode | 웹 | FM | PDF·DOCX·TXT 입력. **서식은 유지되지 않는다고 명시**(열·줄바꿈·이미지 위치 손실) | 확인 불가 | 무료 | 보도·단일 출처 [S18] |
| myqr.lk, induwara.lk, shortme.lk, lankatexttools, si-font-converter 등 다수 | 웹(붙여넣기) | FM 계열. myqr.lk는 DL-Manel·Isi 미지원 | 없음(붙여넣기 방식이라 표가 깨질 수 있음) | 없음 | 무료 | 보도·단일 출처 [S35] |
| UCSC LTRL feconverter 계열(Open-SL / npm sinhala-unicode-coverter) | JS 라이브러리 | 구형→유니코드: DL-Manel, Bamini, Kaputa, FM-Abaya, Amalee, Thibus | 없음(텍스트만) | 개발자가 직접 구현 | 무료(라이선스 미표기) | 확인된 사실(GitHub 직접 확인) [S19][S20] |
| pandukabhaya (PyPI 1.0.1, 2025-01-24) | Python | FM Abhaya만 | 없음(텍스트·TXT) | CLI | 무료, **MIT** | 확인된 사실 [S21] |
| sinhalanorm | Python | FM-Abhaya, Damindu(실험적) | 없음 | — | 무료, **MIT** | 확인된 사실 [S22] |
| sinhala_unicode_converter (pub.dev) | Dart/Flutter | FM Abhaya, DL Manel, Kaputa, Bamini, 자동 감지 | 없음 | — | 무료 | 보도·단일 출처 [S24] |
| SanTyper | Word VBA 매크로(.bas) | DL-Manel, FM-Abhaya, Apex, Thibus | "선택한 텍스트" 단위 변환. 서식 보존 여부는 미기재 | 확인 불가 | 가격 미기재, 독점 라이선스 | 확인된 사실 [S23] |
| prabhavalabs/lipi | Rust, PDF 전용(OCR 대체) | FM Abhaya(자체 매핑) | PDF 텍스트 추출용 | 벤치 도구 | 라이선스 미표기 | 확인된 사실 [S12] |
| Azhagi+ | Windows 프로그램 | Bamini 등 타밀 인코딩 다수 | 확인 불가 | 확인 불가 | 확인 불가 | 보도·단일 출처 [S37] |
| Chrome 확장 | 브라우저 | Bamini·Kalaham→Unicode | 없음 | 없음 | 무료 | 보도·단일 출처 [S36] |
| CoolUtils Total Doc Converter | 상용 일괄 변환 | (폰트 매핑 없음) | 일반 텍스트로 내보내 서식 손실 | 있음 | 유료 | 보도·단일 출처 [S38] |
| (참고) RajTool KrutiDev↔Unicode Word/Excel 추가 기능(힌디) | MS 마켓플레이스 | 힌디 구형 폰트 | **굵게·기울임·표·정렬·레이아웃 유지, 머리글·바닥글 포함 전체 문서** 변환 주장 | "고급 일괄 기능은 구독 필요" | 무료 + 유료 기능(금액 미확인) | 보도·단일 출처 [S25] — 인도 쪽 비슷한 제품이 프리미엄 모델로 존재함 |
| (참고) geezorg DocxConverter(에티오피아 문자) | Java GUI, Docx4J | 에티오피아 구형 폰트 | 표는 테스트되지 않음 | 여러 파일 | 무료(Unlicense) | 확인된 사실 [S26] — 구현 참고용 |

**정확도 이슈(확인된 것)**
- 기존 FM-Abhaya 변환기 하나가 **토큰의 5%에서 잘못된 유니코드**를 만든다는 비교 주장이 있다(어느 변환기인지는 밝히지 않음). sinhalanorm 자체 수치는 0.02%다. 정규화가 필요한 유형은 다음과 같다: 자음 앞에 입력된 kombuva(ෙ), kombu deka 대신 kombuva 2개, yansaya·rakaransaya 앞에 입력된 모음부호, 모음부호 앞의 anusvara·visarga, 중복되거나 떠도는 ZWJ, repaya·yansaya·rakaransaya의 ZWJ와 al-lakuna 순서 — 확인된 사실 [S22]
- lipi PR: pre-base 모음부호를 자음군 뒤로 재배치하고 결합자 앞 부호를 재정렬해야 한다(예: `YS%` → ශ්‍රී). 표가 있는 페이지에서 오류율이 가장 높았다. 원문 오타는 그대로 따라온다 — 확인된 사실 [S12]
- 같은 바이트라도 FM-Abhaya와 Damindu에서 다르게 해석되므로 **폰트를 먼저 식별해야 한다**. DL-Manel·Isi는 FM과 배열이 다르다 — 보도·단일 출처 [S35] 및 검색 요약
- Bamini 웹 변환기는 "기본 매핑이라 결합자 보정이 필요할 수 있다", "공백·구두점·숫자가 어긋날 수 있다"고 스스로 밝힌다 — 보도·단일 출처 [S16]

**판단**: "무료 텍스트 변환기만 있다"는 전제는 **틀렸다**. 단일 DOCX를 구조 보존 상태로 바꾸는 무료 도구(pitaka.lk)가 이미 있다. 빈칸으로 보이는 영역은 다음과 같다(모두 미확인이지 "없음"이 확인된 것은 아니다).
- (a) 폴더 단위 대량 일괄 처리
- (b) XLSX 셀 변환
- (c) 타밀 Bamini·Kalaham DOCX의 구조 보존 변환
- (d) 혼합 폰트 문서의 런(run) 단위 자동 감지
- (e) 변환 전후 "글자 외 변경 없음" 검증 리포트

### 2-4. 지불 의사 (질문 4)

| # | 근거 | 태그 | 출처 |
|---|---|---|---|
| W1 | 변환 전용 유료 서비스나 가격표 | **확인 불가**(찾지 못함) | — |
| W2 | Fiverr 스리랑카 싱할라 타이핑 상품: "FM Abhaya 또는 유니코드로 타이핑" 가능, 가격은 "최대 $50" 패키지, 시간당 $10 번역가 사례. 변환이 아니라 재타이핑 시장이다. | 보도·단일 출처 | [S27] |
| W3 | ikman.lk 조판 인력 구인: 초급 컴퓨터 조판원 월 LKR 25,000~40,000. 변환을 사람에게 맡기는 비용의 상한 참고값이다. | 보도·단일 출처 | [S28] |
| W4 | 기관 디지털화 입찰(ICTA): 의회 문서관리시스템(3개 언어 유니코드, 아카이브 디지털화 연계, Hansard 구형 시스템), 싱할라 OCR 서비스(SLS 1134 준수), 서부 지방 18개 토지등기소 디지털화. 모두 **스캔·OCR·시스템 구축형 대형 입찰**이고 2016~2018년 문서다. 문서 변환 단독 품목은 확인하지 못했다. | 보도·단일 출처(입찰문서 요약) | [S31][S32][S33] |
| W5 | 공개 데이터 프로젝트(개인 연구자)가 관보·Hansard를 자체 파이프라인으로 유니코드화해 무료로 공개한다. 고객 후보가 아니라 무료 대체재다. | 보도·단일 출처 | [S34] |
| W6 | 구매력: 2025년 1인당 GDP 약 $5,003(사상 최고), 환율은 2026-05 기준 약 Rs 321.87/USD | 보도·단일 출처(언론 요약) | [S29][S30] |
| W7 | 인도 힌디 사례에서 무료+유료 구독(일괄 기능) 모델이 존재한다. 스리랑카에 같은 모델이 있는지는 확인하지 못했다. | 보도·단일 출처 | [S25] |

**판단**: 개인·소규모 사무실은 무료 도구와 재타이핑으로 해결하고 있다. 기관 예산은 대형 디지털화(OCR·DMS) 입찰로 집행되는데, 이는 영세 해외 팀이 진입하기 어렵다(조달 등록·현지 파트너 필요, 추정). 지불 의사는 근거가 거의 없다.

### 2-5. 기술 구현 가능성과 라이선스 (질문 5)

| # | 내용 | 태그 | 출처 |
|---|---|---|---|
| T1 | 공개 매핑: pandukabhaya(MIT, JSON 매핑. UCSC 매핑을 정제한 것), sinhalanorm(MIT, 정규화 규칙). 상업적 재사용이 가능하다. | 확인된 사실 | [S21][S22] |
| T2 | UCSC LTRL 원본 코드(2011)를 기반으로 한 Open-SL/npm은 **라이선스가 불명확하다**(LICENSE 파일 404). 그대로 재사용하지 말고 규칙을 독자 구현해야 한다. | 확인된 사실(라이선스 표기 없음 확인) | [S19][S20] |
| T3 | 구현 경로: DOCX/XLSX의 런(run)·셀 단위로 폰트명을 판별하고, 매핑과 재정렬(pre-base 모음, kombuva, ZWJ 등)을 적용한 뒤 폰트명을 유니코드 폰트(Iskoola Pota, Nirmala UI, Abhaya Libre 등)로 교체한다. 기술적으로 어렵지 않다. | 추정(기술 판단) | [S22][S23][S26] |
| T4 | 함정 ① 하나의 단어가 여러 런으로 쪼개진 경우(서식 경계)에는 재정렬이 런 경계를 넘어야 한다. ② 같은 바이트를 폰트마다 다르게 해석한다(FM / DL / Isi / Damindu). ③ 기호(Symbol) 폰트·필드코드·텍스트박스·머리글/바닥글이 누락될 수 있다. ④ 원문 오타는 그대로 남는다. ⑤ PDF는 임베드되지 않은 폰트와 표 읽기 순서 문제로 별개의 난제(OCR 영역)다. | 확인된 사실(①은 추정, ②④⑤는 [S12][S22][S11]) | [S11][S12][S22] |
| T5 | 정확도 검증용 공개 정답 말뭉치는 없다. lipi도 OCR 대비로만 측정했고 "수작업 전사 벤치마크가 필요하다"고 밝혔다. | 확인된 사실 | [S12] |

---

## 3. 평가표

| 항목 | 배점 | 점수 | 근거 |
|---|---|---|---|
| 법률·행정·관행에 따른 사용 필요성 | 20 | **11** | 회람 11/2024가 정부 문서·인쇄국 제출 문서의 유니코드 작성을 요구한다(P1·P2, 원문 미열람). 그러나 기존 문서 전환 의무·기한·예산은 근거 없음(P3). 2025년 관보에도 구형 인코딩이 남아 있어 집행력은 약한 것으로 추정(P6). |
| 반복 업무 발생 빈도 | 15 | **7** | 구형 폰트 재고는 크다(U1·U2·U3). 하지만 대부분 PDF 아카이브이고, DOCX/XLSX를 반복해서 변환하는 빈도는 근거 없음(U9). 신규 작성은 유니코드로 옮겨 가는 중이라 빈도는 줄어드는 추세로 추정. |
| 기존 업무의 불편 수준 | 15 | **7** | 붙여넣기형 도구는 표·서식이 깨진다(S18, S35). 기존 변환기의 5% 토큰 오류 주장이 있다(S22). 그러나 무료 DOCX 서식 보존 변환기가 이미 있어(S17) 불편이 크게 줄어든 상태. |
| 경쟁 상품 부족 및 차별화 가능성 | 20 | **6** | 무료 웹 변환기 10여 개, 무료 DOCX 보존 변환(pitaka.lk), MIT 라이브러리 다수. 차별화 후보(일괄·XLSX·타밀 DOCX·검증 리포트)는 공백 여부가 "확인 불가"일 뿐 수요 근거가 없음. |
| 고객의 비용 지불 의사 | 15 | **3** | 변환 유료 서비스·가격 근거 없음(W1). 대체 수단은 저가 재타이핑($50 이하, 월급 LKR 25~40k)이고, 기관 예산은 대형 OCR·DMS 입찰로 감(W4). 1인당 GDP 약 $5,000(W6). |
| 기술 구현 가능성 및 라이선스 | 10 | **7** | MIT 매핑·정규화 규칙이 있다(T1). UCSC 계열은 라이선스가 불명확해 독자 구현이 필요(T2). 재정렬·폰트 판별·런 분할 등 함정이 분명하고 정답 말뭉치가 없다(T4·T5). |
| 기존 엔진 재사용 가능성 | 5 | **4** | DOCX/XLSX 런·셀 단위 조작과 "지정 영역 외 무변경 검증"을 그대로 "글자 외 무변경 검증"으로 전용할 수 있다(추정). 템플릿 채우기는 이 시장에서 수요 근거가 없다. |
| **합계** | **100** | **45** | **판정: 50 미만 → 중단(Drop)** |

---

## 4. 권고

**권고: 개발 중단(Drop).**

이유는 세 가지다.
1. 핵심 가치제안인 "구조 보존 DOCX 변환"이 이미 무료로 제공되고 있다(pitaka.lk, 브라우저 로컬 처리).
2. 정책은 신규 작성만 규정하며, 기존 문서 전환 예산이나 의무는 확인되지 않았다.
3. 유료 지불 근거가 없다. 돈도 시간도 없는 팀이 현지 기관 영업이나 조달 등록까지 감당하기는 어렵다.

Drop 판정이므로 MVP는 제안하지 않는다. 다만 **재진입 조건**(이 중 하나가 확인되면 65점 이상으로 재평가할 수 있다)은 다음과 같다.
- (a) 회람 11/2024 원문 또는 후속 회람에 **기존 문서 전환 의무나 기한**이 있음
- (b) 정부기관·법률사무소·출판사가 **DOCX/XLSX 수백 건 이상 일괄 변환**을 유료로 발주한 사례(입찰공고, 견적 요청)
- (c) pitaka.lk 등 무료 도구가 **일괄 처리·XLSX·타밀 DOCX를 지원하지 않는다는 것이 직접 확인**되고, 그 공백에 대한 실제 불만 게시물(Facebook 그룹 등)이 다수 확인됨

참고로, 재진입하게 될 경우 가장 작은 차별화 범위는 다음과 같다. "폴더 단위 DOCX/XLSX 일괄 변환(FM Abhaya + Bamini) + 런 단위 폰트 자동 감지 + 변환 전후 '글자 외 변경 없음' 검증 리포트"를 MIT 매핑 기반으로 독자 구현하는 오프라인 CLI다. 지금은 만들지 않는다.

---

## 5. 추가 확인 필요사항

1. 회람 11/2024 영어 원문(pubad.gov.lk PDF)의 정확한 조항 문구: 의무인지 권고인지, 기존 문서 언급이 있는지, 기한이 있는지. 이 세션에서는 `.lk` 도메인 접근이 막혀 열지 못했다. 네트워크 설정에서 pubad.gov.lk를 허용해야 한다.
2. pitaka.lk 변환기의 실제 한계: 표·텍스트박스·머리글/바닥글, 다중 파일, XLSX, DL-Manel·Kaputa, 타밀 지원 여부. 샘플 파일로 직접 시험해야 한다(페이지 접근 불가로 미시험).
3. 정부인쇄국의 유니코드 원고 접수 실태, 그리고 2025~2026년 관보의 구형 인코딩 비율(관보 PDF 폰트 정보 표본 분석).
4. 시험국(Department of Examinations)과 NIE 교재, 법원·법률사무소에서 쓰는 폰트. 근거를 찾지 못했다.
5. Facebook 그룹·ikman.lk의 "Unicode convert" 유료 서비스 게시물과 가격. 검색엔진에 노출되지 않아 미확인.
6. ICTA·ICTA 후속 조직(또는 디지털경제부)의 현행 디지털화 입찰 중 "문서 변환" 단독 품목 존재 여부, 그리고 스리랑카 공공조달에 외국 소규모 사업자가 참여할 수 있는 조건.
7. 인도 RajTool(KrutiDev) 유료 구독 가격과 가입자 규모. 비슷한 시장에서 지불 의사를 가늠하는 참고값이다(marketplace.microsoft.com 접근 불가).

---

## 출처 (접근일: 모두 2026-12-09)

표기: [직접 열람] = WebFetch로 원문 확인 / [검색 요약만] = 페이지가 열리지 않아(DNS 차단·403) 검색엔진 요약에만 의존

- [S1] Public Administration Circular 11/2024 (English PDF) — https://pubad.gov.lk/web/images/circulars/2024/E/1731408277-11-2024-e.pdf (타밀어판: https://pubad.gov.lk/web/images/circulars/2024/T/1731408277-11-2024-t.pdf) [검색 요약만, 페이지 열리지 않음]
- [S2] pubad.gov.lk Circular Manager (11/2024 목록) — https://pubad.gov.lk/web/index.php?option=com_circular&view=circular&cid=2128&Itemid=176&lang=en [검색 요약만]
- [S3] guruwaraya.lk, "Circular - Use Unicode Fonts in Government Sector" (2024-11-16 게시) — https://www.guruwaraya.lk/2024/11/circular-use-unicode-fonts-in.html [검색 요약만]
- [S4] 공공행정부 2024 성과보고서(의회 제출) — https://www.parliament.lk/uploads/documents/paperspresented/1758087617074997.pdf [검색 요약만]
- [S5] ICTA Local Languages Initiative — https://www.icta.lk/local-languages-initiative ; LLI 평가보고서(2013) https://www.icta.lk/icta-assets/uploads/2016/03/LLI-ICTA-Evaluation-Final-Report-12-12-2013.pdf [검색 요약만]
- [S6] ICTA, Guide to creating Sinhala and Tamil Unicode fonts — https://www.icta.lk/icta-assets/uploads/2016/01/1090_Guide%20to%20creating%20Sinhala%20and%20Tamil%20Unicode%20fonts.pdf [검색 요약만]
- [S7] ICTA, Procurement of Sinhala and Tamil Unicode Fonts — https://www.icta.lk/icta-assets/uploads/2016/06/Procurement-of-Sinhala-and-Tamil-Unicode-Fonts-Tamil.pdf [검색 요약만]
- [S8] universalacceptance.lk, "Sinhala Digitization and Sinhala and Tamil Content on the Internet" — https://universalacceptance.lk/?p=7 [검색 요약만, 페이지 열리지 않음]
- [S9] Daily FT, "Introduction to Unicode and how to type and store in Sinhala using Unicode fonts" (2025-01-10) — https://ft.lk/opinion/Introduction-to-Unicode-and-how-to-type-and-store-in-Sinhala-using-Unicode-fonts/14-693745 [검색 요약만, 페이지 열리지 않음]
- [S10] 정부인쇄국 특별관보 2468-14 (2025-12, 싱할라) — https://www.documents.gov.lk/view/extra-gazettes/2025/12/2468-14_S.pdf ; 2021-04-02 https://www.documents.gov.lk/view/gazettes/2021/4/2021-04-02(I-III)S.pdf ; 2023-09-29 https://www.documents.gov.lk/view/gazettes/2023/9/2023-09-29(I-III)S.pdf [검색 요약만]
- [S11] arXiv 2109.05952 (Tesseract를 활용한 스리랑카 정부 문서 텍스트 추출) — https://arxiv.org/pdf/2109.05952.pdf [검색 요약만]
- [S12] prabhavalabs/lipi PR #4 "convert FM Abhaya legacy-font pages instead of OCRing them" (2026-10-08) — https://github.com/prabhavalabs/lipi/pull/4 [직접 열람]
- [S13] 모라투와대 저장소 논문(2025) — https://dl.lib.uom.lk/bitstreams/7ca89c22-9bd1-4e62-a7a5-8c1a575cb6de/download [검색 요약만]
- [S14] Abhaya Libre 관련 — https://groups.google.com/g/googlefonts-discuss/c/ET5kBjYxDiY , https://www.cdnfonts.com/abhaya-libre-2.font (FM Abhaya 보급 서술. 요약 원문이 둘 중 어느 쪽인지는 특정하지 못함) [검색 요약만]
- [S15] unicodesinhala.com, "Unicode to FM Font Converter" 블로그 — https://unicodesinhala.com/blog/unicode-to-fm-font-converter/ [검색 요약만, 업체 주장]
- [S16] fonttamil.com, Bamini→Unicode 및 Bamini 역사 블로그 — https://fonttamil.com/bamini-unicode.html , https://fonttamil.com/blog/history-of-bamini-font.html [검색 요약만, 업체 주장]
- [S17] pitaka.lk, "FM to Unicode Converter - FM, Isi, Word .docx" — https://pitaka.lk/tools/unicode/fm-to-unicode/ [검색 요약만, 페이지 열리지 않음]
- [S18] text.sanjana.dev file-to-unicode — https://text.sanjana.dev/file-to-unicode [검색 요약만]
- [S19] Open-SL/sinhala-unicode-converter — https://github.com/Open-SL/sinhala-unicode-converter [직접 열람. LICENSE 경로는 404]
- [S20] npm sinhala-unicode-coverter (UCSC LTRL 크레딧) — https://npmjs.com/package/sinhala-unicode-coverter [403, 검색 요약만]
- [S21] PyPI pandukabhaya 1.0.1 — https://pypi.org/project/pandukabhaya/ [직접 열람]
- [S22] RavinduPabasara/sinhalanorm — https://github.com/RavinduPabasara/sinhalanorm [직접 열람]
- [S23] sggraphics2009-cmd/SanTyper — https://github.com/sggraphics2009-cmd/SanTyper [직접 열람]
- [S24] pub.dev sinhala_unicode_converter — https://pub.dev/packages/sinhala_unicode_converter/changelog [검색 요약만]
- [S25] Microsoft Marketplace, RajTool KrutiDev/DevLys↔Unicode Word·Excel 추가 기능 — https://marketplace.microsoft.com/en-us/product/WA200010318 [검색 요약만, 페이지 열리지 않음]
- [S26] geezorg/DocxConverter — https://github.com/geezorg/DocxConverter [직접 열람]
- [S27] Fiverr 싱할라 타이핑 상품 예 — https://fiverr.com/thusithtyping/do-fast-and-accurate-sinhala-english-typing-and-data-entry , https://www.fiverr.com/website1235 [검색 요약만]
- [S28] ikman.lk 컴퓨터 조판원 구인 — https://ikman.lk/en/ads/i/nikaweratiya/data-entry-jobs/computer-type-setter [검색 요약만]
- [S29] Newswire, 2025 1인당 GDP $5,003 — https://www.newswire.lk/zcdc (같은 내용: https://www.ft.lk/front-page/Per-capita-GDP-hits-all-time-high-of-5-003-in-2025/44-791010) [검색 요약만]
- [S30] Ada Derana Biz, 2026 루피 3.6% 절하, 5/11 Rs 321.87 — https://bizenglish.adaderana.lk/sri-lankan-rupee-depreciates-3-6-against-us-dollar-in-2026/ [검색 요약만]
- [S31] ICTA, 의회 문서관리시스템 Brief of Scope (2017) — https://www.icta.lk/icta-assets/uploads/2017/04/Brief-of-Scope.pdf [검색 요약만]
- [S32] ICTA, Scope of Services OCR Sinhala — https://www.icta.lk/icta-assets/uploads/2016/05/Scope-of-Services-Optical-Character-Recognition-Sinhala.pdf [검색 요약만]
- [S33] ICTA, 서부 지방 18개 토지등기소 디지털화 입찰문서 (2018) — https://www.icta.lk/icta-assets/uploads/2018/07/New-Bidding-Document-Digitization-of-18-Land-Registries-in-Western-PB....pdf [검색 요약만]
- [S34] arXiv 2510.04124, Sri Lanka Document Datasets — https://arxiv.org/abs/2510.04124v5 [검색 요약만]
- [S35] myqr.lk FM Abhaya to Unicode — https://myqr.lk/fm-abhaya-to-unicode ; si-font-converter https://www.si-font-converter.com/ ; lankatexttools https://lankatexttools.com/ [검색 요약만]
- [S36] Chrome 웹스토어 Bamini/Kalaham→Unicode 확장 — https://chrome.google.com/webstore/detail/detail/eacamggmnpoaaailjlpjldeodmmmcegd/support [검색 요약만]
- [S37] Softpedia, Azhagi+ 변경 이력 — https://www.softpedia.com/progChangelog/Azhagi-Changelog-254660.html [검색 요약만]
- [S38] CoolUtils Total Doc Converter, Word to Unicode — https://www.coolutils.com/TotalDocConverter/Word-to-Unicode [검색 요약만]
- [S39] 콜롬보대학교 "using unicode" 안내 — https://cmb.ac.lk/using-unicode [검색 요약만]
- [S40] Adobe Community, InDesign/Illustrator 싱할라 입력 및 FM 폰트 스레드 — https://community.adobe.com/t5/indesign-discussions/how-do-i-type-in-sinhala-adobe-indesign-or-illustrator-2020/m-p/11779747 , https://community.adobe.com/t5/photoshop-elements-discussions/distortion-when-using-sinhala-fonts-in-pse/td-p/14559269 [검색 요약만]
