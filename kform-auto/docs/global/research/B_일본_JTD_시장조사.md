# B팀 — 일본 一太郎(JTD/JTT) 문서 자동화 시장조사 (J-Form Lock 검토)

- 작성일: 2026. 12. 9.
- 대상: 一太郎(ジャストシステム) 문서(.jtd/.jtt)를 스프레드시트 데이터로 채우고 지정 영역 외 변경이 없음을 검증하는 "J-Form Lock"의 개발 타당성
- 판정 기준: 작업지시서 변경판(`docs/global/00_작업지시서_변경판.md`)의 평가표(80점 이상 개발, 65~79 PoC, 50~64 보류, 50 미만 제외)

---

## 0. 핵심 요약 (결론 먼저)

1. **판정: 제외 (총점 33/100).** 유료 수요 근거가 거의 없고, 핵심 기능(엑셀 데이터 → 一太郎 양식 채움)은 一太郎 본체의 「差込印刷」가 이미 공식 제공한다 [S1][S2].
2. JTD 사용을 **법령으로 의무화한 근거는 찾지 못했다.** 사용은 관공서·경찰의 관행과 기존 문서 때문이며 [S16][S18][S28], 중앙부처 일부는 Word 원칙화로 이동 중이다 [S24][S25][S27].
3. 시장에서 실제로 돈이 오가는 것은 "채우기"가 아니라 **JTD→Word 변환**이고, 가격은 건당 수천 엔·파일당 110~550엔 수준이다 [S31][S33][S34].
4. JTD 형식은 **공식 사양이 공개되지 않았다.** 다만 2026년에 역분석 OSS(ezpzfile-jtd, OpenJTD 등)가 잇따라 나와 읽기·저장을 시도 중이며 아직 개발자 프리뷰 단계다 [S40][S43].
5. 개발하지 않는다. 다만 재평가 조건(아래 5장)이 충족되면 다시 본다. 비용이 들지 않는 후속 조치로 기존 `kform/detect.py`의 JTD 판별을 확장자 기반에서 내용 기반(CFB 컨테이너 + `JSRV_SummaryInformation` 스트림)으로 바꾸는 것만 검토 대상으로 남긴다 [S46].

---

## 1. 조사 방법과 한계

| 구분 | 내용 |
|---|---|
| 사용 도구 | WebSearch(일본어 우선, 이후 영어) 약 40회 |
| 검색어(예) | 一太郎 差し込み印刷 Excel / 一太郎 自治体 廃止 Word / JTD 変換 ツール / 一太郎 マクロ 自動化 / 一太郎 ファイル形式 仕様 / LibreOffice jtd / ココナラ・ランサーズ・クラウドワークス 一太郎 / 一太郎Government / 農林水産省 一太郎 / ezpzfile-jtd, OpenJTD 등 |
| **차단된 사이트** | WebFetch로 원문을 열려 했으나 `www.itmedia.co.jp`, `forest.watch.impress.co.jp`, `www.itreview.jp` 세 곳이 모두 DNS 해석 실패(세션 네트워크 허용 목록 밖)로 열리지 않았다. 같은 원인으로 다른 사이트도 막힐 것으로 보고 **원문 열람을 중단했다.** |
| 결과적 한계 | **이 보고서의 모든 근거는 검색엔진이 돌려준 결과 요약·발췌문에 기반한다. 원문 페이지를 직접 읽어 확인하지 못했다.** 따라서 "확인된 사실"도 "1차·공식 출처의 검색 발췌로 확인"이라는 의미로 한정한다. |
| 확인하지 못한 것 | ココナラ·ランサーズ 출품의 **판매 건수·리뷰 수**, クラウドワークス의 一太郎 관련 현재 모집 건수, JustSystems 사용허락계약(EULA)의 역분석·호환 조항, 현행 一太郎 2026 差込印刷의 지원 데이터 형식 상세, LibreOffice 현행판의 JTD 읽기 품질 |
| 쓰지 않은 것 | 유료 검색·스크래핑 도구(비용 발생), 회원가입·문의·게시·구매 일절 없음. 개인정보 미수집. |

