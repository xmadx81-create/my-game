# D팀 — 네팔 Preeti(레거시 폰트)↔유니코드 및 행정양식 자동화 시장조사

- 대상 후보 상품: "Nepal Form Lock" (DOCX/XLSX 내부 Preeti 계열 텍스트를 서식 유지 상태로 유니코드로 일괄 변환 + 비크람 삼밧(BS) 날짜 처리 + 네팔 행정양식 채우기 + 지정 영역 밖 변경 없음 검증)
- 조사일(접속일): 2026-12-09
- 작성: D팀

---

## 0. 핵심 요약 (결론 먼저)

1. **결론: 중단(Drop). 총점 44/100.** 필요는 있지만, 돈을 받을 수 있는 차별화 지점이 보이지 않는다.
2. **경쟁 상황:** Preeti→유니코드 변환은 무료 도구가 이미 넘친다. 무료 iOS·웹·macOS 앱 Lipi는 "DOCX 서식·표·제목 유지"를 내세우고 [S16], 오픈소스 npttf2utf(GPL-3.0)도 DOCX 본문·표·도형을 변환한다 [S18]. **유료 Preeti 변환기는 한 건도 찾지 못했다** [S11][S16][S39][S40].
3. **BS 날짜:** 이미 무료 도구가 있다. Google Sheets 애드온 DateBS(사용자 약 1.6만 명) [S24], 무료 Excel 애드인 AD2BS/BS2AD [S25], MIT·Apache 라이선스 라이브러리 [S27][S28][S29].
4. **정책:** 정부는 GIOMS(전자결재) 의무화(2026-01)와 「정부 의사결정 디지털화 규칙 2083」(2026-09)으로 디지털화를 밀고 있다 [S3][S4][S6][S7]. 그러나 **"레거시 문서를 유니코드로 바꾸라"는 1차 법령·고시는 확인하지 못했다.** 이런 수요의 구매자는 정부 IT 조달 쪽이어서, 돈과 시간이 없는 우리 팀에게는 진입 장벽이 크다.
5. **남은 틈새:** XLSX 일괄 변환, 머리글·바닥글과 스타일 수준 폰트 처리, 변환 후 "다른 곳은 안 바뀌었음" 검증 리포트. 기술적으로는 우리 엔진과 잘 맞는다. 하지만 이 틈새에 돈을 낼 고객이 있다는 근거는 없다.

---

## 1. 조사 방법과 한계

| 항목 | 내용 |
|---|---|
| 검색 | WebSearch에서 영어·네팔어 질의 약 40회. 사용 질의 예: "Preeti to Unicode converter", "Preeti Word file convert formatting", "नेपाली युनिकोड सरकारी कार्यालय अनिवार्य निर्णय", "सरकारी कार्यालयमा प्रीति फन्ट", "लोक सेवा आयोग कम्प्युटर सीप परीक्षण युनिकोड प्रीति", "सर्वोच्च अदालत युनिकोड", "Bikram Sambat Excel add-in", "Nepali date Google Sheets", "वडा कार्यालय सिफारिस सफ्टवेयर", "Fiverr Preeti", "FEIMS" 등 |
| 직접 확인(1차 데이터) | ① PyPI JSON API: npttf2utf, bikram, nepali-datetime, nepali, preeti-unicode-converter, nepali-converter, lamisema의 메타데이터·라이선스·배포일 ② npm registry: preeti, preeti-unicode, nepali-date-converter, bikram-sambat, nepali-datetime의 라이선스 ③ GitHub 검색 API: 저장소 수·라이선스·최종 push일 ④ **npttf2utf 0.3.7 wheel을 내려받아 소스와 map.json을 정적으로 검토** |
| **주요 한계 1** | 이 세션의 네트워크 정책 때문에 **WebFetch가 거의 모든 사이트에서 실패했다**(DNS 해석 불가). 실패한 곳: merokalam.com, ekantipur.com, lawcommission.gov.np, myrepublica, english.onlinekhabar.com, hamropatro, fiverr, upwork, unicode.org, 정부(.gov.np) 사이트 전반. 그래서 대부분의 주장은 **검색엔진 결과 요약과 스니펫에 의존한다.** 원문 열람이 아니므로 등급은 기본 "보도·단일 출처" 이하로 매겼다 |
| **주요 한계 2** | npttf2utf를 실제로 실행해 시험하려 했으나, 외부 패키지 코드 실행 권한이 거부되어 **실행 테스트는 하지 못했다.** 정확도 관련 판단은 소스 정적 검토에 근거한다 |
| 한계 3 | 네팔 관보(राजपत्र), 정보통신기술부(MoCIT)·정보기술부(DoIT)의 유니코드 관련 1차 문서를 찾지 못했다. 페이스북 그룹은 로그인이 필요해 조사하지 못했다. 현지 타이핑·사이버 가게의 가격은 공개 자료가 없었다 |
| 출처 품질 주의 | 검색 결과의 상당수가 SEO형 변환기 사이트다(merokalam, barala, notarynepal, nepaltype 등). 이들은 "관공서는 아직 Preeti를 요구한다" 같은 주장에 상업적 이해관계가 있으므로 "보도·단일 출처(업체 주장)"로 표기했다 |
| 금지 사항 준수 | 가입·연락·게시·구매는 하지 않았다. 개인정보는 수집하지 않았다 |

