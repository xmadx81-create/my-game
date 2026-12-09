# 팀 E: 신규 국가·틈새시장 발굴 스크리닝 보고서

- 작성일: 2026-12-09
- 범위: 이미 다룬 시장(한국 HWP/HWPX, 일본 이치타로 JTD, 스리랑카 싱할라·타밀 레거시 폰트, 네팔 Preeti)은 제외
- 전제: 우리 엔진은 (1) 오피스 문서 서식에 스프레드시트 데이터를 채우고, (2) 지정 필드 밖이 바뀌지 않았는지 검증하며, (3) 형식 감지와 (4) 일괄 생성을 지원한다.
- 평가 기준: 과제에서 준 7개 항목 100점 척도. 근거가 없으면 낮은 점수를 주고 "근거 없음"으로 적었다. 80점 이상은 개발, 65~79점은 PoC와 수요 추가 확인, 50~64점은 보류, 50점 미만은 제외다.

---

## 0. 핵심 요약 (결론 먼저)

**21개 후보를 심사했고, 개발(80점 이상)에 해당하는 후보는 없다. PoC 기준(65점 이상)을 넘은 후보는 1개다.**

| 순위 | 후보 | 점수 | 판정 | 한 줄 요약 |
|---|---|---|---|---|
| 1 | **튀르키예 UYAP UDF(법원 전자소송 문서 형식)** | **71** | PoC + 수요 확인 | 등록 변호사가 약 20.7만 명이고, 전자서명 청원서는 UDF여야 한다는 설명이 여러 곳에 있다. 변환기는 많지만 "엑셀 → UDF 서식 일괄 생성 + 비필드 변경 검증" 제품은 찾지 못했다. |
| 2 | 몽골 공문서 키릴·전통 몽골문자 이중 표기 의무 | 63 | 보류(관찰) | 2025-01-01부터 법적 의무가 시행됐지만 문자 변환 정확도(연구 수준 약 92~94%), 세로쓰기 렌더링, 지불 주체에 대한 근거가 약하다. |
| 3 | 대만 정부 ODF(CNS 15251) 표준 문서 정책 | 62 | 보류 | 정책은 확실하지만 정부가 무료 ODF 도구(서식 필드 마법사 포함)를 이미 배포한다. 문서 검측 도구도 정부가 직접 만들 계획이라 유료 수요가 불분명하다. |

- **우선 권고:** 튀르키예 UDF로 2주짜리 기술 PoC를 진행하고, 고객 접촉 없이 할 수 있는 수요 확인(앱스토어 리뷰, 커뮤니티 글 분석)을 병행한다. 몽골과 대만은 3~6개월 단위로 정책 진행 상황만 관찰한다.
- **전자세금계산서 계열은 모두 붐빈다.** 독일 XRechnung/ZUGFeRD, 폴란드 KSeF, 이탈리아 FatturaPA, 브라질 NF-e, 멕시코 CFDI가 해당한다. 법적 강제성과 반복성은 최고 수준이지만, 독일만 봐도 한 비교 사이트가 84개 업체를 다룬다. 정부 무료 도구나 인증사업자(PAC) 제도도 있다. 경쟁 점수가 1~2점이라 소규모 팀에는 맞지 않는다.
- **레거시 폰트 변환 계열은 대부분 제외했다.** 인도 Kruti Dev, 방글라데시 Bijoy, 미얀마 Zawgyi, 크메르 Limon, 베트남 TCVN3/VNI, 에티오피아 Ge'ez 레거시 폰트가 여기에 속한다. 공통 이유는 세 가지다. (a) 정부가 이미 유니코드를 의무화해 레거시는 "보관 문서 일회성 변환" 수요로 줄었다. (b) 무료 변환기가 많다. (c) 반복적인 서식 생성 수요가 약하다.

---

## 1. 조사 방법과 한계

### 1.1 방법
- 후보마다 현지어(튀르키예어, 중국어 번체·간체, 몽골어, 벵골어, 베트남어, 폴란드어, 독일어, 이탈리아어, 포르투갈어, 스페인어, 우크라이나어)와 영어로 WebSearch를 실행했다.
- 후보별로 형식과 불편, 피할 수 없는 이유, 기존 도구(일괄 처리·구조 보존·서식 채우기 해결 여부), 유료 수요 근거, 기술·라이선스 가능성을 정리하고 점수를 매겼다.
- 주장마다 아래 신뢰도 태그를 붙였다(3장).
  - **[확인된 사실]**: 정부·공공기관·표준 문서 같은 1차 출처가 검색 결과에서 확인되고, 다른 출처와 모순이 없는 경우
  - **[보도·단일 출처]**: 언론 보도, 업체·개인 사이트, 단일 출처에만 있는 경우
  - **[추정]**: 조사자의 추론
  - **[확인 불가]**: 찾지 못했거나 출처끼리 충돌하는 경우

### 1.2 한계 (중요)
1. **WebFetch로 원문을 직접 열 수 없었다.** 처음 시도한 imer.av.tr과 kadimhukuk.com.tr 두 곳이 세션 네트워크 정책 때문에 접속되지 않았다(호스트 미허용). 그래서 이후에는 원문을 열지 않고 **WebSearch가 돌려준 검색 결과 요약과 발췌만 근거로 썼다.** 이 보고서의 인용과 수치는 검색 요약 단계의 내용이다. 의사결정에 쓰기 전에 원문 대조가 필요하다. 원문을 보려면 해당 호스트를 세션 네트워크 설정에서 허용해야 한다.
2. 고객 인터뷰, 가입, 문의, 구매를 하지 않았다(과제 규칙). 그래서 "지불 의사" 항목은 공개된 가격이나 유료 상품이 존재하는지 정도로만 판단했고, 점수는 대체로 낮게 잡았다.
3. 시장 규모(사용자 수, 매출)는 튀르키예 변호사 수를 빼면 신뢰할 만한 수치를 거의 찾지 못했다.
4. 러시아(1C)는 실제 검색을 하지 않았다. 제재와 결제 위험을 이유로 사전 제외했으며, 해당 판단은 [추정]이다.
5. 점수는 상대 비교용 스크리닝 점수다. 같은 증거로도 평가자에 따라 ±5점 정도 달라질 수 있다.

