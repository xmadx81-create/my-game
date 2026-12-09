# 작업 가지 B+G 조사 보고서 — 사무업무 자동화 / 기존 프로그램 불만

- 작성일: 2026-12-09
- 산출물: `BG_후보.jsonl` (후보 13개, id B-01~B-06, G-01~G-07)
- 준수 사항: `_공통지침.md`의 원칙·점수 기준·형식을 따름. 패키지 설치·커밋·외부 게시는 하지 않았음.

## ① 결론

**75점 이상(검증 단계) 후보는 없다.** 사무 자동화 분야는 수요가 분명하지만, 거의 모든 주제에 유료 추가기능·무료 애드온·크몽 외주가 이미 있다. 그래서 희소성 점수가 전반적으로 낮게 나왔다. 상위 5개는 다음과 같다(동점은 근거의 질로 정렬).

| 순위 | id | 이름 | 점수 | 근거 수준 | 선정 이유 |
|---|---|---|---|---|---|
| 1 | B-01 | 개인별 첨부파일 일괄 개별 메일 발송(급여명세서·정산서) | 69 | A | MS Q&A·Tech Community에 반복 질문이 있고, 한국은 임금명세서 때문에 매월 반복된다. 유료 상품($29 등)과 크몽 상품이 팔리고 있다. K-Form Auto·견적서 키트를 그대로 재사용할 수 있다. |
| 2 | B-03 | 엑셀 기준열 분할·다중 파일 취합 | 67 | A | 같은 질문이 여러 해, 여러 스레드에 반복된다. 크몽 취합 외주가 190,000원에 팔린다. 로컬 처리라 운영비가 0원이다. 다만 무료 VBA·Power Query가 있어 고가 판매는 어렵다. |
| 3 | G-05 | 구글시트 조건부 알림(개인 계정·외부 수신자용) | 62 | B | 구글 공식 문서에 상위 Workspace 한정, 외부 수신자 불가가 명시돼 있다(기능 분리형 D). 2일이면 만들 수 있다. 지불 근거는 약하다. |
| 4 | B-02 | 메일머지 결과를 개인별 PDF로 분리·필드값 파일명 저장 | 61 | B | 같은 요청이 MS·Adobe 포럼 여러 곳에 있다. 해결하려면 Acrobat Pro가 필요하다(D). B-01과 묶으면 가치가 커진다. |
| 5 | B-04 | 쇼핑몰 주문서 → 택배 송장 양식 변환(한국) | 61 | B | 매일 반복되고, 크몽에서 실제로 팔리는 유형이다. 다만 크몽 경쟁 상품이 9건 이상이고, 근거가 판매자 설명 위주다. |

(B-06 '메일 CSV 첨부 → 시트 자동 반영'도 61점 동점이다. 근거가 벤더·템플릿뿐이라 6위로 두었다.)

**실행 제안(판단 근거 포함):** B-01·B-02·B-03을 하나의 "엑셀/시트 → 개인별 문서 생성·분할·개별 발송 키트"로 묶어 크몽에 내는 것이 기존 자산 재사용도가 가장 높다(K-Form Auto의 DOCX 일괄 생성·검수, 견적서 키트의 PDF 출력, Tidy Data Desk의 스키마 검수). 다만 경쟁 상품이 이미 있으므로, 단기 현금 목표 달성을 장담할 근거는 없다. 출시 전에 크몽 급여명세서 발송 상품(670069, 318984, 434983)의 가격·판매 수를 직접 확인해야 한다. 이번 조사에서는 크몽 접속이 막혀 확인하지 못했다.

## ② 조사 범위·검색어·채널