등급 범례: **확인된 사실**(1차 데이터 직접 확인 또는 복수 독립 보도) / **보도·단일 출처**(언론 1건 또는 업체 페이지, 원문 미열람 포함) / **추정**(우리 판단) / **확인 불가**(찾지 못함)

---

## 2. Findings

### 2-1. 공식 유니코드 정책과 집행

| # | 내용 | 등급 | 출처 |
|---|---|---|---|
| 1-1 | "정부가 2064 BS(2007)에 유니코드 데바나가리를 국가 표준으로 채택했다"는 주장이 여러 곳에 있다. 그러나 결정 번호·관보·고시를 인용한 곳은 없다. "2010년 무렵 ICT 부처가 지시했다"는 다른 주장도 있어 서로 맞지 않는다 | 확인 불가 | [S9][S11] |
| 1-2 | 1997년 네팔 폰트 표준화 위원회의 시도, 그리고 UNDP·Madan Puraskar Pustakalaya(MPP)·과학기술부의 폰트 표준 파일럿이 언론에 보도된 바 있다(기사 연도 미상, 2000년대 초로 추정) | 보도·단일 출처 | [S10] |
| 1-3 | 정부기관 웹사이트 통일 지침(DoIT 템플릿, 네팔어·영어 병기, GIDC 호스팅)이 보도됐다(2021년 무렵). 검색 요약 기준으로는 폰트·유니코드 의무 조항이 없었다 | 보도·단일 출처 | [S8] |
| 1-4 | 대법원이 "영장(writ) 청원과 신청서를 유니코드로 타이핑해 제출하라"고 공지한 뒤 시행일을 연기했다는 보도가 있다. 연도는 확인하지 못했고, 원문은 열람 불가 | 보도·단일 출처 | [S2] |
| 1-5 | 통신정보기술부 장관이 모든 부처에 GIOMS(정부 통합 사무관리시스템) 의무화를 지시했다(2026-01-09~10). 재무부는 2025-09부터 GIOMS로 문서 등록·결재·전자서명을 하고 있다 | 확인된 사실(복수 보도) | [S3][S4][S5] |
| 1-6 | 「정부 의사결정 절차(간소화 및 디지털화) 규칙, 2083」이 승인됐다(2026-09). 6개월 안에 모든 공공기관에 '통합 전자 의사결정 시스템'을 도입하고, 전자 파일을 공식 기록으로 인정한다. 검색 요약에서는 유니코드·폰트 조항을 찾지 못했다 | 확인된 사실(복수 보도). 폰트 조항은 확인 불가 | [S6][S7] |
| 1-7 | 정부 사이트(공공부채관리실 등)의 "유니코드 다운로드" 페이지에는 유니코드 키보드·Kalimati와 함께 **Preeti도 배포 목록에 있다** | 보도·단일 출처(검색 스니펫) | [S50] |
| 1-8 | 정부 문서에 네팔 삼밧(Nepal Sambat)을 병기하라는 결정이 보도됐다(시점 불명확, 약 3년 전으로 표시됨). 날짜 표기 요구가 늘어나는 방향이다 | 보도·단일 출처 | [S47] |
| 1-9 | **집행 방식:** 유니코드는 명시적 처벌 규정으로 강제되기보다, 전자결재(GIOMS)와 온라인 시스템(e-sifaris, FEIMS 등)을 도입하면서 사실상 강제되는 구조로 보인다 | 추정 | [S3][S6][S34][S37] |

### 2-2. Preeti가 아직 얼마나, 누구에게 쓰이는가

