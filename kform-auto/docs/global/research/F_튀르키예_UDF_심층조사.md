# 팀 F: 튀르키예 UYAP UDF 청원서 일괄 생성 도구 심층 검증 보고서

- 작성일: 2026-12-09 (모든 출처 접근일도 2026-12-09)
- 검증 대상: 스프레드시트 데이터로 UYAP UDF 청원서(dilekçe)를 일괄 생성하고, 채우기 필드 밖이 바뀌지 않았음을 검증하는 튀르키예 변호사용 도구
- 이전 평가: `E_신규국가_틈새시장_발굴.md` 3.1절, 71점(PoC 권고). 그때는 튀르키예 사이트가 막혀 검색 요약만 근거로 썼다.
- 범위: 법적 근거, 수요, 경쟁, 지불 의사, 위험. UDF 형식의 기술 분석은 다른 엔지니어가 맡으므로 하지 않았다.

---

## 0. 핵심 요약 (결론 먼저)

1. **재채점 결과 62점이다(이전 71점보다 9점 낮음). 판정은 보류(50~64)다.** 개발이나 제품화 PoC로 넘어가지 말고, 아래 5장의 조건이 확인될 때만 다시 검토할 것을 권한다.
2. **UDF 필수 여부는 이전보다 강하게 확인됐다.** 법무부 Avukat Portal 공개 화면 문구에 "Sadece UDF dosyalarını imzalayabilirsiniz"(UDF 파일만 서명할 수 있습니다)가 있다. 다만 UDF를 직접 의무화한 법령 조문은 찾지 못했다. 법령은 "보안 전자서명"을 요구할 뿐이고, UDF는 시스템 설계상 강제다.
3. **경쟁 점수를 11점에서 6점으로 크게 낮췄다.** 엑셀 목록과 UDF 서식으로 청원서를 일괄 생성하는 브라우저 기반 오픈소스 도구가 GitHub에 있다고 검색 결과가 보여 준다(원문은 열지 못함). 무료 UDF 비교(diff) 도구, 구조 검증 기능이 있는 무료 웹 편집기, UDF를 출력하는 유료 AI 도구도 여러 개 확인했다.
4. **불편 수준도 낮췄다(11점→9점).** 법무부가 2026-11-09에 웹·모바일 편집과 웹 서명을 지원하는 새 UDF Web Editor를 발표했다. 반복되는 집행 요청 일부는 포털의 정형 요청 화면(예: 은행 89/1 haciz ihbarnamesi)과 e-Takip XML로 처리된다.
5. **수요 자체는 크다.** 진행 중인 집행 사건이 약 2,668만 건이고, 2026년 신규 접수가 12월 9일까지 약 980만 건이다(UYAP 보고서를 인용한 imer.av.tr 집계). 법률 AI 도구가 월 799~9,800 TL에 팔리고 있어 지불 문화도 있다. 그러나 "일괄 UDF 생성"만 따로 사는 수요의 근거는 찾지 못했다.

---

## 1. 조사 방법과 한계

### 1.1 직접 열람과 검색 요약의 구분

| 호스트 | 결과 | 비고 |
|---|---|---|
| www.uyap.gov.tr | **직접 열람 성공** | 홈, UYAP Editör, e-Takip, Hizmetler, 뉴스 4건 |
| avukat.uyap.gov.tr | **직접 열람 성공(공개 로그인 페이지만)** | 로그인하지 않았다. SPA라서 본문이 없다. 그래서 브라우저가 받는 공개 JS 리소스(`/static/js/main.368f8bb5.js`)에서 화면 문구만 문자열로 검색했다. 실행하거나 형식을 분석하지는 않았다. 기능이 실제로 어떻게 동작하는지는 로그인이 필요해 확인하지 못했다. |
| www.barobirlik.org.tr | **직접 열람 성공** | 홈, 서비스 목록(hizmetlerimiz) |
| imer.av.tr | **직접 열람 성공** | UDF 도구 모음, 편집기, 비교, 서명 브리지, 청원서 생성기, 집행 통계, 가이드 |
| kadimhukuk.com.tr | **직접 열람 성공** | UDF 변환 도구, 2026년 법률 AI 도구 비교 글, 집행 청원서 예시 글 |
| www.mevzuat.gov.tr | **실패**(허용 호스트지만 40초와 90초 모두 연결 시간 초과, `mevzuat.gov.tr`는 프록시 403) | 법령 원문은 검색 요약에 의존했다. |
| d.barobirlik.org.tr, rayp.adalet.gov.tr, higm/adlisicil.adalet.gov.tr, anayasa.gov.tr, apps.apple.com, github.com, hukukihaber.net, lexpera.com.tr, kazimceylan.av.tr, icratek/davatek/burotek, bionluk.com, armut.com, eksisozluk.com 등 | **차단**(프록시 403 또는 연결 불가) | 이 출처들은 모두 **검색 요약**으로만 다뤘고, 본문에 [검색 요약]으로 표시했다. |

- 참고: 세션의 WebFetch 도구는 허용 호스트에서도 DNS 오류가 났다. 그래서 프록시를 거치는 `curl`로 HTML을 받아 텍스트로 바꿔 읽었다.

### 1.2 신뢰도 태그
- **확인된 사실(원문 열람)**: 이번에 원문을 직접 열어 문구를 확인한 경우
- **보도·단일 출처**: 직접 열었지만 업체나 법률사무소의 자기 주장이거나 2차 인용인 경우, 또는 검색 요약에만 있는 단일 출처인 경우([검색 요약]을 함께 표시)
- **추정**: 조사자의 추론
- **확인 불가**: 찾지 못했거나, 출처가 충돌하거나, 차단되어 열지 못한 경우