- **방법:** WebSearch만 실제로 쓸 수 있었다(약 37회). 이후 여러 에이전트가 함께 쓰는 검색 예산(턴당 200회)이 바닥나 중단됐다. WebFetch는 kmong.com, bizforms.co.kr, learn.microsoft.com, techcommunity.microsoft.com 모두 네트워크 허용 목록 밖이라 실패했다. **따라서 모든 근거는 검색 결과 요약(스니펫)으로 확인한 것이고, 원문 전체·작성일·조회수는 대부분 미확인이다.**
- **reddit.com:** 검색 도구가 도메인 자체를 차단해 r/excel, r/googlesheets, r/sysadmin, r/Office365, r/smallbusiness, r/Bookkeeping, r/AskHR를 전혀 조사하지 못했다.
- **확인한 채널:** Microsoft Q&A·Tech Community·지원 문서, Adobe Community, Google 지원 커뮤니티·공식 도움말·Workspace Updates 블로그, Google Workspace Marketplace 목록·리뷰, Chrome/Firefox 확장 목록, Capterra·G2·AlternativeTo(가격), Zapier 템플릿, 크몽 상품 목록(검색 요약), 한국 서식·회계 벤더 블로그.
- **주요 검색어(요약):** mail merge attachments individual recipient / count by color feature request / Save Emails to Google Drive complaint / split sheet into multiple workbooks / 급여명세서 개별 이메일 발송 / 크몽 엑셀 VBA 취합 거래처별 분리 / 스마트스토어 주문 택배 송장 변환 / new Outlook missing export / Sheets conditional notifications / Drive folder size / Calendar timesheet export / Teams chat export / Spreadsheet Compare enterprise / Workspace signature management / Forms upload without sign in / email parser pricing / bank statement converter pricing / 은행 거래내역 합치기 / 그룹웨어 재입력 / Outlook·Gmail recurring email / PDF redact without Acrobat / mail merge separate PDF file name / Sheets export tab PDF email / 법인카드 지출결의서 / 홈택스 세금계산서 엑셀 / CSV 한글 깨짐.

## ③ 후보 표

| id | 이름 | 유형 | 점수 | 근거 |
|---|---|---|---|---|
| B-01 | 개인별 첨부 일괄 개별 메일 발송(급여명세서) | D,C,E | 69 | A |
| B-03 | 엑셀 기준열 분할·다중 파일 취합 | D,F | 67 | A |
| G-05 | 구글시트 조건부 알림(개인 계정·외부 수신자) | D,F | 62 | B |
| B-02 | 메일머지 → 개인별 PDF·필드 파일명 | D,F | 61 | B |
| B-04 | 쇼핑몰 주문 → 택배 송장 변환(KR) | C,E | 61 | B |
| B-06 | 메일 CSV 첨부·알림 → 시트 자동 반영 | C,G | 61 | B |
| G-01 | 엑셀 두 파일 비교(기업용 한정 기능 대체) | D | 60 | B |
| G-04 | 구글 설문 로그인 없는 파일 업로드 | D,F | 56 | B |
| G-06 | 셀 색상 기준 집계 | D | 55 | B |
| B-05 | 은행·카드 거래내역 양식 통일 | E,C | 53 | B |
| G-07 | 드라이브 폴더 용량 보기 | B,D | 48 | B |
| G-03 | Teams 채팅 내보내기 | B,D | 46 | B |
| G-02 | 새 Outlook 메일 내보내기 공백 | B,D | 45 | B |

판정: 60~74 후보 유지 7개, 60 미만 보류 6개.

## ④ 상위 5개 상세

### B-01 개인별 첨부 일괄 개별 메일 발송 — 69점(A)
- **불편:** Word/Outlook 기본 메일머지는 수신자마다 다른 첨부를 넣지 못한다. 맥 사용자 스레드는 5페이지 이상 이어졌다(MS Q&A 4914559). 한국 서식업체 가이드는 여러 명의 명세서를 한 파일에서 나누다가 남의 급여가 섞여 나가는 위험을 경고한다.
- **경쟁:** Mail Merge Toolkit(1회 $29, Windows Outlook 전용), SecureMailMerge, GMass, 크몽 급여명세서 발송 상품 여러 개. **실제로는 있다.** 빈틈은 '한국 임금명세서 양식 + 맥·웹에서 설치 없이 쓰는 구글시트형 + 발송 전 매칭 검수'에 한정된다.
- **지불 근거:** $29 유료 추가기능, MAPILab 묶음 $199, 크몽 상품 다수(금액 미확인).
- **MVP(5일):** Apps Script로 명단 시트 → 템플릿 → 개인별 PDF → 개별 Gmail 발송, 드라이런 검수 시트. 암호 PDF는 Apps Script만으로는 어려워 1차에서 빼거나 Python판으로 분리한다.
- **위험:** 민감정보 오발송 책임, Gmail 발송 한도, Marketplace 등록 시 OAuth 심사.