| # | 내용 | 등급 | 출처 |
|---|---|---|---|
| 2-1 | 2025년 무렵 한 정당 내부 선거에서 선거관리 측이 만든 후보 명단에 **유니코드와 Preeti가 섞여 있어 기술 문제가 생겼고**, 투표가 하루 연기됐다(रातोपाटी 보도). 폰트 혼용이 실제 업무 장애로 이어진 사례다 | 보도·단일 출처 | [S1] |
| 2-2 | 업체들은 "군 행정사무소·토지세(Malpot)·법원·지방자치단체 사무소는 아직 Preeti 서식을 쓴다"고 말한다. 다만 조사 통계를 제시한 곳은 없다 | 보도·단일 출처(업체 주장) | [S11][S12][S43] |
| 2-3 | 공무원 시험(Lok Sewa)의 컴퓨터 타이핑 실기에 관해서는 출처끼리 말이 다르다. "대부분 Preeti 배열"이라는 출처도 있고, "Romanized 유니코드가 표준"이라는 출처도 있다. 공식 공고 원문은 확인하지 못했다 | 보도·단일 출처(상충) | [S13][S14][S15] |
| 2-4 | 2010년 이전의 정부 문서와 PDF는 레거시 인코딩이라 일반 추출 도구에서 깨진다(예: `g]kfn` → नेपाल). 같은 문제를 다룬 학술 논문도 있다 | 보도·단일 출처 + 논문 | [S41][S44] |
| 2-5 | 학교와 교사의 Preeti 사용 실태: 현재 자료를 찾지 못했다 | 확인 불가 | — |
| 2-6 | 규모(문서 수·사용자 수): "매일 수만 명의 전문직이 변환한다"는 개발자의 자기 주장만 있다 | 보도·단일 출처(자기 주장) | [S39] |
| 2-7 | **해석:** Preeti는 오래된 서식 파일과 기록물, 일부 창구 관행, 인쇄소에 남아 있다. 새 문서 작성은 유니코드 쪽으로 옮겨 가는 중이다. 따라서 수요는 '한 번에 끝나는 기록물 이관'과 '가끔 하는 변환'에 가깝다 | 추정 | — |

### 2-3. 기존 상품 비교

| 상품 | 형태/가격 | 서식 유지 | 일괄 처리 | XLSX | BS 날짜 | 양식 채우기 | 라이선스 | 등급·출처 |
|---|---|---|---|---|---|---|---|---|
| **Lipi** (네팔 IT 회사 제작, 구 Preeti Unicode) | iOS·macOS·웹, **무료** | 3.1 릴리스 노트: "DOCX가 서식·표·제목을 유지" | 여러 파일 한 번에(.docx/.txt/.csv/.md)라는 설명 있음 | CSV만(XLSX 언급 없음) | 없음 | 없음 | 비공개 | 보도·단일 출처(앱스토어 설명) [S16] |
| **merokalam** | 웹, 무료(광고형), 브라우저 내 처리 | DOCX run/XML 단위 갱신, 표·굵게 등을 유지한다고 주장 | 언급 없음 | 언급 없음 | 별도 BS 도구 있음 | 없음 | 비공개 | 보도·단일 출처 [S17] |
| **preeti2unicode.com** | 웹, 25MB까지 | "Visual PDF keeps layout", CSV 행·열 유지 | 미확인 | CSV | 미확인 | 없음 | 비공개 | 보도·단일 출처 [S49] |
| **barala.com.np** | 웹, 무료 | 미확인 | "Batch Converter Tool"을 주장(진행률·오류 리포트) | 미확인 | — | — | — | 보도·단일 출처 [S11] |
| Hamro Patro, OnlineKhabar, Setopati, Sajha Artha 등 | 웹, 무료, 텍스트 붙여넣기 방식 | 없음(텍스트만) | 없음 | 없음 | Hamro Patro에 날짜 변환 있음 | 없음 | — | 보도·단일 출처 [S42][S43] |
| **npttf2utf** (OSS) | Python CLI/모듈, 무료 | **DOCX 본문·표·도형(텍스트박스)을 run 단위로 변환**하고 폰트를 Kalimati로 교체 | CLI는 파일 1개 단위(스크립트로 반복 가능) | 없음 | 없음 | 없음 | **GPL-3.0**. 최종 배포 0.3.7(2021-05-12) | **확인된 사실**(PyPI·소스 직접 확인) [S18][S19] |
| preeti-unicode-converter (OSS) | Python, 무료 | PDF·DOCX·TXT 입출력, "병렬 일괄 처리" 주장 | 있음(주장) | 없음 | 없음 | 없음 | MIT(2025-07) | 확인된 사실(PyPI 메타데이터) [S21] |
| nepali-converter (OSS) | Python | 텍스트, PDF 텍스트 구조 복구 | — | 없음 | — | — | MIT(2026-05) | 확인된 사실(PyPI) [S22] |
| GitHub 기타 | Preeti 관련 저장소 73개(검색 "preeti unicode"). DOCX 전용 저장소(2026-08 생성)와 GPL 트레이 앱(2026-11)도 있음 | — | — | — | — | — | 혼재 | 확인된 사실(GitHub API) [S45] |
| **DateBS** (Google Sheets) | 애드온, 사용자 약 1.6만 명 | — | — | Sheets | `=DateToBS()`, `=DateToAD()`, 데바나가리 숫자, 회계연도 함수 | — | — | 보도·단일 출처(마켓 페이지). BS→AD 오류 리뷰 있음 [S24] |
| **Nepali Functions Add-In** (Excel .xlam) | 무료, 개인 개발자 제작 | — | — | Excel | `AD2BS`, `BS2AD`, `BsAddDays`. V6 기준 2000–2099 BS | — | 미확인 | 보도·단일 출처 [S25] |
| 와드 추천서(sifaris)·문서 접수/발송(darta-chalani) 시스템 | 현지 업체 상용(AashaTech, Encraft), 오픈소스 시도 다수 | — | — | — | 내장 | **와드 추천서 양식 발급** | 상용 | 보도·단일 출처 [S35][S36] |
| Word용 레거시 폰트 애드인(KrutiDev/DevLys, 힌디어) | MS Marketplace, **유료** | 굵게·기울임·표·레이아웃 유지, 머리글·바닥글 포함 | 문서 전체 | — | — | — | 상용 | 보도·단일 출처 [S32]. 같은 모델의 Preeti판은 찾지 못함 |