### 1.3 한계
1. 가입, 로그인, 문의, 게시, 구매를 하지 않았다. 그래서 포털의 "ŞABLON(서식)"이나 정형 요청 화면이 실제로 어떤 범위를 다루는지는 확인하지 못했다.
2. 법령 원문(mevzuat.gov.tr)과 TBB 보고서 원본(d.barobirlik.org.tr)은 열지 못했다. 이 부분 인용은 검색 요약 수준이다.
3. 경쟁 오픈소스 도구(GitHub)는 차단되어 README를 확인하지 못했다. 기능 설명은 검색 요약 그대로다.
4. 환율 환산은 하지 않았다. 가격은 원문 통화(TL)로 적었다.
5. **이전 보고서 정정:** 이전 보고서는 Flathub의 UYAP Editor를 "법무부 배포 [확인된 사실]"로 적었다. 이번 검색 요약에서 해당 등록이 "법무부가 공식 지원하지 않는 커뮤니티 패키지"라는 문구가 나왔다 [검색 요약, S44]. 공식 배포처는 uyap.gov.tr/UYAP-Editor다 [확인된 사실, S5].

---

## 2. 질문별 결과

### 2.1 질문 1: 법적 근거. UDF가 왜 필수이고, PDF는 허용되는가

| # | 주장 | 태그 | 출처 |
|---|---|---|---|
| 1-1 | HMK(민사소송법) 445조는 "Elektronik ortamda, güvenli elektronik imza kullanılarak dava açılabilir, harç ve avans ödenebilir, dava dosyaları incelenebilir."(전자 환경에서 보안 전자서명으로 소를 제기하고 인지·예납금을 내고 기록을 열람할 수 있다)라고 규정한다. 또 "Güvenli elektronik imza ile oluşturulan tutanak ve belgeler ayrıca fizikî olarak gönderilmez."(보안 전자서명으로 작성한 조서와 문서는 따로 실물로 보내지 않는다)라고 정한다. **형식(UDF)은 언급하지 않는다.** | 보도·단일 출처 [검색 요약: 법률사무소 사이트의 조문 인용. mevzuat.gov.tr 원문은 연결 시간 초과로 확인 못 함] | S31 |
| 1-2 | HMK 시행규칙(2012, Resmî Gazete 28253)은 "Taraf ve vekilleri ile diğer ilgililer güvenli elektronik imza ile imzalayarak UYAP aracılığıyla mahkemeler veya hukuk dairelerine elektronik ortamda bilgi ve belge gönderebilecek."(당사자와 대리인은 보안 전자서명으로 서명해 UYAP로 문서를 보낼 수 있다)라고 정한다. 항 번호는 판본마다 다르고(4항 또는 5항), 현행 유효 여부도 출처마다 다르다. 이 규정 역시 **형식은 정하지 않는다.** | 보도·단일 출처 [검색 요약] | S32 |
| 1-3 | **UDF를 명시적으로 의무화한 법령, 규칙, 고시 조문은 찾지 못했다.** | 확인 불가 | — |
| 1-4 | 법무부 Avukat Portal의 공개 화면 리소스에 "**Sadece UDF dosyalarını imzalayabilirsiniz.**"(UDF 파일만 서명할 수 있습니다), "**İmzalı belge beklenen UDF formatında değil.**"(서명된 문서가 예상한 UDF 형식이 아닙니다), "UDF tipinde bir evrak değildir." 문구가 있다. 즉 **포털에서 전자서명하는 본문 문서는 시스템상 UDF로 강제된다.** | 확인된 사실(공식 사이트의 공개 리소스 문구. 실제 동작은 로그인이 필요해 미확인) | S9 |
| 1-5 | 같은 리소스에 문서 작성 단계의 탭 "ŞABLON"(서식)과 "BİLGİSAYARDAN ANA EVRAK SEÇ"(컴퓨터에서 본 문서 선택), 안내문 "Bu alandan Yalnızca ana evrak dosyası seçilir. Ek evraklar bir sonraki adımda eklenir."(여기서는 본 문서만 고르고, 첨부는 다음 단계에서 추가한다)가 있다. 스캔 설정의 "Evrak Formatı: TIFF / PDF" 문구도 있다. 본문과 첨부가 분리된 구조이고, **첨부는 PDF·TIFF가 가능하다는 정황**이다. | 확인된 사실(문구 존재) / 기능 범위는 확인 불가 | S9 |
| 1-6 | 법무부의 감정인·위원 신청 지침에는 "Word, pdf vb. gibi diğer programlar ile oluşturulan dilekçeler gönderilememektedir."(Word, PDF 같은 다른 프로그램으로 만든 청원서는 보낼 수 없다)라는 문구가 있다. 이 문구는 해당 하위 시스템의 지침이다. | 보도·단일 출처 [검색 요약, rayp.adalet.gov.tr 차단] | S30 |
| 1-7 | 법무부 HİGM 지침은 첨부를 jpg, tif, png, pdf로 올릴 수 있다고 하고, 헌법재판소 온라인 청구 지침은 pdf와 udf를 허용 형식으로 적는다(이전 보고서의 근거). | 보도·단일 출처 [검색 요약, 원문 차단] | S33 |
| 1-8 | "UDF 외 형식에서는 전자서명이 동작하지 않아 Word·PDF 청원서를 보낼 수 없다"는 문장은 검색 요약에서는 kadimhukuk.com.tr에 있는 것으로 나왔다. 그러나 **이번에 연 현재 페이지에는 이 문장이 없다.** 현재 페이지에는 "Dönüştürme ve düzenleme elektronik imza geçerliliğini taşımaz"(변환·편집하면 전자서명의 유효성이 옮겨지지 않는다)는 문구만 있다. | 보도·단일 출처(과거 판본 추정) | S19 |
| 1-9 | 법무부는 2026-11-09 "Yeni UDF Web Editör"를 공지했다. 웹·모바일 편집("Platformdan bağımsız düzenleme"), "Web üzerinden imzalama: Evrakların web ortamında imzalanabilmesi sağlanmıştır", 자동 저장, "Otomatik Metin", 맞춤법 검사, PWA 오프라인 작업을 지원한다. **형식은 여전히 UDF다.** | 확인된 사실(원문 열람) | S2 |
| 1-10 | 2026-11-07 포털 업데이트로 "UDF evrakı PDF olarak indirilebilmektedir"(UDF 문서를 PDF로 내려받을 수 있다)가 가능해졌다. 이것은 **열람·출력용**이다. PDF 제출을 허용한다는 뜻이 아니다. | 확인된 사실(원문 열람) | S4 |
| 1-11 | 현재 **전자서명된 PDF를 본문 청원서로 받아 주는 UYAP 경로는 찾지 못했다.** PDF는 첨부와 일부 하위 포털(헌법재판소 청구 등)에서만 허용된다는 정황이 있다. | 추정(1-4~1-7 종합) | — |