### B-03 엑셀 기준열 분할·다중 파일 취합 — 67점(A)
- **불편:** "한 시트를 열 값별 파일로 나누기" 질문이 Tech Community 장기 스레드(1152816, 답글이 2025년경까지 이어짐), 별도 신규 스레드(4519924), Fabric 커뮤니티에 반복된다. 크몽 판매자들도 거래처별 분리·취합을 대표 작업으로 내건다.
- **경쟁:** Kutools·Ablebits(묶음 유료), Power Query(취합만 무료), 무료 VBA·PyPI 패키지, 크몽 외주(190,000원~). 무료 대체재가 있어 희소성은 5점이다.
- **MVP(4일):** 브라우저 로컬 처리 단일 HTML(업로드 없음) 또는 VBA 추가기능. 분할 결과를 B-01 발송과 연결하면 차별화된다.

### G-05 구글시트 조건부 알림 — 62점(B)
- **불편:** 공식 도움말에 따르면 조건부 알림은 일부 직장·학교 계정 전용이고, 그룹 주소와 Outlook·Yahoo 수신자는 지원하지 않는다. 무료 Gmail로 공유 시트를 운영하는 소규모 팀에는 '모든 변경 알림'만 남는다.
- **경쟁:** Magic Cell Notifications(무료판은 규칙 1개), 기타 애드온. Apps Script 자작도 가능해 지불 근거는 약하다(8점).
- **MVP(2일):** 규칙 시트 + 설치형 onEdit 트리거 사본 배포. 가장 빨리 낼 수 있지만 단가는 낮다.

### B-02 메일머지 → 개인별 PDF·필드 파일명 — 61점(B)
- **불편:** MS Tech Community(4400770, 4191373), MS Q&A(5056317, 4885762), Adobe Community(12911427, 8868320)에 같은 요청이 반복된다. 대학 IT 문서는 Acrobat Pro 분할을 우회법으로 안내한다.
- **경쟁:** Acrobat Pro(구독), VBA, 무료 추가기능(조사원 사전지식일 뿐 이번에 미검증). 단독 상품보다 B-01과 묶는 편이 낫다.

### B-04 쇼핑몰 주문 → 택배 송장 변환(KR) — 61점(B)
- **불편:** 마켓·택배사마다 양식이 다르고 송장번호를 다시 붙여넣는 작업이 매일 반복된다("매일 1시간 이상", 크몽 809196).
- **경쟁:** 크몽 동종 상품이 9건 이상이고 양식 추가 19,000원 과금 사례가 있다. 통합관리 SaaS도 있다(가격 미확인). 경쟁이 과열됐고, 양식 변경 대응 때문에 운영 부담(ops 3)이 크다.
- **한계:** 구매자 쪽 원문(네이버 카페·셀러 커뮤니티)을 확보하지 못했다.

## ⑤ 버린 아이디어와 이유