---

## 2. 후보별 요약표

배점 순서는 다음과 같다. 필요성 20, 반복 15, 불편 15, 경쟁 부족·차별화 20, 지불 15, 기술·라이선스 10, 엔진 재사용 5.

| # | 국가 | 형식 | 핵심 페인 | 경쟁 상황 | 필요성 | 반복 | 불편 | 경쟁 | 지불 | 기술 | 재사용 | **합계** | 판정 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 튀르키예 | UYAP UDF(.udf, ZIP+content.xml) | 법원 제출 청원서를 정부 전용 편집기로 작성해야 함. Word→UDF 변환, Mac 출력 문제 | 무료 웹 변환기 여러 개, 유료 앱(연 $19.99), PyPI 초기 라이브러리. 엑셀 기반 일괄 서식 생성은 찾지 못함 | 17 | 13 | 11 | 11 | 8 | 7 | 4 | **71** | PoC |
| 2 | 몽골 | 공문서 키릴+전통 몽골문자 이중 표기 | 세로쓰기 문자, 1:1이 아닌 변환, 공무원 준비 부족 | 변환기는 있으나 정확도 문제. 서식 일괄 도구는 찾지 못함 | 17 | 11 | 12 | 11 | 5 | 4 | 3 | **63** | 보류 |
| 3 | 대만 | ODF(CNS 15251, .odt/.ods) 정부 표준 | MS Office 문서를 ODF로 바꿀 때 서식 깨짐 | 정부 무료 도구(서식 필드 마법사 포함), LibreOffice 메일 머지, 학교용 모듈 | 16 | 11 | 9 | 7 | 6 | 9 | 4 | **62** | 보류 |
| 4 | 독일 | XRechnung/ZUGFeRD 전자세금계산서 | 2025 수신, 2027·2028 발행 의무 | 매우 붐빔(한 비교에 84개 업체) | 19 | 14 | 6 | 2 | 11 | 7 | 1 | 60 | 보류 → **경쟁 과밀로 제외 권고** |
| 5 | 폴란드 | KSeF 구조화 전자세금계산서 | 2026-02/04, 2027-01 단계별 의무 | 은행, 회계 SaaS, 정부 무료 앱 | 19 | 14 | 7 | 2 | 10 | 7 | 1 | 60 | 보류 → **제외 권고** |
| 6 | 중국 | OFD(GB/T 33190) 공문 형식 | 공문 저장·교환·보관 표준. 서식 채우기 방식이 까다로움 | 数科·福昕·金山 등 대형 업체, 신창(信创) 조달 | 17 | 12 | 8 | 3 | 9 | 4 | 3 | 56 | 보류 → **진입 장벽으로 제외 권고** |
| 7 | 튀르키예 | e-Yazışma 패키지(.eyp) | 공공기관 공식 서신 패키지(ZIP+메타데이터+CAdES 서명) | 기관용 EBYS 업체, 정부 지침 기반 .NET/Java API | 16 | 12 | 6 | 6 | 6 | 5 | 3 | 54 | 보류(UDF의 인접 확장 후보) |
| 8 | 이탈리아 | FatturaPA XML | 2019년부터 전자세금계산서 의무 | 국세청 무료 웹·PC·앱 도구와 다수 민간 업체 | 19 | 14 | 4 | 1 | 8 | 7 | 1 | 54 | **제외 권고**(성숙 시장) |
| 9 | 브라질 | NF-e | 전자 송장 의무 | 2016년 기준 발행량 90% 이상이 상용 솔루션 | 19 | 14 | 4 | 1 | 9 | 5 | 1 | 53 | **제외 권고** |
| 10 | 멕시코 | CFDI 4.0 | 전자 송장 의무, PAC(인증사업자) 경유 | PAC 인가 제도와 다수 업체 | 19 | 14 | 4 | 1 | 9 | 4 | 1 | 52 | **제외 권고** |
| 11 | 우크라이나 | 국세청(ДПС) 전자보고 XML | 보고서 제출 | M.E.Doc, Сота 등 기존 강자. 전시 상황 | 18 | 12 | 5 | 2 | 7 | 4 | 1 | 49 | 제외 |
| 12 | 인도 | Kruti Dev 등 레거시 힌디 폰트 | 레거시 문서, 일부 시험·관공서 관행 | 유료 Office 추가 기능, 무료 웹 변환기 다수 | 8 | 8 | 9 | 5 | 7 | 9 | 3 | 49 | 제외 |
| 13 | 대만 | 전자공문 DI(XML) 교환 형식 | 기관 간 공문 교환 | 기관 공문 시스템에 내장. 민간 일괄 도구는 찾지 못함 | 15 | 12 | 5 | 4 | 5 | 5 | 3 | 49 | 제외 |
| 14 | 방글라데시 | Bijoy/SutonnyMJ 레거시 벵골어 | 관공서·인쇄소의 레거시 사용 | 무료 변환기 다수(docx 일괄 처리 포함). Bijoy 권리 분쟁 이력 | 8 | 9 | 9 | 5 | 5 | 6 | 3 | 45 | 제외 |
| 15 | 카자흐스탄 | 키릴→라틴 문자 전환(2031) | 공문서 문자 전환 | 기한이 여러 번 연기됨. 변환기 존재 | 8 | 4 | 6 | 7 | 3 | 8 | 3 | 39 | 제외(관찰) |
| 16 | 크메르(캄보디아) | Limon/ABC 레거시 | 레거시 문서 | khmerconverter, npm, TECkit | 4 | 5 | 8 | 7 | 3 | 8 | 2 | 37 | 제외 |
| 17 | 에티오피아 | Power Ge'ez/Visual Ge'ez 레거시 | 레거시 Word 문서 | 오픈소스 DocxConverter | 4 | 5 | 8 | 8 | 2 | 7 | 2 | 36 | 제외 |
| 18 | 라오스 | Saysettha 등 레거시 → Phetsarath OT | 표준 폰트 전환 | 의무 근거가 약함 | 6 | 4 | 6 | 8 | 2 | 7 | 2 | 35 | 제외 |
| 19 | 미얀마 | Zawgyi → 유니코드 | 혼재 인코딩 | Google myanmar-tools 무료. 정부는 2019년 전환 | 4 | 6 | 9 | 6 | 2 | 6 | 2 | 35 | 제외 |
| 20 | 베트남 | TCVN3/VNI 레거시 | 보관 문서만 해당 | 법령이 유니코드 Times New Roman 의무. 무료 변환기 | 3 | 4 | 7 | 5 | 3 | 9 | 3 | 34 | 제외 |
| 21 | 홍콩·대만 | Big5/HKSCS 레거시 | 보관 문서 인코딩 | 유니코드로 이미 이행 | 3 | 3 | 5 | 6 | 2 | 8 | 2 | 29 | 제외 |
| — | 러시아 | 1C 내보내기, 정부 XML | 본 조사에서 검증하지 않음 | 근거 없음 | 근거 없음 | — | — | — | — | — | — | 미채점 | 제외(제재·결제 위험, [추정]) |