**결론:** 법령이 요구하는 것은 "보안 전자서명"이다. UDF는 법무부 시스템이 서명 단계에서 UDF만 받도록 설계했기 때문에 사실상 의무다. 이 강제성은 우리 도구에 유리하다. 다만 법무부가 같은 형식의 공식 무료 웹 편집기와 웹 서명을 동시에 강화하고 있어, "UDF를 다루기 어렵다"는 불편은 줄어드는 추세다.

### 2.2 질문 2: 반복적이고 양이 많은 청원서 유형과 수치

| # | 주장 | 태그 | 출처 |
|---|---|---|---|
| 2-1 | UYAP 보고서를 인용한 집계에 따르면 2026-12-09 기준 진행 중인 집행·파산 사건은 **26,680,982건**이다. 2026-01-01부터 12-09까지 신규 접수 **9,796,035건**, 종결 7,107,174건이다. 월별 신규 접수는 약 64만~101만 건이다(2026-05 635,494건, 2026-06 1,005,896건). | 보도·단일 출처(imer.av.tr 원문 열람. 1차 자료인 UYAP İstatistik은 직접 열지 못함) | S16 |
| 2-2 | 법무부 "Adalet İstatistikleri 2025"(표 61)을 인용한 검색 요약에 따르면 2025년 집행 사무소의 처리 대상은 33,034,679건, 종결은 8,959,318건, 이월은 24,075,361건이다. 다른 보도는 2025년 집행·파산 합계를 35,284,514건으로 적는다. | 보도·단일 출처 [검색 요약, adlisicil.adalet.gov.tr 차단] | S34 |
| 2-3 | 집행 개시는 법무부 e-Takip XML로 대량 처리할 수 있다. 법무부는 다른 집행관리 프로그램의 데이터를 e-Takip 요청으로 옮기는 XML 명세와 프로그램을 배포한다. 페이지에 "11.12.2026 Tarihli XML Bilgilendirme Duyurusu" 항목이 있다(오늘 이후 날짜지만 페이지 표기 그대로 적음). **집행 개시는 UDF 청원서 시장이 아니다.** | 확인된 사실(원문 열람) | S6 |
| 2-4 | 2026-12-09 포털 업데이트 공지에 "Banka 89/1 ve üçüncü şahıs 89 ihbarnamesi taleplerine 'Doğacak Hak ve Alacakları Dahil' seçeneği eklendi"(은행 89/1·제3자 89 압류통지 요청에 선택지가 추가됨)라고 나온다. 즉 **은행 압류통지 같은 반복 요청은 포털의 정형 요청(talep) 화면으로 처리된다.** | 확인된 사실(원문 열람) | S3 |
| 2-5 | 공식 서비스 소개에 따르면 변호사는 포털에서 소 제기, 집행 개시, "Dava dosyalarına her türlü belge gönderebilmekte"(사건 기록에 모든 종류의 문서 제출) 등을 할 수 있다. | 확인된 사실(원문 열람) | S7 |
| 2-6 | 변호사 사이트들은 급여 압류(maaş haczi), 차량 압류(araç haczi), 일반 압류(genel haciz) 요청 청원서 예시를 Word·PDF로 배포한다. 정형 요청 화면 밖의 **자유 서식 청원서도 실제로 쓰인다는 정황**이다. | 확인된 사실(원문 열람, 예시 존재) | S21 |
| 2-7 | TBB 정보학위원회 보고서에는 "İİK 89/1 birinci haciz ihbarnamelerinin tüm borçlular yönünden gönderilmesine olanak tanıyan bir sistemin bulunmayışı"(채무자 전원에 대해 89/1 통지를 한 번에 보낼 시스템이 없음)라는 불만이 실려 있다. 다른 TBB 문서는 포털의 새 요청 화면에 선택지가 적어 일부 요청을 보낼 수 없다는 점을 지적한다. | 보도·단일 출처 [검색 요약, d.barobirlik.org.tr 차단] | S36 |
| 2-8 | 이즈미르 변호사회 설문(2022 보도)에서 "toplu sorgu imkanının olmaması"(일괄 조회 불가)가 52.8%, 문서 일괄 열람·다운로드 불가가 76%로 나왔다. 같은 보도에 따르면 같은 집행 기록에 요청을 보낸 뒤 다음 요청까지 5분을 기다려야 한다. | 보도·단일 출처 [검색 요약, 2022년 자료] | S37 |
| 2-9 | UYAP 서버에는 약 195억 건의 디지털 문서가 있다(법무부 공지). | 확인된 사실(원문 열람) | S8 |
| 2-10 | 집행 사건 중 UDF 자유 서식 청원서가 필요한 비율과, 정형 요청·XML로 끝나는 비율의 **수치는 찾지 못했다.** | 확인 불가 | — |

**정리:** 양은 매우 크다. 하지만 가장 반복적인 집행 업무 상당 부분(개시, 은행 89/1 통지 등)은 이미 정형 화면이나 XML 경로가 있다. 우리 도구가 맡을 몫은 "정형 화면에 없는 요청"과 "다건 사건에 비슷한 서면을 반복 제출하는 경우"다. 이 몫의 크기는 [확인 불가]다.

### 2.3 질문 3: 기존 제품(일괄 청원서 생성과 서식 기능)