**근거 등급 표기**
- **[확인]** 확인된 사실: 공식·1차 출처(제조사 FAQ, 관공서 문서, 저장소 본문)의 검색 발췌에서 확인
- **[단일]** 보도·단일 출처: 언론·블로그·Q&A 등 한 곳에서만 확인
- **[추정]** 조사자 추정
- **[불가]** 확인 불가

---

## 2. 질문별 조사 결과

### Q1. 누가 아직 JTD를 써야 하나, 왜 쓰나 (법·관행·습관). 의무인가?

| # | 내용 | 등급 | 출처 |
|---|---|---|---|
| 1-1 | 관공서·자치단체용 오피스 제품군 「JUST Government」(一太郎Government 포함), 경찰용 「JUST Police」가 별도 제품으로 존재한다. | [단일] | [S18][S19] |
| 1-2 | 고치현은 JUST 제품군 관공서판(JL-Government) **5,000 라이선스를 버전업 라이선스로** 조달했다(48개월 리스 후 사용권 이전 조건). → 대규모 기존 사용자가 계속 갱신 중 | [확인] | [S16] |
| 1-3 | 국가기관 조달 문서에 표준 오피스로 Microsoft Office/365와 **나란히** 一太郎 Pro 계열이 기재된 사례가 있다(택일·병기 형태). | [단일] | [S17] |
| 1-4 | 법무국(전자증명서 신청서), 후생노동성(개시청구서) 등은 양식을 **一太郎·Word·PDF 중복 배포**한다. 一太郎 형식만 강제하는 것은 아니다. | [확인] | [S20][S21] |
| 1-5 | 2026년도 보조금 양식(JST, JSPS, 후생노동성 조성금)은 Word·Excel·PDF 중심이며 一太郎 형식은 검색에서 보이지 않았다. | [단일](검색 요약) | [S22][S23] |
| 1-6 | 농림수산성은 2017년, 2021년 3월에 「원칙적으로 Word 사용」 통지를 냈다(보도상 "사실상 一太郎 금지"). 외부 기관에서 一太郎 파일을 받으면 곤란하다는 의견이 이유로 언급됨. | [단일](복수 보도, 통지 원문 미확인) | [S24][S25][S26] |
| 1-7 | 나가사키시는 2016년 학교 문서작성 소프트를 Word로 통일하고 一太郎 연간 라이선스를 갱신하지 않았다. | [확인] | [S27] |
| 1-8 | 미야자키현은 청내 PC의 약 절반에서 一太郎를 쓰며, 이유는 과거 문서가 一太郎로 작성되어 있고 PC 갱신 시 표준 설치하기 때문이라고 설명했다고 한다. | [단일](개인 블로그 경유) | [S28] |
| 1-9 | 법률사무소 칼럼: 재판소와 공유할 때 doc(x)가 요구되어 **사실상 jtd는 쓰이지 않게 되었다.** | [단일] | [S29] |
| 1-10 | 인쇄 통판 라쿠스루는 2018. 2. 20.부로 一太郎(jtd) 입고를 중단하고 PDF를 요구했다. | [확인] | [S30] |
| 1-11 | 사용 이유로 세로쓰기, 괘선 양식, 과거 문서 호환, 국산 소프트 선호 등이 거론된다. | [단일](Q&A·블로그) | [S52] |
| 1-12 | **JTD 제출을 법령으로 의무화한 규정은 찾지 못했다.** | [불가](부재 증명 아님) | — |

**정리**: 의무가 아니라 **관행·기존 자산·라이선스 관성**에 따른 사용이다. 관공서 내부(특히 지방·경찰)에는 사용 기반이 남아 있으나, 외부 제출·대외 공유 문서는 Word/PDF로 이동하는 흐름이다 [추정, 1-4~1-10 근거].

### Q2. 기존 JTD 양식(帳票)의 재사용 빈도

| # | 내용 | 등급 | 출처 |
|---|---|---|---|
| 2-1 | 관공서가 一太郎 형식 양식을 배포한다(법무국, 후생노동성, 야마나시현 교육위원회 개별지도계획). → 양식 재사용 자체는 존재 | [확인] | [S20][S21][S22] |
| 2-2 | 一太郎 공식 기능에 Excel·CSV를 이용한 宛名 등 差込印刷, 宛名 라벨 枠 작성이 있다. → 반복 채움 수요는 본체 기능으로 처리되는 구조 | [확인] | [S1][S2][S9] |
| 2-3 | JTD 양식의 **재사용 횟수·건수·사용 부서 수 등 정량 자료는 찾지 못했다.** | [불가] | — |