> **경쟁 과밀 보정 의견:** 4·5·6·8·9·10번은 점수로는 "보류"나 50점대지만 경쟁 점수가 1~3점이다. 돈과 시간이 없는 팀에는 사실상 진입이 불가능하다고 판단해 "제외 권고"로 표시했다. 이 보정은 과제 기준표에 없는 팀 E의 판단이다. 최종 결정은 기준표 점수를 우선한다.

---

## 3. 상위 3개 후보 상세

### 3.1 [1위] 튀르키예 UYAP UDF 문서 — 71점, PoC 권고

**형식과 불편**
- UDF는 튀르키예 법무부의 전자사법시스템 UYAP 전용 문서 형식이다. Word나 PDF로 바로 열리지 않고, 법무부의 UYAP Doküman Editörü가 필요하다. [보도·단일 출처, S1·S3]
- UYAP Doküman Editörü는 법무부가 무료로 제공하고 Flathub(리눅스)에도 배포된다. [확인된 사실, S11]
- UDF는 content.xml을 담은 ZIP 기반 형식이라는 설명이 LibreOffice 포럼, PyPI 라이브러리, npm 패키지 설명에서 일치한다. [보도·단일 출처(복수의 비공식 출처가 일치), S9·S10·S16] 공식 기술 명세는 찾지 못했다. [확인 불가]
- 튀르키예변호사협회(TBB) 정보학위원회의 UYAP 개선 제안 보고서에는 UYAP Editör에 각주 추가가 필요하다는 점, Mac에서 출력이 안 된다는 점 같은 불편이 실려 있다. [확인된 사실(TBB 보고서), S6]

**피할 수 없는 이유**
- "UYAP 포털로 청원서를 보내려면 반드시 UYAP Doküman Editörü로 작성한, 전자서명된 UDF여야 한다", "UDF 외 형식에서는 전자서명이 동작하지 않아 Word·PDF 청원서를 보낼 수 없다"는 설명이 여러 변호사 사이트에 있다. [보도·단일 출처, S2·S1] 이를 직접 규정한 법무부 원문은 찾지 못했다. [확인 불가]
- 첨부 서류는 jpg, tif, png, pdf로 올릴 수 있다는 법무부 지침이 있다. 즉 본문 청원서와 첨부 형식은 구분된다. [확인된 사실, S4] 헌법재판소 개인 청구 지침도 pdf와 함께 udf를 허용 형식으로 적고 있다. [확인된 사실, S5]
- 개편된 UYAP Avukat Portal은 2024-10-01부터 새 화면만 운영하며, udf 문서를 내려받지 않고 볼 수 있다. [보도·단일 출처, S18 계열. 검색 요약에서는 정확히 어느 출처의 문장인지 구분되지 않아 원문 확인이 필요함]

**반복 빈도와 시장 규모**
- TBB 집계 기준 등록 변호사는 206,678명이다(2025년 기준. 기사마다 기준일 표기가 2025-01-31과 2025-12-31로 엇갈림). 5년 동안 약 44% 늘었고, 약 절반이 이스탄불·앙카라 변호사회 소속이다. [보도·단일 출처(언론이 TBB 수치를 인용), S7]
- 집행(icra) 사건은 대량 반복 업무다. 일괄 집행 개시는 법무부 e-takip XML로 할 수 있고, 업체 소프트웨어가 XML을 만들어 낸다. [확인된 사실, S12; 보도, S13] **즉 "집행 개시" 자체는 XML 경로가 있어 우리 엔진이 맡을 영역이 아니다.** [추정] 우리 영역은 개시 이후 반복되는 각종 청원서(UDF)다. [추정]
- TBB의 İCRATEK 시스템이 UYAP와 연동되며 변호사 5만 명에게 서비스한다는 기록이 있다. 이미 무료나 저가로 협회가 제공하는 도구가 있다는 뜻이다. [확인된 사실(TBB 문서), S14]

**기존 도구와 해결 범위**

| 도구 | 일괄 처리 | 구조 보존 | 서식 채우기(엑셀→다건) | 근거 |
|---|---|---|---|---|
| UYAP Doküman Editörü(정부, 무료) | 근거 없음 | 원본 | 근거 없음(UYAP 기본 서식 필드는 있음) | S11, S1 |
| imer.av.tr UDF 도구 모음(웹, 무료, 브라우저 처리라고 주장) | UDF→Word 다건 변환 있음 | 자기 주장 | 없음 | S3 |
| kazimceylan.av.tr 온라인 UDF 편집기 | 1건씩 | — | 없음 | S1 |
| UDF Pro iOS 앱(연 $19.99, 24시간 $1.99) | — | — | 없음 | S8 |
| udf-tools(PyPI 0.1.0, DOCX→UDF) | 라이브러리 | 검증 안 됨 | 직접 구현해야 함 | S9 |
| 업체 사무소 관리 SW(Sinerji 등) | 근거 없음 | 근거 없음 | 근거 없음 | S15 |