| 아이디어 | 버린 이유 |
|---|---|
| Outlook·Gmail 반복(정기) 메일 | 기본 기능은 없지만 Recur, Recurring Emails for Gmail(무료 5회), Boomerang, Power Automate, Zapier, MAPILab Email Scheduler 등 대체재가 충분하다. |
| 조직 메일 서명 일괄 관리 | Exclaimer 외에 CodeTwo·Dynasend·Rocketseed 등이 사용자당 월 $1 안팎이라 과잉 가격 빈틈이 없다. 무료 GAM 스크립트도 있다. |
| 구글 캘린더 → 타임시트 | Time Reports Pro($12/사용자/월), HourLane, Calendar Timesheet(무료 내보내기) 등 다수가 있고, 비싸다는 불만 근거를 찾지 못했다. |
| Notion 관계형 DB 내보내기 | 근거가 벤더 글뿐이고 Notion API·내보내기 방식이 자주 바뀐다. |
| 시트 탭별 PDF 예약 메일 | 구글 공식 샘플, labnol 무료 스크립트, 여러 애드온으로 이미 해결된다. |
| PDF 가리기(redact)를 Acrobat Pro 없이 | PDFgear(로컬 무료), Xodo(하루 1건 무료) 등 무료 대체재가 충분하다. |
| CSV 한글 깨짐 변환 | 엑셀 '텍스트/CSV 가져오기'와 BOM 저장으로 무료 해결되며 지불 근거가 없다. |
| 법인카드 → 지출결의서 | 오토빌·네이버웍스 비용 등 SaaS가 있고, 근거가 벤더 글뿐이다. |
| 홈택스 세금계산서 거래처별 정리 | 홈택스 합계표 기능과 볼타 등 서비스가 있다. 자동 조회는 인증서·약관 위험이 있다. |
| 그룹웨어 결재 후 재입력 | 클리앙 등 사용자 원문을 확보하지 못했고, 벤더 글뿐이다. |
| Gmail 메일 → 드라이브 저장(cloudHQ) | 가격 불만 패턴을 확인하지 못했다(Chrome 평점 4.3~4.5). |
| (확장 아이디어만) HWPX 연계 | 이미 다룬 HWPX 양식 채움·한글 금액·공문 날짜는 중복 후보로 올리지 않았다. 대신 B-01/B-02 템플릿에 HWPX를 지원하면 K-Form Auto와 연계할 수 있다는 확장 아이디어로만 기록한다. |

## ⑥ 한계(접근하지 못한 곳·미확인 사항)

1. **Reddit 전체 미조사:** 검색 도구가 reddit.com을 차단했다. 지시된 7개 서브레딧을 하나도 보지 못했다.
2. **원문 미열람:** kmong.com, bizforms.co.kr, learn.microsoft.com, techcommunity.microsoft.com은 WebFetch가 막혔다(네트워크 허용 목록 밖). 그래서 게시일·조회수·크몽 가격·판매 수 대부분이 '미확인'이다. 원문을 다시 확인하려면 이 호스트들을 세션 네트워크 설정에서 허용해야 한다.
3. **검색 예산 소진:** 다음 항목은 조사하지 못했다.
   - Chrome 웹스토어 1~3점 리뷰 정밀 조사
   - G2·Capterra 저평점 요약 기사
   - Stack Overflow·Web Applications SE·Super User 고조회 질문
   - Slack·Zoom·Notion 기능 요청 스레드
   - Microsoft Feedback Portal 투표 수
   - 클리앙·네이버 카페 원문
   - Autocrat·YAMM·Form Publisher·Document Studio 리뷰(문서 생성 애드온의 방치·과잉 가격 여부)

   추가 조사가 필요하면 후속 요청으로 이어서 검색해야 한다.
4. **사용자 원문 부족:** 다수 후보(B-04, B-05, B-06, G-04)는 근거가 판매자·벤더 설명 위주라 실제 사용자 불만 원문이 부족하다. 점수를 보수적으로 매긴 이유다.
5. **사전지식 기재:** Graham Mayor 메일머지 추가기능, 한국 임금명세서 교부 의무(근로기준법 개정, 2021년 시행)는 조사원 사전지식으로 적었고, 이번 조사에서 URL로 확인하지 않았다.
6. **가격 출처 불일치:** 경쟁 상품 가격은 집계 사이트마다 다르다. 출시 전 공식 가격표 재확인이 필요하다.