### Q3. 一太郎의 공식 자동화 기능과 한계

| 기능 | 내용 | 한계 | 등급·출처 |
|---|---|---|---|
| 差込印刷 | Excel 등 표계산 파일·CSV를 데이터로 宛名 등을 差込 인쇄. 첫 행 항목명 유무 설정 가능 | 인쇄 중심. 레코드별 개별 JTD 파일 저장 지원 여부, Google 스프레드시트 직접 연동은 **확인 불가** | [확인] [S1][S2]; 저장 방식 [불가] |
| 매크로 | 시스템 매크로·문서 매크로, 조작 기록, 「JSマクロ編集ツール」로 작성·편집. 문서 열 때 자동 실행 설정 가능. 差込 파일 지정 명령(`PrintMergeFilename`)이 있다는 개인 블로그 기록 | 편집 도구 별도 설치 필요, 신판 매크로(.MCR)는 구판 비호환 | [확인] [S3][S4]; 명령 목록 [단일] [S57] |
| 一太郎プロンプト | 스크립트를 직접 입력·실행. `fl` 명령으로 폴더 단위 JTD→Word 일괄 저장 사례 | 기본 편집 화면에서만 실행, 문서 닫기 명령 없음. 일괄 변환 결과가 .doc만 되는 사례 | [확인] [S5][S6][S7]; 사례 [단일] [S8] |
| COM/외부 API·SDK | 외부 프로그램(VBA·WSH·Python)에서 一太郎를 조작하는 공식 API·SDK·ProgID | **공식 문서를 찾지 못함** | [불가] |
| 실행 환경 | Windows 전용. Mac판·Mac용 뷰어 없음, 一太郎ビューア는 열람 전용 | 서버·Mac·Linux에서 자동화 불가 | [단일] [S42][S51][S58] |
| 최신판 | 一太郎2026(2026. 2. 6. 발매, 통상판 28,600엔): 생성AI ATOK MiRA, 개인정보 체크 등. 一太郎2027(2027. 2. 5. 발매 예정, 통상판 29,700엔): 로컬 LLM 「援筆」 | 신기능은 AI 작문 중심이며 **데이터 연동·양식 자동화 강화 언급은 검색되지 않음** | [단일] [S13][S14][S15] |

### Q4. 기존 변환·자동화·AI 상품과 가격

| 상품/서비스 | 기능 | 가격 | 등급·출처 |
|---|---|---|---|
| 一太郎 본체 | 差込印刷, 매크로, Word 형식 저장, 프롬프트 일괄 변환 | 一太郎2026 통상판 28,600엔(買い切り) | [단일] [S13]; 買い切り [단일] [S53] |
| 一太郎ビューア | 무료 열람·인쇄 | 무료 | [단일] [S51] |
| 데이터 변환 서비스 auinc | 一太郎 등 변환 | 기본 16,500엔(20파일까지), 초과 1파일 550엔 | [단일] [S33] |
| 데이터 변환 서비스 smart-favo | 一太郎 파일 변환 | 20파일까지 4,290엔, 초과 1파일 110엔 | [단일] [S34] |
| 스튜디오 아르 PC 서포트 | 파일 변환 | 기본 2,000엔 + 1파일 100엔 | [단일] [S35] |
| convert.guru | JTD 온라인 변환(1파일씩) | 무료 | [단일] [S36] |
| Antenna House | PDF 제품에서 一太郎 8~2016 형식(.jtd)으로 변환 기능, 구 「リッチテキスト・コンバータ」 | 현행 가격 미확인(2008년판 표준 34,650엔) | [확인] [S37]; 가격 [단일] [S39] |
| RPA(WinActor 등) | 관공서 문서 자동 작성 사례는 Word 기반 | 一太郎 연동 사례 **찾지 못함** | [단일] [S55] |
| OSS: ezpzfile-jtd | JTD 열기·편집·**JTD로 저장**, Rust 엔진 + 브라우저 워드프로세서 + 형식 사양서. MIT/Apache-2.0 | 무료 | [확인] [S40][S41] |
| OSS: OpenJTD(rjtd), Tika-JTD, jtdlib | JTD 텍스트 추출·md/json/pdf 내보내기, 검색·RAG용 파서, Python 리더 | 무료 | [확인] [S43][S44][S45] |
| 一太郎 양식 → Word 표 전환 개발 사례 | 타 플랫폼 이슈 제목 「一太郎の様式を Word の表に写し、変換して保存・検索できるようにする」 | — | [단일] [S54] |
| **JTD 양식에 스프레드시트 데이터를 채우고 비지정 영역 보존을 검증하는 상품** | — | — | **찾지 못함** [불가] |