- "엑셀 데이터 → UDF 서식 다건 생성 + 필드 밖 무변경 검증"을 하는 제품은 검색에서 찾지 못했다. [확인 불가: 없다는 뜻이 아니라 찾지 못했다는 뜻]
- 다만 무료 웹 도구가 2025~2026년에 빠르게 늘고 있다. 변환 기능만으로는 차별화가 안 된다. [추정, S1·S3·S8·S16]

**유료 수요 근거**
- 유료 UDF 앱이 연 $19.99에 판매되고 있다. 가격은 낮지만 "UDF 불편에 돈을 낸다"는 최소한의 근거다. [확인된 사실(스토어 등록 정보), S8] 다운로드 수나 매출은 [확인 불가]이다.
- 소규모 사무소에는 월 구독료가 부담이라는 변호사 글이 있다. 가격 민감도가 높다. [보도·단일 출처, S15]
- 우리가 노릴 만한 고객은 대량 사건을 처리하는 집행 전문 사무소, 은행·통신사 채권추심 위임 사무소, 공공기관 소속 변호사다. [추정] 이들의 지불 의사를 보여 주는 직접 근거는 없다. [근거 없음]

**기술·라이선스 가능성**
- 형식이 ZIP+XML이라 HWPX와 구조가 비슷하다. 우리 엔진의 서식 채우기와 비필드 diff 검증 구조를 재사용할 가능성이 높다. [추정]
- 공식 명세가 없어 리버스 엔지니어링으로 호환시켜야 한다. 편집기 사용권 조건에 형식 분석 제한이 있는지는 [확인 불가]이다.
- 전자서명은 변호사 본인의 e-imza로 UYAP Editör나 포털에서 해야 한다. 우리 제품은 "서명 전 UDF 초안 일괄 생성"까지만 맡는 것이 안전하다. [추정]
- 의뢰인 개인정보(KVKK)가 들어 있으므로 로컬이나 브라우저 처리가 사실상 필수다. 경쟁 도구도 "브라우저 내 처리"를 내세운다. [추정, S3]

**점수 근거:** 필요성 17(여러 출처가 UDF 필수를 말하지만 법무부 원문은 미확인), 반복 13(변호사 20만 명 이상, 일상 업무), 불편 11, 경쟁 11(변환기는 붐비고 일괄 서식 생성은 비어 있음), 지불 8(저가 유료 앱만 확인), 기술 7, 재사용 4. **합계 71.**

**권고 PoC(2주, 외부 접촉 없음)**
1. 공개 배포된 UYAP Editör로 샘플 UDF를 만들고 content.xml 구조를 분석한다. 표, 굵게, 들여쓰기, 머리글을 포함한다.
2. 엑셀 3행으로 청원서 서식 3종을 일괄 생성한다. 만든 UDF가 UYAP Editör에서 열리는지, 필드 밖 무변경 검증이 통과하는지 확인한다.
3. 수요는 앱스토어 리뷰, Ekşi Sözlük 같은 공개 커뮤니티, 변호사 블로그의 공개 글에서 "toplu", "şablon", "Excel" 언급 빈도를 세는 방식으로만 확인한다.

---

### 3.2 [2위] 몽골 공문서 이중 문자(키릴+전통 몽골문자) — 63점, 보류(관찰)

**형식과 불편**
- 몽골어법(2015) 일부 조항이 2025-01-01부터 시행되어, 국가·지방자치기관이 공문을 키릴 문자와 전통 몽골문자로 함께 작성하기 시작했다. [확인된 사실(현지 보도와 법령 DB), S20·S21]
- 시행은 "국가문자 프로그램을 단계적으로 시행하고 준비를 갖춘 뒤"라는 단서가 붙은 단계적 방식이다. [확인된 사실, S20·S21]
- 신분증, 출생·혼인 증명서, 졸업장 같은 정부 발급 문서에도 두 문자가 표기된다는 보도가 있다. [보도·단일 출처, S22·S23]
- 2025년 초부터 쓸 국가기관 공식 서식(бланк)과 옥외 표기 지침이 승인됐다. [보도·단일 출처, S25]
- 2021년 통계청 설문에서 공무원 46.3%가 이중 문자 공문 작성 준비가 안 됐다고 답했다는 보도가 있다. [보도·단일 출처, S24]

**피할 수 없는 이유:** 법률 조항이다. [확인된 사실, S21] 실제 기관별 이행률과 제재 여부는 [확인 불가]이다.

**기존 도구와 한계**
- 키릴→전통 문자 변환은 1:1 대응이 아니다. 연구용 신경망 변환 모델 정확도는 약 91.9~94.3% 수준으로 보고됐다. [보도·단일 출처(학술지), S26]
- 기존 온라인 변환기는 대문자 단어를 인식하지 못하고 후치사에서 오류가 많다는 평가가 있다. [보도·단일 출처, S27]
- 유니코드 몽골문자 인코딩이 오피스 프로그램에서 필요한 문자를 다 넣지 못한다는 문제가 유니코드 문서로 제기됐다. [보도·단일 출처, S28] 내몽골의 Menksoft 코드는 사실상 국제 표준처럼 쓰인다는 설명이 있다. [보도·단일 출처, S29]
- "공식 서식 + 엑셀 데이터 → 이중 문자 공문 일괄 생성" 제품은 찾지 못했다. [확인 불가]

**유료 수요 근거:** 몽골 공공조달에서 몽골문자 변환 소프트웨어 입찰을 찾지 못했다. [근거 없음] 국가 규모가 작아 시장도 작을 가능성이 크다. [추정]

**기술·라이선스:** 세로쓰기 렌더링, 위치별 자형, 폰트 라이선스, 변환 오류를 사람이 검수하는 절차가 필수다. 우리 엔진은 키릴 필드 채우기와 검증만 그대로 쓸 수 있고, 전통 문자 생성은 새로 개발해야 한다. [추정]

**점수 근거:** 필요성 17, 반복 11, 불편 12, 경쟁 11(서식 일괄 도구는 찾지 못함, 근거는 약함), 지불 5(근거 없음), 기술 4, 재사용 3. **합계 63.**
**권고:** 지금 개발하지 않는다. 2026~2027년 기관 이행 상황, 정부 표준 서식 배포, 정부 조달을 관찰한다. 현지 변환 엔진 업체와 제휴할 수 있으면 재평가한다.