**npttf2utf 소스 정적 검토 결과** (확인된 사실이지만 실행 검증은 하지 않음) [S18]:
- `word/document.xml`만 읽고 다시 쓴다. 따라서 **머리글·바닥글·각주·주석은 변환되지 않는다.**
- 매핑은 각 `w:r` 안의 `w:t` 텍스트 단위로 적용된다. 그래서 **한 글자 묶음이 서식 경계로 여러 run에 나뉜 경우**(예: ि에 해당하는 `l`이나 reph `{`가 다른 run에 있는 경우) 재배열 규칙이 run을 넘어 적용되지 않는다.
- run에 `rPr`/`rFonts`가 없고 **스타일 수준에서 Preeti가 지정된 텍스트는 자동 감지 대상에서 빠진다.**
- 지원 폰트(map.json): Preeti, Kantipur, PCS NEPALI, Sagarmatha, FONTASY_HIMALI_TT. 매핑 규칙은 문자 136개와 후처리 정규식 32개다.
- XLSX 지원, 변경 검증 리포트, 일괄 처리 UI는 없다.

→ 무료 경쟁 도구들이 비워 둔 지점은 **XLSX, 머리글·바닥글·스타일 수준 폰트, run 경계를 넘는 재배열, 변환 전후 검증 리포트, 폴더 단위 일괄 처리**다(추정). 다만 Lipi와 merokalam의 내부 구현은 확인하지 못했으므로, 이들이 같은 한계를 가졌는지는 **확인 불가**다.

### 2-4. 지불 의사

| # | 내용 | 등급 | 출처 |
|---|---|---|---|
| 4-1 | Preeti 변환기 중 **유료 요금제나 프리미엄 플랜을 찾지 못했다.** 확인된 것은 모두 "무료"(Lipi, Lipi Converter, OnlineKhabar, barala 등)이고, 수익 모델은 광고 또는 다른 앱으로의 유입으로 보인다 | 보도·단일 출처(복수 업체 페이지) + 추정 | [S16][S39][S40][S11] |
| 4-2 | 경쟁 개발자도 "기존 도구는 광고가 많고 다운로드가 안 된다"는 불만을 출발점으로 삼았지만, 결국 **무료**로 출시했다 | 보도·단일 출처 | [S39][S40] |
| 4-3 | Fiverr에서 Preeti 전용 변환 서비스(gig)는 찾지 못했다. 힌디어 KrutiDev→유니코드 타이핑 서비스는 "최대 $50" 수준이 보였다(원문 미열람) | 확인 불가(Preeti) / 보도·단일 출처(힌디어) | [S31] |
| 4-4 | 같은 계열의 유료 사례로는 MS Marketplace의 힌디어 레거시 폰트 Word 애드인이 있다. 인도 시장에서는 돈을 받는 사례가 있다는 뜻이다. 가격은 확인하지 못했다 | 보도·단일 출처 | [S32] |
| 4-5 | 구매력: 1인당 GNI(Atlas 방식) 약 $1,470(2024). UN LDC 기준치는 $1,300. 소비자·소상공인 대상 SaaS 과금 여력은 낮다 | 보도·단일 출처(2차 집계) | [S33] |
| 4-6 | 실제로 돈을 쓰는 쪽은 **지방정부(약 753개)의 sifaris·문서 접수/발송 시스템 조달**이다. 현지 업체(AashaTech, Encraft)가 이미 상용으로 공급 중이다. 세계은행 보고서는 e-sifaris의 실제 도입이 다른 디지털 서비스보다 적다고 지적했다 | 보도·단일 출처 | [S35][S36][S37][S38] |
| 4-7 | 해외 취업과 송출업체: FEIMS(해외취업 정보관리 시스템)로 근로허가 등이 온라인으로 처리되고, 송출업체·여권·보험·은행이 연동돼 있다(2018년 정식 가동, 2016년 근로허가 온라인화). 이 경로에서 Preeti 문서 변환 수요가 있다는 근거는 없다 | 확인된 사실(FEIMS 존재) / 확인 불가(Preeti 수요) | [S34] |
| 4-8 | 현지 타이핑·사이버 가게의 페이지당 가격: 공개 자료를 찾지 못했다 | 확인 불가 | — |

### 2-5. 기술적 실현 가능성