| 제품·도구 | 유형·가격 | 엑셀→UDF 일괄 청원서 생성 | 근거 수준 | 출처 |
|---|---|---|---|---|
| **UYAP Avukat Portal 자체** | 무료(정부) | 문서 작성 단계에 "ŞABLON" 탭이 있다. 공유 리소스에 "Toplu İş Aktarımı", ".xlsx 업로드" 문구가 있지만 어느 포털 기능인지 특정할 수 없다. 엑셀 기반 청원서 일괄 생성은 **근거 없음**. | 문구 존재는 확인된 사실, 기능은 확인 불가 | S9 |
| **UYAP UDF Web Editör / Editör v5.4.20~21** | 무료(정부). Windows, macOS(Intel·ARM, Java 불필요), Pardus, Android, iOS | "Otomatik Metin"(자동 텍스트)은 있다. 일괄 생성은 근거 없음. | 확인된 사실(원문) | S2, S5 |
| **imer.av.tr "İMER UYAP"** | 무료, 가입 없음, "브라우저 내 처리"라고 주장 | UDF↔PDF/Word/Markdown 변환, UDF 병합, **UDF 비교(텍스트·구조·서식·페이지 설정·전자서명 메타데이터 diff, 보고서 다운로드)**, 웹 UDF 편집기(베타, 다운로드 전에 "paket biçimi, XML yapısı, UTF-8 kodlaması ve metin havuzu tutarlılığı" 구조 검증), 로컬 전자서명 브리지(비공개 베타), 집행 취하 청원서 생성기(**1건씩**, 양식 입력 후 PDF 또는 UDF로 다운로드). **엑셀 기반 일괄 생성은 없음.** | 확인된 사실(원문 열람), 기능 품질은 업체 주장 | S11~S15 |
| **kadimhukuk.com.tr 문서 도구** | 무료 | UDF/PDF/Word/이미지 변환은 최대 20개 파일 일괄 처리. "Excel → UDF"는 **표를 UDF 표로 바꾸는 기능**이고 서식 채우기가 아니다. OCR, 고급 편집기(서버 처리). | 확인된 사실(원문 열람) | S19 |
| **GitHub 공개 저장소 `udf-dilekce`** | 오픈소스(무료로 추정) | 검색 결과 설명은 "Word (.docx) ve UYAP (.udf) şablonlarından Excel listesiyle toplu dilekçe üretir. Tamamen tarayıcıda çalışır, dosyalar sunucuya gitmez."(엑셀 목록과 Word·UDF 서식으로 일괄 청원서를 만들고, 브라우저에서만 동작하며 파일이 서버로 가지 않는다)이다. 행마다 문서 1개를 만들어 ZIP으로 내려받는다고 한다. **우리 핵심 기능과 거의 같다.** 필드 밖 무변경 검증이 있는지는 확인 불가. | 보도·단일 출처 [검색 요약, github.com 차단으로 README 미확인] | S40 |
| 법률 AI 도구(HukukFix, Lexchat AI, Mevzuat AI, DeJure AI 등) | 유료(아래 2.4) | 청원서 초안을 UDF·Word·PDF로 출력한다. HukukFix는 온라인 UDF 편집기, DeJure는 "UYAP entegrasyonlu editör"를 내세운다. 엑셀 기반 대량 생성은 근거 없음. | 보도·단일 출처(kadimhukuk.com.tr 비교 글, 원문 열람. 업체 자료 재인용) | S20 |
| Vigilium, Yarlıg AI, Avukat Asist, LawAst | 가격 미상 | 검색 요약상 Vigilium은 ".udf 서식 초안", Yarlıg AI는 Word·UDF·PDF 초안, Avukat Asist는 엑셀 연락처 업로드, LawAst는 엑셀 기반 우편 송달 바코드 일괄 조회를 제공한다. 일괄 청원서 생성은 근거 없음. | 보도·단일 출처 [검색 요약, 사이트 차단] | S41 |
| AHTABOT(etcBASE) | 가격 미상 | 업체 홍보 글에 따르면 RPA로 "Haciz taleplerinin üretilmesi, UYAP üzerinden gönderilmesi"(압류 요청 생성·UYAP 제출)를 하고, XML로 집행을 일괄 개시한다. UDF 출력 여부는 근거 없음. | 보도·단일 출처 [검색 요약, 업체 홍보 기사] | S39 |
| TBB "-Tek" 제품군(İcraTek, BüroTek, DavaTek, MakbuzTek, KararTek, TAKPAS) | TBB 서비스. 가격은 확인 불가 | TBB 공식 목록은 İcraTek을 "Online İcra Takip Programı", DavaTek을 포털 기록 추적·조회·문서 관리를 한곳에 모은 데스크톱 앱으로 설명한다. 검색 요약상 DavaTek은 **엑셀 서식으로 일괄 조회**와 결과 엑셀 내보내기가 되지만 문서 제출이나 UDF 생성은 언급되지 않는다. 2020년 TBB 서한에 따르면 İcraTek은 약 5만 명이 쓴다. | 목록은 확인된 사실(원문 열람). 기능은 보도·단일 출처 [검색 요약] | S10, S36, S38 |
| Zirve Bilgisayar İcraPro / DavaProWeb | 가격 미상, 1개월 무료 데모 | "UYAP'a uyumlu veri"를 내세우고, DavaProWeb은 편집 가능한 청원서 서식 모듈을 내세운다. UDF 일괄 생성은 근거 없음. | 보도·단일 출처 [검색 요약] | S42 |
| Sinerji, Avukatpro, Hukukbank | — | 기능이나 가격에 관한 결과를 찾지 못했다(Sinerji는 Stanford CodeX 목록에 법률 SW 업체로만 나옴). Lexpera 청원서 예시에서 UDF 다운로드 근거는 없다. | 확인 불가 | (이전 S15) |
| UDF Pro(iOS) | 무료 다운로드, 연간 구독 등 프리미엄 | 변환 앱. 서식 일괄 생성은 없음. 가격(이전 보고서의 연 $19.99)은 이번에 다시 확인하지 못했다. | 보도·단일 출처 [검색 요약] | S43 |