---

### 3.3 [3위] 대만 정부 ODF(CNS 15251) 표준 문서 — 62점, 보류

**형식과 불편**
- 행정원은 2015-01-01(민국 104년)부터 ODF-CNS15251을 정부 문서 표준 형식으로 추진했다. 현재는 디지털발전부의 4기 실시계획(2024~2027, 민국 113~116년)이 진행 중이다. [확인된 사실(정부 계획 문서), S31]
- 4기 계획은 적용 범위를 "기업과 정부 소프트웨어 응용"으로 넓히고 ODF 문서 검측 도구를 만들겠다고 밝혔다. [확인된 사실, S31]
- 편집 가능한 대외 문서는 ODF, 편집 불가 문서는 PDF가 원칙이다. 일부 기관은 MS Office를 더 사지 않고 공문 첨부를 PDF나 ODF로 하도록 요구한다. [확인된 사실(위생복리부 등 기관 계획), S37]
- MS Office 문서를 ODF로 바꾸면 서식이 깨지는 원인(공백으로 맞춘 배치, 특수 폰트, 이미지 위치)과 "그냥 다른 이름으로 저장하지 말라"는 기관·학교 안내가 많다. 불편이 실재한다는 간접 근거다. [보도·단일 출처(기관 교육자료), S35·S36]

**기존 도구**
- 디지털발전부가 ODF 문서 응용 도구, 클라우드 편집 도구, 그리고 "정보시스템 ODF 문서 API 클라이언트 도구"를 무료로 배포한다. API 클라이언트 도구는 LibreOffice 확장 형태이며 서식 설계 마법사, 필드 변수 삽입, 기관 보고서 서식 동기화를 제공한다. [확인된 사실(정부 매뉴얼), S33] 다건 일괄 병합을 지원하는지는 [확인 불가]이다.
- LibreOffice 메일 머지, 학교 웹 모듈 tad_merge(엑셀+ODT, {필드명} 치환)가 이미 있다. [확인된 사실, S34]

**유료 수요:** 정부가 도구를 직접 만들고 무료로 배포하는 구조라 유료 제품 수요의 근거가 약하다. [추정] 기업 확산 단계에서 "DOCX→ODF 변환 충실도 검증" 수요가 생길 수는 있지만 정부 검측 도구와 겹친다. [추정]

**기술·라이선스:** ODF는 ISO/IEC 26300 공개 표준이고 ZIP+XML 구조라 기술 장벽이 낮다. [확인된 사실, S31] 우리 엔진 재사용성도 높다. [추정]

**점수 근거:** 필요성 16(법률이 아니라 행정 정책), 반복 11, 불편 9, 경쟁 7(정부 무료 도구), 지불 6, 기술 9, 재사용 4. **합계 62.**
**권고:** 보류한다. 4기 계획의 기업 확산 단계와 검측 도구 조달 공고를 관찰한다.

---

## 4. 제외 후보와 사유

| 후보 | 제외 사유(요약) | 근거 |
|---|---|---|
| 독일 XRechnung/ZUGFeRD | 2025 수신, 2027·2028 발행 의무로 법적 강제성은 최상이다. 그러나 한 비교 사이트가 84개 업체를 다루고, DATEV·Lexware 같은 기존 회계 SW가 대응한다. 결과물이 XML이나 PDF/A-3 데이터라 서식 채우기 엔진의 재사용성도 낮다. | S70·S71·S72 |
| 폴란드 KSeF | 2026-02-01 KSeF 2.0, 2026-04-01 대부분 사업자, 2027-01-01 소규모 사업자로 의무가 확대된다. 은행과 회계 SaaS(PKO BP, Fakturownia, inFakt, Symfonia 등)에 정부 앱까지 있어 붐빈다. | S73·S74 |
| 이탈리아 FatturaPA | 2019년부터 의무인 성숙 시장이다. 국세청 무료 웹·PC·앱 도구와 다수 민간 업체가 있다. | S75 |
| 브라질 NF-e | 2016년 상파울루 세무당국 무료 발행기가 종료될 당시 발행량 90% 이상이 상용 솔루션이었다는 보도가 있다. 주(州)별 규정과 인증서 문제도 있다. | S76 |
| 멕시코 CFDI 4.0 | 인가 인증사업자(PAC) 제도라 진입 자체가 규제 대상이다. | S77 |
| 중국 OFD | GB/T 33190-2016 표준과 공문 표준이 있고 정부 조달 사례도 확인된다. 하지만 数科网维, 福昕, 金山 같은 대형 국산 업체와 신창 요건이 진입 장벽이다. 해외 소규모 팀의 조달 진입 가능성은 낮다고 본다([추정]). 시장 규모 수치(예: 82억 달러)는 출처가 불명확해 인용하지 않는다. | S65·S66·S67·S68·S69 |
| 튀르키예 e-Yazışma(.eyp) | 공공기관 사이의 공식 서신 형식이다. 고객이 기관이고 EBYS 업체를 통해 공급된다. CAdES 서명과 KEP가 필요하다. UDF PoC가 성공하면 인접 확장 후보로 재검토한다. | S17 |
| 우크라이나 국세 전자보고 | M.E.Doc, Сота 같은 기존 강자가 있고 정부가 보고용 SW 목록을 관리한다. 전시 상황이라 영업과 결제 위험이 크다([추정]). | S78 |
| 대만 전자공문 DI | 기관 공문 시스템에 내장된 교환 형식이라 민간 일괄 도구 수요의 근거가 없다. | S38 |
| 인도 Kruti Dev | 중앙정부는 유니코드 사용을 의무화했다. 레거시는 보관 문서, 일부 주(州) 관행, 타자 시험 위주이고 유료 Office 추가 기능과 무료 변환기가 많다. | S40·S41·S42·S43·S44 |
| 방글라데시 Bijoy | 관보로 유니코드 사용 지시가 있었다는 2차 출처가 있고, 레거시 사용도 계속된다. 무료 변환기(docx 일괄 처리 포함)가 많다. Bijoy 자판·폰트는 권리 분쟁 이력이 있는 유료 SW라 라이선스 위험이 있다. | S45·S46·S47·S48·S49·S50·S51·S52 |
| 미얀마 Zawgyi | 정부는 2019년 유니코드로 전환했다. Google myanmar-tools 같은 무료 감지·변환기가 있다. 쿠데타 이후 정치·결제 환경도 위험하다([추정]). | S53·S54·S55·S56 |
| 크메르 Limon | 무료 변환기(khmerconverter, npm, TECkit)가 있고 의무나 지불의 근거가 없다. | S57·S58·S59·S60 |
| 베트남 TCVN3/VNI | 시행령 30/2020이 공문서에 유니코드(TCVN 6909:2001) Times New Roman을 의무화했다. 레거시는 보관 문서뿐이고 무료 변환기가 있다. | S61·S62·S63 |
| 에티오피아 Ge'ez 레거시 | 오픈소스 DocxConverter가 있고 의무와 지불의 근거가 없다. | S64 |
| 라오스 레거시 | Phetsarath OT는 정부 표준 폰트(OFL 라이선스)다. 레거시 전환 의무나 시장 근거는 찾지 못했다. | S80 |
| 카자흐스탄 라틴 문자 전환 | 기한이 2031년으로 연기됐고 단계적이다. 전환 수요는 일회성이다. 관찰만 한다. | S81 |
| 홍콩 HKSCS/대만 Big5 | 유니코드로 이행이 진행됐고 반복 생성 수요가 없다. | S79 |
| 러시아 1C | 검색하지 않았다. 제재와 결제 위험으로 사전 제외했다([추정], 근거 없음). | — |