| # | 내용 | 등급 | 출처 |
|---|---|---|---|
| 5-1 | **매핑 테이블과 라이선스:** npttf2utf map.json(GPL-3.0. SaaS 서버에서만 쓰면 배포 의무가 생기지 않지만, 데스크톱 배포 시에는 GPL 의무 발생) / npm `preeti`(**CC-BY-NC-SA-4.0, 상업적 사용 불가**) / `globalpolicy/PreetiToUnicode`(MIT) / `preeti-unicode-converter`(MIT) / `nepali-converter`(MIT, Preeti·Kantipur·Sagarmatha·Himalb) / npm `preeti-unicode`(ISC) | 확인된 사실(PyPI·npm·GitHub API) | [S18][S20][S21][S22][S23] |
| 5-2 | **정확도 함정:** ① ि(i-모음 부호): Preeti에서는 자음 앞에 입력(`ls`=कि)하지만 유니코드에서는 반자음을 포함한 자음군 뒤에 와야 한다 ② reph(र्): Preeti는 음절 뒤에 `{`를 입력하므로 음절 앞으로 옮겨야 한다 ③ 반자음·접합자, `m` 조합(क्र, फ, झ 등), 중복 모음 부호 정리. npttf2utf의 후처리 정규식 32개가 바로 이 문제를 다룬다. 업체가 스스로 밝힌 정확도는 "표준 텍스트 95–98%"다 | 확인된 사실(소스 규칙) / 보도·단일 출처(정확도 수치) | [S18][S11] |
| 5-3 | 문서 수준의 함정(추정): run 경계에서 잘린 문자 묶음, 스타일·테마 수준 폰트, 같은 run 안의 영어·Preeti 혼재(자동 감지 오류), 머리글·바닥글·텍스트박스, 숫자(Preeti `@)*@`=२०८२)를 변환할지 여부, 쪽 나눔과 레이아웃 변화(유니코드 폰트의 글자 폭 차이) | 추정(소스 검토 근거) | [S18] |
| 5-4 | **BS 날짜 데이터:** BS 달력은 공식(산식)이 없어서 월별 일수(29–32일)를 표로 조회해야 한다. 이 표는 국가 달력 결정 위원회(Panchang Nirnayak Samiti)가 해마다 확정한다. 2008년에는 위원회가 2066 BS 달력 오류를 고치자고 제안한 일도 있다 | 보도·단일 출처 | [S30] |
| 5-5 | BS 라이브러리: `bikram`(MIT, 2025-10 갱신. "2082·2083 BS를 관보 기준으로 확인"), `nepali-datetime`(MIT), `nepali`(MIT), npm `bikram-sambat`(Apache-2.0), `nepali-date-converter`(MIT), npm `nepali-datetime`(GPL-3.0). 상업적 사용 가능한 라이선스를 쉽게 구할 수 있다 | 확인된 사실(PyPI·npm) | [S27][S28][S29] |
| 5-6 | Excel은 BS 날짜를 인식하지 못한다(예: 32일짜리 달). 사용자 포럼에 관련 문의가 반복해서 올라온다 | 보도·단일 출처(포럼) | [S26] |
| 5-7 | 기존 엔진 재사용: DOCX/XLSX 템플릿 채우기와 "지정 영역 밖은 변경 없음" 검증은 '변환 대상 run만 바뀌고 나머지 XML은 그대로'라는 검증에 바로 쓸 수 있다. 차별화 요소로서 기술적으로 잘 맞는다 | 추정 | — |

---

## 3. 평가표

| 항목 | 배점 | 점수 | 근거 |
|---|---|---|---|
| 법률·행정·관행에 따른 사용 필요성 | 20 | **9** | 디지털화 의무는 확인됨: GIOMS 의무화 [S3][S4], 디지털 의사결정 규칙 2083 [S6][S7], 대법원 유니코드 제출 보도 [S2]. 그러나 **유니코드 의무화나 레거시 문서 변환을 요구하는 1차 법령은 근거 없음** [S9]. Preeti가 관행으로 남아 있다는 주장은 주로 업체 출처 [S11][S12] |
| 반복 업무 발생 빈도 | 15 | **7** | 변환기 사이트가 수십 개이고 GitHub 저장소가 73개다 [S45]. 수요는 꾸준하지만 대부분 짧은 텍스트 붙여넣기 수준으로 보인다. "매일 수만 명"은 자기 주장 [S39]. 문서 단위·일괄 변환의 빈도는 근거 없음 |
| 기존 업무의 불편 수준 | 15 | **8** | 폰트 혼용으로 투표가 연기된 사례 [S1], Excel의 BS 날짜 미지원 [S26], 레거시 PDF 추출 실패 [S41][S44]. 다만 무료 도구로 대부분 해결된다 |
| 경쟁 상품 부족 및 차별화 가능성 | 20 | **5** | 무료로 DOCX 서식을 유지하는 변환기(Lipi [S16], merokalam [S17], npttf2utf [S18]), 무료 BS 도구(DateBS 약 1.6만 명 [S24], Excel 애드인 [S25]), 상용 sifaris 시스템 [S35][S36]이 이미 있다. 남은 차별점(XLSX, 머리글·바닥글, 검증 리포트)은 좁고, 고객이 이를 필요로 한다는 근거는 없다 |
| 고객의 비용 지불 의사 | 15 | **2** | 유료 Preeti 변환기 0건 [S11][S16][S39][S40]. Fiverr의 Preeti 서비스는 근거 없음 [S31]. 1인당 GNI 약 $1,470 [S33]. 돈을 쓰는 쪽은 정부 조달인데 현지 업체가 이미 차지 [S35][S36] |
| 기술 구현 가능성 및 라이선스 | 10 | **9** | MIT·Apache 매핑 테이블과 BS 라이브러리가 있다 [S21][S22][S23][S27][S28][S29]. 재배열 규칙도 공개돼 있다 [S18]. GPL·CC-NC 자료만 피하면 된다 [S18][S20]. 감점 요인: 미래 연도 BS 표는 매년 확정이 필요 [S30] |
| 기존 엔진 재사용 가능성 | 5 | **4** | DOCX/XLSX 처리와 "지정 영역 밖 변경 없음" 검증을 그대로 쓸 수 있다(추정) |
| **합계** | **100** | **44** | **50점 미만 → 중단(Drop)** |