### Q5. JTD 형식의 공개 여부·제3자 생성의 적법성·一太郎 없이 쓰기

| # | 내용 | 등급 | 출처 |
|---|---|---|---|
| 5-1 | JustSystems가 JTD 사양을 공개했다는 정보는 찾지 못했다. | [불가] | — |
| 5-2 | 컨테이너는 OLE2 복합 문서(CFB). PRONOM은 `JSRV_SummaryInformation`, `Header` 스트림을 식별 시그니처로 등록 | [확인] | [S46] |
| 5-3 | LibreOffice 네이티브 JTD 가져오기: 2017년 기능 요청(Bug 109028)이 있었고 해결 여부는 미확인. 2009년 OpenOffice.org용 「Ichitaro Document Filter」(一太郎 8~11 읽기, **저장 불가**, 세로쓰기·이미지 손실 보고) | [확인](요청 존재) / [단일](품질) | [S47][S48][S49] |
| 5-4 | Word 2016의 「파일 복구 컨버터」로 jtd를 읽을 수 있었다는 보고 | [단일] | [S50] |
| 5-5 | **一太郎 없이 JTD 쓰기**: (a) Antenna House 상용 제품이 一太郎 8~2016 형식 출력 지원 [확인][S37](과거 Q&A에서도 같은 회사 변환기로 jtd 출력 가능하나 라이브러리가 아닌 패키지라는 답변 [단일][S38]), (b) ezpzfile-jtd가 JTD 저장을 지원하며 결과를 **一太郎ビューア에서 열리는지로 확인**(실제 一太郎에서의 편집 호환성 검증은 확인 못함), 개발자 프리뷰 단계 [확인][S40][S41] | 위 표기 | |
| 5-6 | JustSystems EULA의 역분석·파일 형식 관련 조항, 역분석 기반 JTD 생성의 법적 허용 여부 | [불가] | — |
| 5-7 | 「一太郎」는 JustSystems 상표(상품명에 사용 시 주의) | [확인] | [S40] |

**정리**: 공식 경로로는 "一太郎가 설치된 Windows에서 매크로/프롬프트로 생성"뿐이다. 비공식 경로(역분석 OSS)는 2026년에 급진전했으나 **서식 보존이 핵심인 Form Lock 용도에 쓸 만큼 검증되지 않았다** [추정].

### Q6. 비용 지불 의사의 근거

| # | 내용 | 등급 | 출처 |
|---|---|---|---|
| 6-1 | ココナラ 「一太郎⇔Word 変換いたします！」: 수작업 변환, 3,000엔, A4 약 3장, 3일 납품. **판매 건수·리뷰 수는 확인 못함** | [단일] | [S31] |
| 6-2 | ランサーズ 「一太郎ファイル(.jtd)をword(.doc)ファイルに変換するだけの仕事」: 예산 1~5,000엔, 2024. 6. 30. 모집 종료 | [단일] | [S32] |
| 6-3 | 변환 대행 업체 가격: 파일당 100~550엔 + 기본료 2,000~16,500엔 | [단일] | [S33][S34][S35] |
| 6-4 | クラウドワークス에서 一太郎를 지정한 문서 작성·자동화 의뢰는 **검색되지 않음** | [불가] | — |
| 6-5 | **一太郎 양식 자동 채움·差込 자동화에 대한 유료 의뢰·판매 사례는 찾지 못함** | [불가] | — |
| 6-6 | JustSystems 매출(2026년 3월기 515억엔, 증수)은 회사 전체 수치로 一太郎 단독 매출이 아님 | [단일] | [S56] |