---

## 5. 출처

모든 출처의 접근일은 **2026-12-09**이다. 원문 직접 열람(WebFetch)은 imer.av.tr과 kadimhukuk.com.tr에서 호스트 미허용으로 실패했다. 이후 원문은 열지 않았고, **아래 내용은 모두 WebSearch 검색 결과 요약과 발췌를 근거로 한다.**

**튀르키예 UDF·UYAP**
- [S1] Av. Kazım Ceylan Hukuk Bürosu, UDF Editörü·문서 변환: https://www.kazimceylan.av.tr/udf-editoru , https://www.kazimceylan.av.tr/belge-donusturme
- [S2] Kadim Hukuk Belge Araçları(원문 열람 실패): https://kadimhukuk.com.tr/?p=36033 , https://kadimhukuk.com.tr/udf-donusturucu/
- [S3] İmer Hukuk UDF 도구 모음(원문 열람 실패): https://imer.av.tr/udf-araclari , https://imer.av.tr/udf-araclari/word-udf-cevirici
- [S4] 법무부 HİGM 지침(첨부 형식): https://higm.adalet.gov.tr/Resimler/SayfaDokuman/20251218165419078K%C4%B1lavuz.pdf
- [S5] 헌법재판소 온라인 청구 지침: https://www.anayasa.gov.tr/media/9910/online-basvuru-klavuz.pdf
- [S6] TBB 정보학위원회 UYAP 제안 보고서: https://d.barobirlik.org.tr/komisyon/bilisim/raporlar/UYAP_Oneri.pdf
- [S7] Hukuki Haber, 튀르키예 변호사 206,678명: https://www.hukukihaber.net/turkiyede-206-bin-678-avukat-var-istanbul-barosuna-kayitli-avukat-sayisi-ise-67-bin-463
- [S8] App Store, UDF Pro: UDF-PDF Dönüştürücü: https://apps.apple.com/us/app/-/id6757195518
- [S9] PyPI udf-tools: https://pypi.org/project/udf-tools/
- [S10] LibreOffice 포럼(UDF = ZIP+content.xml): https://ask.libreoffice.org/t/help-enable-libreoffice-to-import-export-a-proprietary-file-format/76803
- [S11] Flathub, UYAP Editor: https://flathub.org/da/apps/tr.gov.uyap.Editor
- [S12] 법무부 e-takip 변호사 지침: https://rayp.adalet.gov.tr/resimler/2/dosya/etakip/AvukatUygulamasi_eTakipBilgilerininGirilmesi1.pdf
- [S13] Hukuki Haber, 집행 추적 디지털 전환(업체 홍보성): https://www.hukukihaber.net/icra-takibinde-ahtabot-ile-dijital-donusum-hukuk-burolarinin-guvenilir-gucu
- [S14] TBB–법무부 서신(İCRATEK): https://d.barobirlik.org.tr/2020/20200413_adaletbakanligiyazi.pdf
- [S15] Av. Mert Çelik, DavaTek 앱 글: https://avukatmertcelik.com/makaleler/yargi-usul/davatek-tbb-avukat-uygulamasi.html ; Stanford CodeX Techindex(Sinerji Yazılım): https://techindex.law.stanford.edu/companies/16436
- [S16] npm udfpdf: https://www.pkgstats.com/pkg:udfpdf ; DEV Community, 브라우저 기반 UDF→PDF: https://dev.to/ox3adie1/how-i-built-a-browser-based-udf-to-pdf-converter-for-turkish-legal-documents-i5o
- [S17] e-Yazışma(.eyp): https://filext.com/file-extension/EYP ; 공식 서신 규정: https://csgb.gov.tr/Media/jcomj5ra/resmi-yazışmalarda-uygulanacak-usul-ve-esaslar-hakkında-yönetmelik.pdf
- [S18] Hukuki Haber, UYAP Avukat Portal 개편: https://www.hukukihaber.net/uyap-avukat-portal-sistemi-yenilendi