---

## 4. 권고

**권고: 중단(Drop). 지금 개발하지 않는다.**

이유:
1. 핵심 기능인 "서식을 유지한 DOCX 변환"은 이미 무료로 해결돼 있다 [S16][S17][S18]. 그래서 상품명 'Form Lock'이 내세우는 가치가 차별화되지 않는다.
2. 이 시장에서 돈을 낸 사례를 하나도 찾지 못했다. 돈이 실제로 도는 곳은 정부·지방정부 조달인데, 이 경로는 현지 법인과 영업이 필요하고 현지 업체가 이미 공급하고 있어 우리 조건(무자본, 시간 부족)에 맞지 않는다.
3. BS 날짜도 무료 Sheets 애드온과 Excel 애드인, 오픈 라이브러리로 이미 충분히 해결돼 있다.

**재검토 조건** (아래 중 2개 이상이 확인되면 PoC 단계로 재평가):
- 정부(DoIT/MoCIT, 또는 GIOMS 이관 지침)가 "기존 Preeti 기록물을 유니코드로 변환해 등록하라"고 공식 요구한 문서가 나온다.
- 기관·법무법인·인쇄소 등이 **XLSX나 대량 DOCX 변환에 돈을 내겠다**는 공개 요청(입찰 공고, 프리랜서 의뢰 글 등)이 3건 이상 확인된다.
- Lipi와 merokalam 같은 무료 도구가 XLSX, 머리글·바닥글, 대량 처리에서 실패한다는 사용자 불만이 공개적으로 확인된다.

재검토 조건이 충족될 경우의 최소 차별화 MVP(참고용, 현재는 만들지 않음): **"폴더 단위 DOCX+XLSX Preeti→유니코드 일괄 변환기 + 변환 전후 비교 리포트."** 머리글·바닥글, 스타일 폰트, run 경계 재배열을 처리하고 MIT 매핑만 사용한다. BS 날짜와 양식 채우기는 빼고, 기존 엔진의 '변경 금지 영역 검증'을 리포트로 내보낸다.

---

## 5. 추가 확인 필요사항

1. 네팔 관보와 MoCIT/DoIT의 유니코드 관련 결정 원문(번호·날짜). 현재는 2007/2010 주장만 있고 출처가 없다.
2. 대법원 유니코드 제출 공지의 연도와 범위, 그리고 하급심(고등·지방법원)으로 확대됐는지 여부 [S2].
3. 「디지털 의사결정 규칙 2083」 원문 중 문서 형식·폰트·기존 기록물 이관 조항(법률위원회 사이트, 이번 세션에서는 접속 불가) [S6].
4. Lok Sewa 컴퓨터 실기 공고에 적힌 입력 방식(Preeti 또는 유니코드)의 공식 근거 [S13][S15].
5. Lipi와 merokalam의 실제 변환 품질: 머리글·바닥글, 스타일 폰트, run 분할, XLSX를 직접 시험해야 한다(이번에는 실행 권한이 없어 미실시).
6. 현지 사이버·타이핑 가게, 법무사·공증 사무소의 Preeti 문서 작업 단가(공개 자료 없음).
7. 지방정부 sifaris 소프트웨어 조달 가격과 공급 업체 수 [S35][S36][S37].
8. 이번 세션 네트워크에서 열람하지 못한 출처(merokalam, ekantipur, myrepublica, lawcommission, hamropatro, fiverr)를 원문으로 재확인.

---

## 출처 (접속일: 2026-12-09)

※ "(열람 불가)"는 WebFetch가 실패해 검색엔진 요약과 스니펫으로만 확인했다는 뜻이다. "(직접 확인)"은 API나 파일을 직접 조회했다는 뜻이다.