**정리**: 지불 의사가 확인되는 영역은 **저가의 일회성 변환(JTD→Word)** 뿐이고, 이는 "JTD를 계속 쓰기"가 아니라 "JTD에서 벗어나기" 수요다 [추정].

---

## 3. 평가표

| 항목 | 배점 | 점수 | 근거 |
|---|---|---|---|
| 법률·행정·관행에 따른 사용 필요성 | 20 | **7** | 법적 의무 근거 없음(1-12). 관공서·경찰의 관행적 사용과 대규모 라이선스 갱신은 확인(1-1, 1-2) — 다만 양식은 Word/PDF 병행 배포(1-4)이고 중앙부처·법조·인쇄업은 이탈 중(1-6, 1-9, 1-10) |
| 반복 업무 발생 빈도 | 15 | **5** | 一太郎 양식 배포·差込 기능은 존재(2-1, 2-2). **정량 근거 없음**(2-3) |
| 기존 업무의 불편 수준 | 15 | **6** | 불편은 주로 Word 변환 시 괘선·레이아웃 깨짐, Mac·브라우저 열람 불가에 집중(Q3, [S10][S11][S12][S59]). 一太郎 안에서 데이터를 채우는 불편에 대한 불만은 **근거 없음** |
| 경쟁 상품 부족 및 차별화 가능성 | 20 | **5** | 핵심 기능(엑셀→양식 채움)을 一太郎 본체 差込印刷가 제공(Q3). 변환은 저가 서비스·무료 OSS 다수(Q4). 차별화 요소("비지정 영역 불변 검증", 一太郎 미설치 환경 실행)에 대한 수요 **근거 없음** |
| 고객의 비용 지불 의사 | 15 | **3** | 확인된 유료 거래는 3,000엔 수작업 변환, 5,000엔 이하 예산 의뢰(종료), 파일당 100~550엔 변환(6-1~6-3). 채움 자동화 유료 사례 **근거 없음**(6-5). 판매량 확인 불가 |
| 기술 구현 가능성 및 라이선스 | 10 | **4** | CFB 컨테이너는 공개 사양(5-2), OSS 역분석 진척(5-5). 그러나 공식 사양 없음, 쓰기 결과는 뷰어 수준 검증뿐, EULA·역분석 적법성 **확인 불가**(5-6) |
| 기존 엔진 재사용 가능성 | 5 | **3** | 재사용 가능: 데이터 일괄 처리(`batch.py`), 스프레드시트 연동, 일본 연호(`locales.py`), "바뀌지 않은 부분은 바이트 동일" 검증 개념(CFB 스트림 단위로 적용 가능 [추정]). 재사용 불가: `analyze.py`·`fill.py`·`verify.py`는 HWPX XML 전용이라 JTD 이진 형식에는 새로 작성 필요 |
| **합계** | **100** | **33** | **50 미만 → 제외** |

---

## 4. 권고

**결정: 제외(개발하지 않음).**

이유
1. **수요의 방향이 반대다.** 확인된 유료 거래는 "JTD를 Word로 옮기기"이고, 우리가 만들려는 "JTD 양식을 계속 쓰면서 채우기"에 돈을 낸 사례가 없다.
2. **기존 도구가 이미 그 일을 한다.** JTD 양식을 가진 사람은 一太郎가 설치되어 있으므로 差込印刷·매크로로 채울 수 있다. 우리 차별점(불변 검증, 미설치 환경)은 수요 근거가 없다.
3. **기술 위험이 크다.** 공식 사양이 없고, 역분석 OSS도 프리뷰 단계라 "서식을 하나도 안 바꿨다"를 보장하는 상품의 전제가 성립하지 않는다. 법적 허용 범위도 확인하지 못했다.
4. 주 3~5시간, 추가 비용 0원이라는 여건에서 한국 K-Form 공개·크몽 실매출 검증에 시간을 쓰는 것이 낫다.

**MVP 제안 없음**(제외 판정). 대신 비용 없는 조치 하나만 남긴다.
- (선택) `kform/detect.py`의 JTD 판별을 확장자 추정에서 **내용 기반 판별**(CFB 매직 넘버 + `JSRV_SummaryInformation`/`Header` 스트림 존재)로 보강하는 것을 검토한다 [S46]. 이는 상품이 아니라 공통 엔진의 정확도 개선이며, 이 보고서 작성 과정에서는 코드를 수정하지 않았다.