**몽골**
- [S20] ikon.mn, 국가 공무를 몽골문자로 병행 작성 시작: https://ikon.mn/n/3bgs
- [S21] legalinfo.mn, 몽골어법: https://legalinfo.mn/mn/detail/10932
- [S22] Qazinform, Mongolia officially adopts dual script: https://qazinform.com/news/mongolia-officially-adopts-dual-script-for-government-documents-f46fe2
- [S23] bne IntelliNews: https://intellinews.com/mongolia-revives-traditional-ghengis-khan-script-bichig-361596
- [S24] The UB Post(PressReader), 공무원 국가문자 교육 필요: https://www.pressreader.com/mongolia/the-ub-post/20210505/281633898103678 (53.7%/46.3% 수치는 검색 요약에 나온 것으로, 원문에서 확인하지 못함)
- [S25] gogo.mn: https://gogo.mn/r/0y062
- [S26] Joint NMT models(JIMDT): https://mongoliajol.info/index.php/JIMDT/article/view/3758
- [S27] Survey of NLP for Vertical Mongolian(Zenodo): https://zenodo.org/records/5103499/files/Report%201%20-%20Survey%20of%20NLP%20for%20Vertical%20Mongolian-Current%20Situation.pdf
- [S28] Unicode L2/19-136: https://www.unicode.org/L2/L2019/19136-mwg3-15-todo-encoding.pdf
- [S29] Menksoft(위키): https://wikipedia.com/wiki/Menksoft
- [S30] BolorDuran(MS AppSource): https://appsource.microsoft.com/en-us/product/office/WA200009285

**대만**
- [S31] 정부 문서 표준 형식 ODF-CNS 15251 실시계획(113~116년): https://ac.tku.edu.tw/ac/wp-content/uploads/2025/11/28號函-附件_政府文件標準格式ODF-CNS-15251實施計畫113-116年.pdf
- [S32] iThome: https://www.ithome.com.tw/article/117301
- [S33] 디지털발전부 ODF 도구 매뉴얼: https://www-api.moda.gov.tw/File/Get/moda/zh-tw/moQ7eYKJMRN0tHc , https://www-api.moda.gov.tw/File/Get/moda/zh-tw/MAOuP7sz2bcUJHf
- [S34] tad_merge(학교 모듈): https://www.nses.tn.edu.tw/modules/tad_merge
- [S35] 가오슝의대, MS Office→ODF 변환 절차: https://sec.kmu.edu.tw/images/電子公文專區/公文製作教學檔/MS_Office軟體格式轉ODF格式步驟.pdf
- [S36] 중싱대, ODF 변환 오류: https://onepiece.nchu.edu.tw/cof/bootstrap/odf/ODF_file_conve_error.pdf
- [S37] 위생복리부 ODF 실시계획: https://mohw.gov.tw/dl-92702-6733def4-603f-424e-b54d-3846c9c56f0d.html
- [S38] 전자공문 DI 형식: https://secret.nchu.edu.tw/file-manager/04_ddf/07doc-writing/docu1150429.pdf , https://www.laws.taipei.gov.tw/lawatt/Law/A040030001014200-20201203-8000-004.pdf

**인도·방글라데시**
- [S40] Microsoft Marketplace, Unicode Converter(KrutiDev): https://marketplace.microsoft.com/en-us/product/WA200010318
- [S41] Google Workspace Marketplace, Unicode Converter: https://workspace.google.com/marketplace/app/unicode_converter/64787471443
- [S42] Staffnews(2026-11): https://www.staffnews.in/2026/11/kruti-dev-to-unicode-converter-text-and-word-file.html
- [S43] RFRI 회람(유니코드 의무): https://rfri.icfre.org/circular-files/circular38.pdf
- [S44] Kruti Dev(위키): https://en.wikipedia.org/wiki/Kruti_Dev
- [S45] bdgovtjob.net: https://bdgovtjob.net/bijoy-to-unicode/
- [S46] Bijoy→Unicode 일괄 변환(GitHub Pages): https://rexiop.github.io/b2uPAGE
- [S47] bijoy.converteraz.com: https://bijoy.converteraz.com/en/blog/bijoy-52-unicode-guide
- [S48] bdservicerules.info(유니코드 관보 언급): https://bdservicerules.info/?p=2462
- [S49] WIPO, The Story of Bijoy: https://www.wipo.int/ipadvantage/en/details.jsp?id=2624
- [S50] Global Voices, Bangladesh: Let Language Be Free: https://globalvoices.org/2010/04/20/bangladesh-let-language-be-free/
- [S51] The Daily Star, Kagoj.ai: https://www.thedailystar.net/business/news/ai-based-bangla-platform-kagojai-launched-4059926
- [S52] TBS News: https://www.tbsnews.net/node/373672

**동남아·아프리카 레거시 폰트**
- [S53] Global Voices(2019), 미얀마 유니코드 전환: https://globalvoices.org/2019/09/04/unified-under-one-font-system-as-myanmar-prepares-to-migrate-from-zawgyi-to-unicode/
- [S54] google/myanmar-tools: https://github.com/google/myanmar-tools/
- [S55] Facebook Engineering: https://engineering.fb.com/android/unicode-font-converter/
- [S56] Zawgyi font(위키): https://en.wikipedia.org/wiki/Zawgyi_font
- [S57] khmerconverter(Ubuntu manpage): https://manpages.ubuntu.com/manpages/focal/man1/khmerconverter.1.html
- [S58] SBBIC: https://sbbic.org/tag/convert-khmer-fonts
- [S59] npm khmer-unicode-converter: https://npmjs.com/package/khmer-unicode-converter
- [S60] TECkit 절차: https://khmerfonts.info/bauhahn/TECkit.html
- [S61] LawNet, 시행령 30/2020 Times New Roman: https://lawnet.vn/thong-tin-phap-luat/en/hanh-chinh/from-march-05-2020-administrative-documents-in-vietnam-must-use-times-new-roman-font-148151.html
- [S62] tcvn2uni: https://github.com/michioxd/tcvn2uni
- [S63] VietUnicode UnicodeConverter: https://vietunicode.sourceforge.net/howto/unicodeconversion.html
- [S64] geezorg/DocxConverter: https://github.com/geezorg/DocxConverter

**중국 OFD**
- [S65] CSDN, OFD 개발 시리즈(2) 서식 채우기: https://blog.csdn.net/oAXuHui/article/details/109726036
- [S66] 36Kr, OFD 판식 SW: https://www.36kr.com/p/1874772935230084
- [S67] 掘金, 판식 리더 시장: https://juejin.cn/post/7667853684409876506
- [S68] 상하이 정부조달 문서(OFD 판식 시스템 포함): https://jpg.zfcg.sh.gov.cn/sh-gov-open-doc/1108QZ/0a99ebac-cfc6-400c-ac3a-186120c3fc85.pdf
- [S69] XiaoFeng.Ofd(NuGet): https://feed.nuget.org/packages/XiaoFeng.Ofd ; Aspose Excel→OFD: https://docs.aspose.com/cells/zh/java/converting-excel-to-ofd-format/