- [S1] रातोपाटी, "युनिकोड र प्रिति फन्टको प्राविधिक समस्याले मंगलबार मतदान हुन सकेन" — https://www.ratopati.com/story/530673/voting-could-not-take-place-on-tuesday-due-to-technical-problems-with-unicode-and-priti-font-general-secretary-pokharel (열람 불가)
- [S2] Republica, "SC for document submissions in Unicode" — https://myrepublica.nagariknetwork.com/news/sc-for-document-submissions-in-unicode (열람 불가, 연도 미상)
- [S3] The Himalayan Times, "GIOMS to be made mandatory across all ministries" (2026-01-10) — https://thehimalayantimes.com/nepal/gioms-to-be-made-mandatory-across-all-ministries-minister-kharel (열람 불가)
- [S4] ekantipur, "Integrated office management system mandatory in all ministries" (2026-01-09) — https://ekantipur.com/news/2026/01/09/en/integrated-office-management-system-mandatory-in-all-ministries-communications-minister-kharel-51-55.html (열람 불가)
- [S5] The Kathmandu Post, "Finance ministry rolls out integrated office management system" (2025-09-26) — https://kathmandupost.com/national/2025/09/26/finance-ministry-rolls-out-integrated-office-management-system (열람 불가)
- [S6] ekantipur, "Digital system mandatory in government decisions…" (2026-09-17) — https://ekantipur.com/news/2026/09/17/digital-system-mandatory-in-government-decisions-if-there-is-a-delay-the-file-will-be-forwarded-to-the-higher-level-within-24-hours-38-06.html (열람 불가)
- [S7] प्रशासन, "सरकारी निर्णय प्रक्रिया सरलीकरण तथा डिजिटल बनाउने नियमावली स्वीकृत" (2026-09-16) — https://prasashan.com/2026/09/16/802241/ ; 비슷한 보도: https://himalpress.com/2026/09/government-introduces-regulations-to-speed-up-public-administration/ (열람 불가)
- [S8] OnlineKhabar English, "New directive to ensure standards of Nepal government websites" — https://english.onlinekhabar.com/new-directive-nepal-government-websites.html ; The Himalayan Times — https://thehimalayantimes.com/nepal/new-directive-for-uniformity-in-govt-office-websites (열람 불가)
- [S9] lekhnus.com, "Nepali Unicode: The Global Standard…" — https://www.lekhnus.com/nepali-unicode.html (열람 불가, 2007 채택 주장)
- [S10] Nepali Times, "Ayo Nepali!" — https://nepalitimes.com/ayo-nepali (열람 불가)
- [S11] barala.com.np, Preeti↔Unicode — https://barala.com.np/preeti-unicode.php (열람 불가, 업체 주장)
- [S12] Notary Nepal, Nepali Unicode Converter — https://notarynepal.com/tools/nepali-unicode-converter (열람 불가, 업체 주장)
- [S13] merokalam, Lok Sewa Computer Operator Typing Guide — https://merokalam.com/blog/lok-sewa-computer-operator-typing-guide/ (열람 불가)
- [S14] Loksewa Tayari App, Preeti↔Unicode — https://loksewatayariapp.com/tools/preeti-unicode-converter (열람 불가)
- [S15] 보조 컴퓨터 운영자(Assistant Computer Operator) 시험 범위 블로그 — https://premkarki.com.np/index.php/2026/03/12/syllabus-for-assistant-computer-operator-lok-sewa-aayog-psc-nepal/ (열람 불가)
- [S16] App Store, "Lipi: Preeti to Unicode" — https://apps.apple.com/us/app/lipi-preeti-to-unicode/id1510772708 (열람 불가)
- [S17] merokalam, "Convert Preeti to Unicode DOCX formatting" — https://merokalam.com/blog/convert-preeti-to-unicode-docx-formatting/ (열람 불가)
- [S18] PyPI, npttf2utf 0.3.7 (GPL-3.0, 2021-05-12) — https://pypi.org/project/npttf2utf/ (직접 확인: 메타데이터, wheel 내 소스·map.json 정적 검토)
- [S19] GitHub, casualsnek/npttf2utf (stars 29, GPL-3.0, 최종 push 2023-11-26) — https://github.com/casualsnek/npttf2utf (GitHub 검색 API로 직접 확인)
- [S20] npm, `preeti` 1.0.3 (CC-BY-NC-SA-4.0) — https://www.npmjs.com/package/preeti (registry 직접 확인)
- [S21] PyPI, preeti-unicode-converter 0.1.1 (MIT, 2025-07-20) — https://pypi.org/project/preeti-unicode-converter/ (직접 확인)
- [S22] PyPI, nepali-converter 0.1.1 (MIT 분류, 2026-05-27) — https://pypi.org/project/nepali-converter/ (직접 확인)
- [S23] GitHub, globalpolicy/PreetiToUnicode (MIT) — https://github.com/globalpolicy/PreetiToUnicode (GitHub API 직접 확인)
- [S24] Google Workspace Marketplace, DateBS — https://workspace.google.com/marketplace/app/datebs/40502736063 (열람 불가)
- [S25] Nepali Functions Add-In for Excel — https://sajanmaharjan.com.np/?p=294 ; https://ctal-excel.blogspot.com/2020/02/nepali-functions-addin-for-excel-v6.html (열람 불가)
- [S26] MrExcel 포럼 — https://www.mrexcel.com/board/threads/bifurcate-total-expenses-on-the-basis-of-calendar-months-other-than-ad.1234450/ ; ExcelForum — https://www.excelforum.com/excel-general/1287672-date.html (열람 불가)
- [S27] PyPI, bikram 2.1.4 (MIT, 2082·2083 BS 관보 반영 기록) — https://pypi.org/project/bikram/ (직접 확인)
- [S28] PyPI, nepali-datetime 1.0.8.5 (MIT) — https://pypi.org/project/nepali-datetime/ ; PyPI, nepali 1.2.0 (MIT) — https://pypi.org/project/nepali/ (직접 확인)
- [S29] npm, bikram-sambat 1.8.1 (Apache-2.0), nepali-date-converter 3.4.2 (MIT), nepali-datetime 2.0.0 (GPL-3.0) — https://www.npmjs.com/package/bikram-sambat , https://www.npmjs.com/package/nepali-date-converter (registry 직접 확인)
- [S30] The Himalayan Times(2008-01-15) "Nepal panel proposes correction in Bikram Sambat" 사본 PDF — https://download.bajracharya.org/books/nepal-panel-proposes-correction-in-bikram-sambat-the-himalayan-times-15-Jan-2008.pdf (열람 불가)
- [S31] Fiverr 검색 결과(힌디어 KrutiDev 변환 서비스 예) — https://fiverr.com/typinghubindia/do-fast-hindi-typing-and-krutidev-to-unicode-conversion (열람 불가)
- [S32] Microsoft Marketplace, KrutiDev/DevLys→Unicode Word 애드인 — https://marketplace.microsoft.com/en-us/product/WA200010318 (열람 불가)
- [S33] Nepal GNI per capita 2차 집계 — https://statisticsoftheworld.com/country/nepal/gni-per-capita ; UN DESA LDC profile — https://policy.desa.un.org/sites/default/files/2025-06/ldc_profile_nepal.pdf (열람 불가)
- [S34] The Himalayan Times, "Govt formally starts FEIMS" — https://thehimalayantimes.com/business/govt-formally-starts-feims/ ; The Kathmandu Post(2016-12-19) — https://kathmandupost.com/national/2016/12/19/dofe-launches-online-process-for-work-permit (열람 불가)
- [S35] AashaTech, Digital Sifaris & Darta Chalani — https://www.aashatech.com/products/centralized-digital-sifaris/ (열람 불가)
- [S36] Encraft Technologies, Sifarish Online — https://encrafttech.com.np/product/sifarish-online (열람 불가)
- [S37] World Bank, "Unlocking Digital Citizen-Centric Service Delivery in Federal Nepal" — https://documents1.worldbank.org/curated/en/099062525071015692/pdf/P175376-f7a87c69-0968-4176-88c7-1f03bc266bb9.pdf (열람 불가)
- [S38] e-sifaris·온라인 시민권 추천 관련 보도(검색 요약이 여러 기사를 묶어 제시해 개별 기사 특정 불가) — https://www.onlinekhabar.com/?p=1595852 , https://nepallive.com/story/333185 (열람 불가)
- [S39] DEV Community, "How I built a Nepali Unicode-Preeti converter" — https://dev.to/lipi_converter_e19b494f5b/how-i-built-a-nepali-unicode-preeti-converter-2f86 (열람 불가)
- [S40] Product Hunt, Lipi Converter — https://www.producthunt.com/products/lipi-converter/makers (열람 불가)
- [S41] PyPI, lamisema 1.1.0 (MIT, 레거시 인코딩 정부 PDF 처리) — https://pypi.org/project/lamisema/ (직접 확인)
- [S42] Hamro Patro 변환기 — https://www.hamropatro.com/converter (열람 불가)
- [S43] Sajha Artha, Preeti to Unicode — https://www.sajhaartha.com/preeti-to-unicode (열람 불가)
- [S44] arXiv 2407.04577, 네팔어 PDF 텍스트 추출 비교 연구 — https://arxiv.org/abs/2407.04577v2 (열람 불가)
- [S45] GitHub 검색 API, "preeti unicode" 저장소 73개 등 — https://api.github.com/search/repositories?q=preeti+unicode (직접 확인)
- [S47] Hamro Patro 뉴스, "अब सरकारको माइन्युट र दस्तावेजमा नेपाल संवत् अनिवार्य" — https://www.hamropatro.com/news/details/7849141777311552 (열람 불가)
- [S49] preeti2unicode.com — https://preeti2unicode.com/ (열람 불가)
- [S50] 공공부채관리실 유니코드 다운로드 페이지 — https://pdmo.gov.np/pages/unicode/ ; CTRC — https://ctrc.gov.np/pages/unicode/ (열람 불가)

(S46, S48은 결번)