**재평가 조건**(하나라도 충족되면 평가표를 다시 매긴다)
- 일본 측에서 "一太郎 양식 자동 채움"에 대한 **유료 문의 3건 이상**이 실제로 들어온 경우
- ezpzfile-jtd 등 OSS의 JTD 쓰기가 **실제 一太郎에서 열고 편집·저장했을 때 서식 손실이 없음**이 공개 검증된 경우
- 관공서가 JTD 제출을 요구하는 규정, 또는 대량의 JTD 양식 기반 반복 업무가 정량 자료로 확인된 경우

---

## 5. 추가 확인 필요사항

| # | 항목 | 확인 방법(비용 0원, 연락 없이) |
|---|---|---|
| 1 | 一太郎2026 差込印刷이 레코드별 **개별 JTD 저장**을 지원하는지, 지원 데이터 형식(xlsx 직접, Google 스프레드시트 여부) | JustSystems 공식 FAQ [S1][S2] 원문 열람(현재 세션에서 원문 열람 차단) |
| 2 | 외부 프로그램에서 一太郎를 조작하는 공식 COM/API 존재 여부 | 一太郎 도움말·FAQ에서 「オートメーション」 검색 |
| 3 | JustSystems EULA의 역분석·호환 조항, 제3자 JTD 생성의 적법성 | 제품 동봉 사용허락계약서 열람, 필요 시 일본 법률 전문가 의견(승인 후) |
| 4 | ココナラ·ランサーズ 一太郎 관련 출품의 판매 건수·리뷰 수 | 각 페이지 원문 열람(로그인 없이 가능한 범위) |
| 5 | ezpzfile-jtd·OpenJTD의 쓰기 품질(괘선·세로쓰기·표) | 저장소 문서·이슈 열람, 공개 테스트 결과 확인 |
| 6 | LibreOffice 현행판의 JTD 읽기 지원 여부(Bug 109028 상태) | LibreOffice 버그질라 원문 열람 |
| 7 | 미야자키현 "청내 PC 절반 一太郎" 발언의 원 출처(의회 회의록) | 현의회 회의록 검색 |
| 8 | 농림수산성 Word 원칙화 통지의 원문 | 정보공개 자료·공식 발표 열람 |

---

## 출처 (접속일: 2026-12-09, 모두 검색 결과 발췌 기준이며 원문 직접 열람은 하지 못함)