**전자세금계산서**
- [S70] Dr. Web, E-Rechnungssoftware Vergleich 2026: https://www.drweb.de/e-rechnungssoftware-vergleich/
- [S71] IHK Schleswig-Holstein, E-Rechnungen: https://www.ihk.de/schleswig-holstein/recht/steuern/aktuelles/erechnungen-2025-5972962
- [S72] IHK München, Marktübersicht: https://www.ihk-muenchen.de/marktuebersicht/
- [S73] KSeF 법적 근거와 주요 일정(재무부): https://ksef.podatki.gov.pl/informacje-ogolne-ksef-20/podstawy-prawne-oraz-kluczowe-terminy/
- [S74] PKO BP 전자세금계산서: https://www.pkobp.pl/firmy/uslugi-dla-firm/e-ksiegowosc/faktury-elektroniczne ; Fakturownia KSeF 일정: https://fakturownia.pl/kalendarz-ksef
- [S75] 국세청 전자세금계산서 가이드: https://www1.agenziaentrate.gov.it/web_app_entrate/fatturazione_elettronica.html ; Agenda Digitale: https://www.agendadigitale.eu/documenti/fattura-elettronica-guida-alla-piattaforma-delle-entrate/
- [S76] Jornal Contábil, NF-e 무료 발행기 중단: https://jornalcontabil.com.br/noticia/nf-e-descontinuidade-do-emissor-gratuito/ ; Contábeis: https://www.contabeis.com.br/artigos/3702/sistema-emissor-de-notas-fiscais-gratuito-qual-seu-futuro/
- [S77] SAT 인증사업자 의무: https://www.sat.gob.mx/minisitio/Factura/proveedores_obligaciones.htm ; Anexo 29 RMF 2026: https://www.sat.gob.mx/minisitio/NormatividadRMFyRGCE/documentos2026/rmf/anexos/Anexo_29_RMF2026-09012026.pdf
- [S78] finance.ua, 전자문서 서비스 비교: https://finance.ua/ua/goodtoknow/yakyi-servis-edo-pidiide-vashomu-biznesu-ohliad ; 우크라이나 통계청 전자보고 SW 목록: https://www.ukrstat.gov.ua/elektr_zvit/per_pz.htm

**기타**
- [S79] GovHK, HKSCS: https://www.gov.hk/en/about/helpdesk/softwarerequirement/hkscs.htm
- [S80] Fedora, Phetsarath fonts: https://fedoraproject.org/wiki/Phetsarath_fonts ; change.org 청원(라오스 표준 폰트): https://www.change.org/p/change-the-default-lao-language-font-on-apple-os-from-lao-sangam-mn-to-phetsarath2019
- [S81] Astana Times(2021), 2031년까지 라틴 문자 전환: https://astanatimes.com/2021/02/kazakhstan-presents-new-latin-alphabet-plans-gradual-transition-through-2031/ ; egov.kz: https://egov.kz/cms/en/articles/Alfavit-kazahskogo-yazyka-na-latinice

---

## 6. 추가 확인 필요사항

**튀르키예 UDF(PoC 전후)**
1. "청원서 본문은 UDF+e-imza 필수"를 직접 규정한 법무부 원문(규정, 공지, 포털 도움말)을 찾는다. 현재는 변호사 사이트(S1·S2) 수준의 근거다.
2. UDF 내부 구조(content.xml 스키마, 스타일·표·이미지 표현)를 공개 배포 편집기로 직접 분석한다. 생성한 UDF가 편집기와 포털 미리보기에서 정상 표시되는지 확인한다.
3. UYAP Editör 사용권 조건에 형식 분석이나 호환 제품 제작을 제한하는 조항이 있는지 확인한다. 현재 [확인 불가]다.
4. 기존 사무소 관리 SW(Sinerji 등)와 TBB 도구(İCRATEK, DavaTek)가 엑셀 기반 청원서 일괄 생성을 이미 지원하는지 공개 자료로 확인한다.
5. 반복 청원서가 실제로 UDF로 작성되는지, 아니면 UYAP 화면의 정형 "talep" 입력으로 처리되는지 구분한다. 후자 비중이 크면 시장이 작아진다.
6. 지불 측면을 확인한다. UDF Pro 같은 유료 앱의 다운로드와 리뷰 수, 튀르키예에서 쓸 결제 수단, 리라화 가격 수준을 본다.
7. 의뢰인 개인정보(KVKK) 요건을 확인한다. 로컬과 브라우저 처리를 기본 설계로 한다.

**몽골 이중 문자**
8. 정부가 승인한 공식 서식(бланк)의 실제 파일 형식(docx 여부)과 배포처를 확인한다.
9. 기관 이행률, 감사·제재 여부, 2026~2027 국가문자 프로그램 예산과 조달 공고(tender.gov.mn)를 확인한다.
10. 현지 키릴→전통 문자 변환 엔진의 라이선스와 정확도, 그리고 Word 세로쓰기 렌더링 문제를 실제 파일로 검증한다.

**대만 ODF**
11. 4기 계획의 "기업 확산"과 "ODF 문서 검측 도구"의 조달 방식(자체 개발인지 위탁인지)과 일정을 확인한다.
12. 디지털발전부 API 클라이언트 도구가 다건 일괄 병합을 지원하는지 매뉴얼 원문으로 확인한다.

**공통**
13. 이번 조사는 원문을 직접 열지 못했다(1.2 참조). 상위 3개 후보의 핵심 출처(S2·S3·S4·S6·S7·S20·S21·S31·S33)는 원문 대조가 필요하다.
14. 러시아(1C)를 다시 검토하려면 제재 준수 여부를 법률 자문으로 먼저 확인해야 한다. 현재는 미검증 상태로 제외했다.