**정리:**
- "엑셀 → UDF 일괄 청원서"는 더는 빈 시장이 아니다. 무료 오픈소스 구현이 있다는 검색 근거가 있다.
- "필드 밖 무변경 검증"은 imer의 무료 UDF 비교 도구가 2개 파일 단위로 이미 제공한다. 우리 차별점은 **"N건 일괄 생성 + 건별 자동 검증 보고서 + 집행 사건번호 매핑"**으로 좁아진다. 이 조합을 하는 제품은 찾지 못했다 [확인 불가: 없다는 뜻이 아니라 찾지 못했다는 뜻].

### 2.4 질문 4: 지불 의사

| # | 주장 | 태그 | 출처 |
|---|---|---|---|
| 4-1 | 법률 AI 도구의 2026년 공개 가격(월, 대부분 KDV 포함 표기)은 다음과 같다. HukukFix 무료, 799 TL, 2,990 TL, 5,900 TL. Lexchat AI 2,600 TL, 4,700 TL, 9,800 TL. Hubox 2,000~4,000 TL. DeJure AI 1,500 TL, 6,800 TL(연 60,000~80,000 TL). Emsal AI 1,250~5,000 TL(+KDV). Mevzuat AI 1,499 TL, 4,399 TL. Sonkarar Pro 연 38,000 TL. LEXPERA 회원권 연 34,200~48,000 TL. **튀르키예 변호사들이 법률 SW에 월 수천 TL을 내는 시장은 있다.** | 보도·단일 출처(kadimhukuk.com.tr 글 원문 열람. 해당 사무소의 순위 매김 글이라 편향 가능) | S20 |
| 4-2 | 같은 계열 글(DavaTek 소개)은 "piyasada onlarca dava takip yazılımı var ve küçük bürolar için aylık abonelik maliyeti gerçek bir yük"(사건관리 SW가 수십 개 있고 소규모 사무소에는 월 구독료가 실제 부담)이라고 쓴다. **가격 민감도가 높다.** | 보도·단일 출처 [검색 요약] | S38 |
| 4-3 | UDF 전용 유료 앱(UDF Pro)은 존재하지만 가격·다운로드 수는 이번에 재확인하지 못했다. | 확인 불가 | S43 |
| 4-4 | Bionluk, Armut에서 UDF 또는 청원서 자동화 프리랜서 의뢰는 **찾지 못했다**(사이트 차단, 검색 결과 없음). | 확인 불가 | — |
| 4-5 | 등록 변호사는 2025년 말 기준 206,678명이다(TBB 수치를 인용한 2차 출처). 2026년 공식 수치는 찾지 못했고, "21만 명 초과"는 칼럼의 비공식 표현이다. 이스탄불 변호사회 소속은 67,463명이다. | 보도·단일 출처(imer.av.tr 원문 열람, 언론 검색 요약) | S17, S35 |
| 4-6 | 집행 전문 사무소 수, 은행·통신사·자산관리회사의 채권추심 위임 사무소 수에 대한 통계는 찾지 못했다. | 확인 불가 | — |
| 4-7 | 엑셀 기반 일괄 UDF 생성 같은 단일 기능에 돈을 낸다는 직접 근거는 없다. 무료 대체재(오픈소스, imer, 정부 웹 편집기)가 있어 단독 상품의 지불 의사는 낮을 것이다. | 추정 | — |

### 2.5 질문 5: 위험

| # | 위험 | 태그 | 출처 |
|---|---|---|---|
| 5-1 | **KVKK 국외 이전:** 2024-06-01 시행된 KVKK 9조 개정으로 국외 이전의 근거로 명시적 동의를 쓸 수 없게 됐고, 적정성 결정, 표준계약, BCR 같은 보호조치가 필요하다(관련 규칙은 2024-07-10 Resmî Gazete 32598). 의뢰인과 채무자 정보(이름, TC 신분번호, 주소, 급여처)를 해외 서버로 보내는 SaaS는 표준계약 체결과 신고 부담이 생긴다. | 보도·단일 출처 [검색 요약] | S46 |
| 5-2 | 경쟁 도구들은 모두 "파일이 서버로 가지 않는다(브라우저나 기기 내 처리)"를 핵심 문구로 내세운다. 이 처리 방식이 사실상 업계 기본 조건이다. | 확인된 사실(imer·kadim 원문 열람) | S11, S19 |
| 5-3 | **전자서명은 변호사의 몫으로 남는다.** 법무부 서명 도구(AdaletEimza)는 uyap.gov.tr, adalet.gov.tr 같은 공식 주소에서 온 요청에만 응답하고, 제3자 웹 도구가 서명하려면 별도의 로컬 브리지가 필요하다(imer는 비공개 베타). 변환이나 편집을 하면 서명의 유효성이 옮겨지지 않는다. 우리 제품은 **서명 전 초안 생성까지만** 맡아야 한다. | 보도·단일 출처(imer, kadim 원문 열람. 업체 설명) | S14, S19 |
| 5-4 | **UYAP 자동 접속 위험:** 검색 요약에 따르면 로봇 SW나 "Avukatlık Programları"로 사람보다 빠르게 처리하면 포털이 보안 잠금이나 일시 접근 제한을 건다. 출처 URL을 특정할 수 없어 [확인 불가]다. 우리가 포털에 직접 접속하거나 자동 제출하지 않고 파일만 생성하면 이 위험은 피할 수 있다. | 확인 불가 / 추정 | — |
| 5-5 | **제3자 UDF 생성의 합법성:** 제3자가 UDF를 만드는 것을 금지하는 규정이나 약관은 찾지 못했다. 반대로 무료 제3자 UDF 생성 도구가 공개적으로 여럿 운영되고 있고, 해당 사이트들은 "UYAP'ın resmî hizmeti veya onaylı uygulaması olduğu iddiasını taşımaz"(공식 서비스나 승인 앱이 아님)라는 고지를 단다. UYAP Editör 사용권 조건 원문은 찾지 못했다. | 확인 불가(금지 근거 없음) | S19 |
| 5-6 | **변호사 독점(Avukatlık Kanunu 35조):** 35조 3항은 "Dava açmaya yeteneği olan herkes kendi davasına ait evrakı düzenleyebilir"(소송능력자는 자기 사건의 서류를 직접 작성할 수 있다)라고 정한다. 이 문구는 원문 인용으로 열람했다. 고객이 변호사이거나, 회사가 자기 사건을 하는 경우는 문제가 적다. 반면 비변호사 추심업체가 타인 사건 서면을 대량으로 만드는 용도로 팔면 "yetkisiz avukatlık"(무자격 변호사 업무) 논란 소지가 있다. AI 청원서와 무자격 변호사 업무 논쟁 기사도 있다. | 3항 문구는 보도·단일 출처(kadim 원문 열람, 2차 인용). 위험 판단은 추정 | S22, S49 |
| 5-7 | **규제 동향 위험:** 법무부가 웹 편집기에 기능(자동 텍스트 등)을 빠르게 추가하고 있다. 포털 서식이나 정형 요청이 넓어지면 우리 시장이 줄어든다. | 추정(S2·S3·S4 추세) | S2–S4 |