- [S1] JustSystems サポート FAQ 036816「Excelなどの表計算ファイルを利用して、宛名などを差込印刷する」 https://support.justsystems.com/faq/1032/app/servlet/qadoc?QID=036816
- [S2] JustSystems サポート FAQ 045302(同題) https://support.justsystems.com/faq/1032/app/servlet/qadoc?QID=045302
- [S3] JustSystems FAQ 038893「マクロを使ってよく使う操作を自動化する」 https://support.justsystems.com/faq/1032/app/servlet/qadoc?QID=038893
- [S4] JustSystems FAQ 032202「マクロを作成して操作を自動化したい」 https://support.justsystems.com/faq/1032/app/servlet/qadoc?QID=032202
- [S5] JustSystems FAQ 038951「一太郎プロンプトとマクロ機能の違い」 https://support.justsystems.com/faq/1032/app/servlet/qadoc?QID=038951
- [S6] JustSystems FAQ 026801「一太郎プロンプトを使って、よく使う操作を自動化する」 https://support.justsystems.com/faq/1032/app/servlet/qadoc?QID=026801
- [S7] 一太郎Web 一太郎プロンプト講座 https://www.ichitaro.com/prompt/prompt25.html
- [S8] 個人ブログ「一太郎の文書をWord形式に一括変換する方法～一太郎プロンプト」 https://nasunoblog.blogspot.com/2015/11/how-to-convert-ichitaro-to-word.html
- [S9] 一太郎Web「一太郎2014 徹編 宛名ラベル」PDF https://www.ichitaro.com/tech/pdf/140326_02.pdf
- [S10] JustSystems FAQ 038528「Word形式の文書を作成すると、行間罫線の位置がずれる」 https://support.justsystems.com/faq/1032/app/servlet/qadoc?QID=038528
- [S11] JustSystems FAQ 056477「Microsoft Word→一太郎の互換性」 https://support.justsystems.com/faq/1032/app/servlet/qadoc?QID=056477
- [S12] JustSystems FAQ 043541「罫線を含む文書を一太郎とWordとでやりとりすると、レイアウトが異なる」 https://support.justsystems.com/faq/1032/app/servlet/qadoc?QID=043541
- [S13] 幻冬舎ゴールドオンライン「一太郎2026 プラチナ」発売記事 https://gentosha-go.com/articles/-/73692
- [S14] テクノエッジ 2026-11-25 ATOK・一太郎2027 発表記事 https://www.techno-edge.net/article/2026/11/25/5813.html
- [S15] GameBusiness.jp 2026-11-26 同記事 https://www.gamebusiness.jp/article/2026/11/26/28862.html
- [S16] 高知県 調達関連資料(JUST製品 JL-Government 5,000ライセンス) https://www.pref.kochi.lg.jp/doc/2025031700109/file_contents/file_20253171174542_1.pdf
- [S17] 国土交通省近畿地方整備局 行政事務資料(標準オフィスソフト記載) https://www.kkr.mlit.go.jp/plan/jigyousya/technical_information/consultant/support/ol9a8v000003i0nt-att/gyouseijimu20260113.pdf
- [S18] クラウド Watch「法人向け『JUST Office/Government/Police』は6月9日発売に」 https://cloud.watch.impress.co.jp/docs/news/438879.html
- [S19] クラウド Watch(JUST Government 5、公用文作成の考え方対応) https://cloud.watch.impress.co.jp/docs/news/1402223.html
- [S20] 法務局 電子証明書の発行申請書の様式 https://houmukyoku.moj.go.jp/homu/ELECTRON_13-1.html
- [S21] 厚生労働省 中央労働委員会 開示請求申請書等様式 https://www.mhlw.go.jp/churoi/koukai/youshiki.html
- [S22] 山梨県 個別の指導計画 https://www.pref.yamanashi.jp/tokushi-jiseishien/tokubetsushien/kobetusidoukeikaku.html / JST 次世代研究者挑戦的研究プログラム 各種手続き https://www.jst.go.jp/jisedai/spring/jimu/index.html
- [S23] 日本学術振興会 科研費 交付申請時の様式(A様式) https://www.jsps.go.jp/j-grantsinaid/17_koufu/youshiki_a.html
- [S24] キャリコネニュース「法案ミスで"一太郎禁止"報道に農水省『ミスが原因ではない』」 https://news.careerconnection.jp/news/social/114409/
- [S25] エキサイトニュース(Sirabee)「農水省が『一太郎』の事実上禁止を通知」2021-03-31 https://www.excite.co.jp/news/article/Sirabee_20162545274/
- [S26] J-CAST ニュース 2018-01 一太郎関連記事 https://www.j-cast.com/2018/01/18319038.html?p=all
- [S27] 長崎市 教育厚生委員会追加資料(一太郎 利用終了) https://www.city.nagasaki.lg.jp/uploaded/attachment/18522.pdf
- [S28] 個人ブログ「なぜ自治体は『一太郎』を使い続けるのか？ 宮崎県議会で質問」 https://yuitannel.blog.jp/archives/1080461594.html
- [S29] 弁護士法人英明法律事務所「裁判所に提出する書類の形式」 https://rc-gr.com/2019/02/14/%E8%A3%81%E5%88%A4%E6%89%80%E3%81%AB%E6%8F%90%E5%87%BA%E3%81%99%E3%82%8B%E6%9B%B8%E9%A1%9E%E3%81%AE%E5%BD%A2%E5%BC%8F/
- [S30] ラクスル お知らせ「一太郎(jtd)、花子(jhd)で作成されたデータのご入稿停止」 https://raksul.com/news/308/
- [S31] ココナラ「一太郎⇔Word 変換いたします！」 https://coconala.com/services/69827
- [S32] ランサーズ「一太郎ファイル(.jtd)をword(.doc)ファイルに変換するだけの仕事」 https://www.lancers.jp/work/detail/5023631
- [S33] auinc データコンバート https://www.auinc.co.jp/data/dataconvert.html
- [S34] smart-favo データ変換サービス https://smart-favo.com/conversion/
- [S35] スタジオアールPCサポート ファイル変換サービス https://st-ar.ptu.jp/studioart_word.html
- [S36] convert.guru JTD コンバーター https://convert.guru/ja/jtd-konbata
- [S37] アンテナハウス PDF製品マニュアル「一太郎へ変換」 https://www.antenna.co.jp/pdfocr/pdfocr-manual_webpage/HID-FILE-CONVERT-JTD.html
- [S38] 人力検索はてな「一太郎形式（拡張子jtd）のファイルを書き出すWindowsプログラム」 https://q.hatena.ne.jp/1395718234
- [S39] バリュープレス「リッチテキスト・コンバータ20」発売 https://www.value-press.com/pressrelease/28599
- [S40] GitHub ezpzfile/ezpzfile-jtd https://github.com/ezpzfile/ezpzfile-jtd
- [S41] GitHub ezpzfile-jtd Release 0.4.2 https://github.com/ezpzfile/ezpzfile-jtd/releases/tag/v0.4.2
- [S42] Qiita「一太郎.jtdをMac/Linux/ブラウザで扱う際に検討したいOSSエンジン」 https://qiita.com/gitmeshi/items/1ef877abd0ec26983c28
- [S43] GitHub OpenJTD/rjtd https://github.com/KimEJ/OpenJTD
- [S44] GitHub KHiyowa/Tika-JTD https://github.com/KHiyowa/Tika-JTD
- [S45] GitHub omote-masahito/jtdlib https://github.com/omote-masahito/jtdlib
- [S46] The National Archives PRONOM fmt/1400(Ichitaro Document) https://pronom.nationalarchives.gov.uk/fmt/1400
- [S47] LibreOffice Bug 109028「support for Ichitaro (.jtt, .jtd)」 https://lists.freedesktop.org/archives/libreoffice-bugs/2017-July/020294.html
- [S48] 窓の杜 2009-02-02 OpenOffice.org 一太郎フィルター記事 https://forest.watch.impress.co.jp/article/2009/02/02/oooichitaro.html
- [S49] Apache OpenOffice Extensions「Ichitaro Document Filter」 https://extensions.openoffice.org/en/project/ichitaro-document-filter
- [S50] Qiita「Word2016で一太郎(.jtd)ファイルを読み込めることが判明（ファイル修復コンバーター）」 https://qiita.com/harryyuni/items/7172efe01fc061337bd0
- [S51] 窓の杜 ライブラリ「一太郎ビューア」 https://forest.watch.impress.co.jp/library/software/ichitaroview/
- [S52] Yahoo!知恵袋「官公庁でワードを使わずに一太郎を使ってるところ多いけど…」 https://detail.chiebukuro.yahoo.co.jp/qa/question_detail/q13143279833 / 個人ブログ「地方公務員は本当に一太郎ばかり使っているのか？」 https://ps-kimotaku.officeblog.jp/archives/6423294.html
- [S53] JustSystems 一太郎Pro 価格・購入 https://www.justsystems.com/jp/products/ichitaro_pro/price/
- [S54] GitHub imanect-labs/shiki-platform Issue #1837 https://github.com/imanect-labs/shiki-platform/issues/1837
- [S55] 国土交通省北陸地方整備局「RPAソフトウェアを活用した業務改善の事例～入札契約手続き関係書類の自動作成～」 https://www.hrr.mlit.go.jp/library/happyoukai/R2/b/b-02.pdf
- [S56] the-shashi ジャストシステムの売上高推移 https://the-shashi.com/tse/4686/financials/sales/
- [S57] 個人ブログ「一太郎マクロ」(マクロ命令一覧) https://ameblo.jp/lm064574/entry-10302200921.html
- [S58] Wikipedia「Ichitaro (word processor)」 https://en.wikipedia.org/wiki/Ichitaro_(word_processor)
- [S59] マネーフォワード「一太郎のファイルをワード（Word）に変換するには？」 https://biz.moneyforward.com/work-efficiency/basic/26475/