---

## 3. 재채점표

| 항목 | 배점 | 이전 | **이번** | 근거 |
|---|---|---|---|---|
| 사용 필요성 | 20 | 17 | **16** | (+) 포털 공식 문구 "Sadece UDF dosyalarını imzalayabilirsiniz"로 서명 본문의 UDF 강제를 확인했다[S9]. (−) UDF를 명시한 법령은 없다[확인 불가]. 반복 집행 업무 일부는 정형 요청(89/1 등)과 e-Takip XML로 UDF 없이 처리된다[S3, S6]. 포털 자체에 "ŞABLON" 탭이 있다[S9]. |
| 반복 빈도 | 15 | 13 | **13** | 진행 중인 집행 26.68M건, 2026년 신규 9.80M건[S16, 2차], 2025년 처리 대상 33.0M건[S34, 검색 요약], 변호사 206,678명[S17]. 집행 후속 청원서 예시가 널리 배포된다[S21]. 다만 UDF 자유 서식이 필요한 비율은 [확인 불가]라 만점은 주지 않았다. |
| 불편 수준 | 15 | 11 | **9** | (−) 공식 UDF Web Editor(웹·모바일, 웹 서명, 자동 텍스트, 오프라인)를 2026-11 발표[S2]. macOS 네이티브 편집기는 Java가 필요 없다[S5]. 포털에서 UDF를 PDF로 내려받을 수 있다[S4]. 무료 변환기가 넘친다[S11, S19]. (+) 일괄 처리 부재 불만은 남아 있다(일괄 89/1 불가, 일괄 조회 불가 52.8%, 요청 간 5분 대기)[S36, S37, 검색 요약, 일부 2022년 자료]. |
| 경쟁 부족·차별화 | 20 | 11 | **6** | (−) 엑셀과 UDF 서식으로 브라우저에서 일괄 생성하는 오픈소스가 있다[S40, 검색 요약]. 무료 UDF 비교(diff)와 구조 검증 편집기[S12, S13], UDF를 출력하는 유료 AI 도구 4종 이상[S20], 압류 요청을 생성하는 RPA(AHTABOT)[S39]. (+) "일괄 생성 + 건별 필드 밖 무변경 자동 검증 + 사건번호 매핑" 조합 제품은 찾지 못했다. 그러나 오픈소스에 diff를 붙이면 쉽게 따라 할 수 있다[추정]. |
| 지불 의사 | 15 | 8 | **7** | (+) 법률 SW·AI의 월 799~9,800 TL 공개 가격으로 지불 문화는 확인됐다[S20, 단일 출처]. (−) 핵심 기능에 무료 대체재가 있다[S40, S11]. 소규모 사무소의 가격 민감도가 높다[S38]. 프리랜서 의뢰 근거 없음, UDF Pro 가격 재확인 불가, 집행 전문 사무소 수 근거 없음. |
| 기술 구현 가능성·라이선스 | 10 | 7 | **7** | 지시대로 유지했다. 사용권 제한 근거는 찾지 못했다(근거 없음). 제3자 UDF 생성 도구가 공개 운영되는 정황만 있다[S11, S19, S40]. |
| 기존 엔진 재사용 | 5 | 4 | **4** | 지시대로 유지했다(기술 PoC는 별도). |
| **합계** | **100** | **71** | **62** | **판정: 보류(50~64)** |

- 점수가 떨어진 주된 이유는 이전 조사에서 볼 수 없던 **직접 경쟁(무료 오픈소스 일괄 생성기, 무료 diff 도구)**과 **정부의 UDF 편의 개선(웹 편집기와 웹 서명)**이다.
- 같은 증거로도 평가자에 따라 ±5점 정도 차이가 날 수 있다. 다만 상한(67점)으로 잡아도 PoC 기준(65점)을 겨우 넘는 수준이다.

---

## 4. 권고와 가장 작은 MVP

### 4.1 권고
1. **제품 개발과 제품화 PoC는 보류한다.** 별도로 진행 중인 기술 PoC(UDF 생성·검증)는 엔진 학습 목적으로 마무리해도 좋다. 다만 그 결과를 이 시장의 사업화 근거로 쓰지 않는다.
2. **재검토 조건(둘 이상 충족 시 65점 이상 재평가):**
   - (a) 오픈소스 `udf-dilekce`의 실제 기능을 확인했더니 일괄 생성 품질이나 검증이 약하다(예: UDF 서식에서 표·서식 손상, 검증 없음).
   - (b) 집행 전문 사무소나 기업 법무팀이 "정형 요청 화면에 없는 반복 서면"을 월 수백 건 이상 쓴다는 근거를 확보한다.
   - (c) 해당 고객층이 건별 검증 보고서(감사 추적)에 돈을 내겠다는 신호(유료 데모 신청 등)가 있다.
3. 보류 기간에는 무료 공개 자료(포털 공지 RSS, 법무부 웹 편집기 기능 추가, imer·kadim 도구 변화)만 분기별로 관찰한다.

### 4.2 가장 작은 MVP(재검토 조건이 충족될 때를 위한 가설)

| 구분 | 가설 | 태그 |
|---|---|---|
| 고객 | 월 수백 건 이상 집행 기록을 다루는 집행 전문 법률사무소, 은행·통신·자산관리회사 위임 사무소, 대기업 사내 법무팀(자기 사건이라 35조 위험이 낮음). 개인 변호사는 무료 대체재가 있어 제외한다. | 추정 |
| 기능(최소) | ① 공식 편집기로 만든 UDF 서식 1개와 엑셀 N행을 넣으면 서명 전 UDF 초안 N건을 만든다(로컬·브라우저 처리, 업로드 없음). ② 건별로 "지정 필드 외 변경 없음" 검증 보고서를 만든다(텍스트, 구조, 서식, 페이지 설정). ③ 파일명과 사건 정보(집행 사무소, esas no)를 매핑한 목록을 출력한다. ④ 필드 누락이나 형식 오류 행을 사전 검출한다(TC 번호 자릿수, 날짜 형식). | 추정 |
| 하지 않을 것 | 전자서명, UYAP 자동 로그인·제출, 서버 업로드, AI 문안 생성 | 추정(5-3, 5-4 위험 회피) |
| 가격 가설 | 무료 체험(월 20건) 후 사무소당 월 1,000~2,000 TL 수준. 비교 기준은 법률 AI 입문 요금 799~1,500 TL[S20]이다. 무료 오픈소스가 있으므로 "검증 보고서와 지원"을 가격 근거로 삼는다. **지불 의사를 직접 확인한 근거는 없다.** | 추정 |
| 성공 지표 가설 | 유료 전환한 사무소당 월 생성 300건 이상, 검증 실패율이 낮다는 것을 보고서로 보여 줄 수 있을 것 | 추정 |

---

## 5. 추가 확인 필요사항

1. **mevzuat.gov.tr 원문**(HMK 445조, HMK 시행규칙의 UYAP 조항, İİK의 전자 처리 조항, UYAP 정보시스템 규칙)을 확인해야 한다. 현재 허용 호스트인데도 연결 시간 초과가 난다. 시간대를 바꾸거나 다른 경로가 필요하다.
2. **GitHub `udf-dilekce` README와 데모**를 확인해야 한다(github.com 허용 필요). 일괄 생성 범위, 서식 보존, 검증 기능 여부, 라이선스, 최근 활동을 본다. 이것이 경쟁 점수를 결정한다.
3. **Avukat Portal의 "ŞABLON" 탭과 정형 요청(talep) 목록 범위**를 확인해야 한다. 변호사 계정이 필요하므로 우리는 직접 못 한다. 협력 변호사의 시연이나 공개 교육 영상(uyap.gov.tr/Video/avukat-portal)으로 대체할 수 있다.
4. **d.barobirlik.org.tr 원문**을 확인해야 한다. TBB UYAP 제안 보고서(일괄 89/1 불만), 2020년 İcraTek 서한, 2024 UYAP 발표 자료가 대상이다.
5. **법무부 Adalet İstatistikleri 2025 표 61**(adlisicil.adalet.gov.tr)로 집행 건수 1차 수치를 대조해야 한다.
6. **유료 앱과 프리랜서 수요**를 확인해야 한다. 대상은 UDF Pro의 가격·리뷰 수(apps.apple.com 차단), Bionluk·Armut의 UDF 관련 의뢰다.
7. **UYAP Editör·Web Editör 사용 조건**에서 제3자 호환 파일 생성을 제한하는 조항이 있는지 확인해야 한다. 현재 [확인 불가]다.
8. **KVKK:** 로컬 처리 설계일 때 공급자가 데이터 처리자에 해당하지 않음을 명시하는 약관 문구, 그리고 텔레메트리에 개인정보가 섞이지 않는 설계를 검토해야 한다.
9. **35조 위험:** 비변호사 추심업체가 직접 쓰는 경우의 무자격 변호사 업무 해당 여부를 현지 변호사 자문으로 확인해야 한다.

---

## 6. 출처 (접근일: 모두 2026-12-09)

**직접 열람(원문 확인)**
- [S2] 법무부 BİGM, "Yeni UDF Web Editör İle Tanışın!"(2026-11-09): https://www.uyap.gov.tr/yeni-udf-web-editor-ile-tanisin
- [S3] 법무부 BİGM, "UYAP Avukat Portal'da Yeni Güncellemeler Hayata Geçirildi"(2026-12-09): https://www.uyap.gov.tr/uyap-avukat-portal-da-yeni-guncellemeler-hayata-gecirildi
- [S4] 법무부 BİGM, "UYAP Avukat Portal Yeni Özelliklerle Gelişmeye Devam Ediyor!"(2026-11-07): https://www.uyap.gov.tr/uyap-avukat-portal-yeni-ozelliklerle-gelismeye-devam-ediyor
- [S5] UYAP Editör 다운로드 페이지(v5.4.20/5.4.21): https://www.uyap.gov.tr/UYAP-Editor
- [S6] E-Takip Tanıtımı ve Programları: https://www.uyap.gov.tr/e-takip-tanitimi-ve-programlari
- [S7] UYAP Hizmetler(Avukat Portal 기능 목록): https://www.uyap.gov.tr/Hizmetler
- [S8] "Kâğıtsız Ofis ile Yeşil Bir Gelecek"(2026-11-03, 약 195억 건 문서): https://www.uyap.gov.tr/k-gitsiz-ofis-ile-yesil-bir-gelecek
- [S9] UYAP Avukat Portal 공개 로그인 페이지와 그 공개 JS 리소스의 UI 문구: https://avukat.uyap.gov.tr/ , https://avukat.uyap.gov.tr/static/js/main.368f8bb5.js
- [S10] TBB Hizmetlerimiz(İcraTek, BüroTek, DavaTek 등): https://www.barobirlik.org.tr/hizmetlerimiz
- [S11] İMER UDF Araçları: https://imer.av.tr/udf-araclari
- [S12] İMER UYAP Doküman Editörü(베타, 구조 검증): https://imer.av.tr/udf-araclari/uyap-editor
- [S13] İMER UDF Karşılaştırma: https://imer.av.tr/udf-araclari/udf-karsilastir
- [S14] İMER İmza Köprüsü(비공개 베타): https://imer.av.tr/udf-araclari/imza-koprusu
- [S15] İMER Takipten Vazgeçme Dilekçesi Oluşturucu: https://imer.av.tr/avukat-araclari/takipten-vazgecme-dilekcesi
- [S16] İMER 집행·파산 통계(UYAP 보고서 인용): https://imer.av.tr/istatistikler/icra-iflas-istatistikleri
- [S17] İMER 법률 통계(변호사 206,678명, TBB 인용): https://imer.av.tr/istatistikler
- [S18] İMER 청원서 작성 가이드(UDF·UYAP 제출 설명): https://imer.av.tr/rehber/dilekce-nasil-yazilir
- [S19] Kadim Hukuk UDF 변환 도구: https://kadimhukuk.com.tr/udf-donusturucu/
- [S20] Kadim Hukuk, "Avukatlar İçin 2026 Yılının En İyi 9 Yapay Zeka Aracı"(가격표): https://kadimhukuk.com.tr/makale/avukatlar-icin-2026-yilinin-en-iyi-8-yapay-zeka-araci/
- [S21] Kadim Hukuk 집행 청원서 예시: https://kadimhukuk.com.tr/makale/maas-haciz-talebi-ornegi-dilekce-muzekkeresi/ , https://kadimhukuk.com.tr/makale/arac-haciz-talebi-ornegi/ , https://kadimhukuk.com.tr/makale/icra-mudurlugu-genel-haciz-talebi-dilekce/
- [S22] Kadim Hukuk, Avukatlık Kanunu 35조 3항 인용 글: https://kadimhukuk.com.tr/?p=1119

**검색 요약만 이용(원문 미열람 또는 차단)**
- [S30] 법무부 감정인 신청 지침: https://rayp.adalet.gov.tr/resimler/494/dosya/ek-325-01-20227-56-pm.pdf ; 위원 신청 지침: https://rayp.adalet.gov.tr/resimler/497/dosya/komiserlik-basvuru-kilavuzu-202313-10-202310-59-am.pdf
- [S31] HMK 445조 인용: https://barandogan.av.tr/blog/mevzuat/hmk-madde-445-elektronik-islemler , https://av-saimincekas.com/kanun/hukuk-muhakemeleri-kanunu/madde-445-hmk/
- [S32] HMK 시행규칙(RG 28253): https://www.hukukihaber.net/hmk-yonetmeligi-yayimlandi , https://www.turmob.org.tr/arsiv/mbs/resmigazete/28253-28253-1.docx
- [S33] HİGM 첨부 형식 지침: https://higm.adalet.gov.tr/Resimler/SayfaDokuman/20251218165419078K%C4%B1lavuz.pdf ; 헌법재판소 온라인 청구 지침: https://www.anayasa.gov.tr/media/9910/online-basvuru-klavuz.pdf
- [S34] Adalet İstatistikleri 2025: https://adlisicil.adalet.gov.tr/Resimler/SayfaDokuman/202604060901356772025Adalet%C4%B0statistikleriKitab%C4%B1.pdf ; Evrensel: https://www.evrensel.net/haber/5979397/icra-dosyalari-35-milyonu-asti-9-yilda-yuzde-309-artis-borc-yuku-buyuyor ; Ekonomi Gazetesi: https://www.ekonomigazetesi.com/ekonomi/turkiyedeki-her-uc-kisiden-biri-icralik-69899
- [S35] 변호사 수 보도: https://www.hukukihaber.net/turkiyede-206-bin-678-avukat-var-istanbul-barosuna-kayitli-avukat-sayisi-ise-67-bin-463 , https://www.haber7.com/guncel/haber/3617579-turkiyede-avukat-ordusu-buyuyor-son-5-yilda-yuzde-44-artis-kaydedildi
- [S36] TBB 정보학위원회 UYAP 제안 보고서: https://d.barobirlik.org.tr/komisyon/bilisim/raporlar/UYAP_Oneri.pdf ; TBB–법무부 서신(2020, İcraTek): https://d.barobirlik.org.tr/2020/20200413_adaletbakanligiyazi.pdf ; TBB 2020 문서: https://d.barobirlik.org.tr/2020/20200922_ahmek.pdf
- [S37] memurlar.net, "UYAP'ta yaşanan sorunlar Bakanlığa bildirildi"(이즈미르 변호사회 설문, 2022): https://www.memurlar.net/haber/1015281
- [S38] DavaTek 관련: https://www.hukukihaber.net/avukatlar-davatekte-neler-yapabilir , https://avukatmertcelik.com/makaleler/yargi-usul/davatek-tbb-avukat-uygulamasi.html
- [S39] AHTABOT 홍보 기사: https://www.hukukihaber.net/icra-takibinde-ahtabot-ile-dijital-donusum-hukuk-burolarinin-guvenilir-gucu
- [S40] GitHub 오픈소스 `udf-dilekce`(github.com 403으로 미열람): https://github.com/bilalabic/udf-dilekce
- [S41] Vigilium: https://vigilium.app/ ; Yarlıg AI: https://yarligai.com/ ; Avukat Asist: https://www.avukatasist.com/ ; LawAst: https://lawast.com/
- [S42] Zirve İcraPro: https://zirve-bilgisayar.com/icrapro-urun1 ; firmasec 목록: https://www.firmasec.com/firma/czrmbf-zirve-bilgisayar-icrapro-ve-davaproweb
- [S43] App Store, UDF Pro: https://apps.apple.com/us/app/-/id6757195518
- [S44] Flathub UYAP Editor(커뮤니티 패키지 고지): https://flathub.org/da/apps/tr.gov.uyap.Editor
- [S46] KVKK 국외 이전: https://www.kvkk.gov.tr/Icerik/2053/Yurtdisina-Aktarim , https://www.hukukihaber.net/kvkk-yurt-disina-aktarim-kapsaminda-yapilan-kanun-degisikligi
- [S49] AI와 무자격 변호사 업무 논쟁: https://www.hukukihaber.net/yapay-zeka-yetkisiz-avukatlik-sorunu-ve-barolarin-konumu
