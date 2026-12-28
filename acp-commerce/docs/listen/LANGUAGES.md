# Listen-Ready 음성·다국어 지원 현황 (2026-12-20)

## 1. 결론

| 구분 | 내용 |
|---|---|
| 지원 언어 | 25개 언어 (자동 판별, BCP 47 코드 지정 가능) |
| OECD 대응 | 회원국 38개국 전부에서 1개 이상 공용어 지원 |
| 음성 | 기기 음성 자동 순위(자연·신경망 음성 우선), 낭독 스타일 5종, 제목용 보조 음성, SSML 4종(일반·Google·Amazon Polly·Azure) |
| 자연스러움 | 원고마다 0~100점 점수 제공, 25개 언어 회귀 코퍼스로 매주 점검·개선 |
| 비용 | 규칙 기반(LLM·유료 TTS 미사용), 추가 비용 0원 |

## 2. 언어별 지원표

| 코드 | BCP 47 | 언어 | 대응 OECD 회원국 |
|---|---|---|---|
| ko | ko-KR | 한국어 | Korea |
| ja | ja-JP | 日本語 | Japan |
| en | en-US | English | Australia, Canada, Ireland, New Zealand, United Kingdom, United States |
| de | de-DE | Deutsch | Austria, Belgium, Germany, Luxembourg, Switzerland |
| fr | fr-FR | Français | Belgium, Canada, France, Luxembourg, Switzerland |
| es | es-ES | Español | Chile, Colombia, Costa Rica, Mexico, Spain |
| it | it-IT | Italiano | Italy, Switzerland |
| pt | pt-PT | Português | Portugal |
| nl | nl-NL | Nederlands | Belgium, Netherlands |
| sv | sv-SE | Svenska | Finland, Sweden |
| da | da-DK | Dansk | Denmark |
| nb | nb-NO | Norsk bokmål | Norway |
| fi | fi-FI | Suomi | Finland |
| is | is-IS | Íslenska | Iceland |
| pl | pl-PL | Polski | Poland |
| cs | cs-CZ | Čeština | Czechia |
| sk | sk-SK | Slovenčina | Slovak Republic |
| sl | sl-SI | Slovenščina | Slovenia |
| hu | hu-HU | Magyar | Hungary |
| et | et-EE | Eesti | Estonia |
| lv | lv-LV | Latviešu | Latvia |
| lt | lt-LT | Lietuvių | Lithuania |
| el | el-GR | Ελληνικά | Greece |
| tr | tr-TR | Türkçe | Türkiye |
| he | he-IL | עברית | Israel (오른쪽→왼쪽 표시 지원) |

미지원(다음 후보): 아일랜드어(ga), 룩셈부르크어(lb), 마오리어(mi), 로망슈어(rm), 아랍어(ar, 이스라엘 공용어 지위 관련 확인 필요).
해당 국가는 위 표의 다른 공용어로 이용 가능합니다.

## 3. 언어별 낭독 규칙 (예시)

| 입력 | 한국어 | 독일어 | 프랑스어 | 일본어 | 튀르키예어 |
|---|---|---|---|---|---|
| 2026-12-14 | 2026년 12월 14일 | 14. Dezember 2026 | 14 décembre 2026 | 2026年12月14日 | 14 Aralık 2026 |
| 15% | 15 퍼센트 | 15 Prozent | 15 pour cent | 15パーセント | yüzde 15 |
| 0.30→0.27 | 0.30에서 0.27로 | von 0,30 auf 0,27 | de 0,30 à 0,27 | 0.30から0.27へ | 0,30 – 0,27 |
| 1~7 | 1에서 7 | 1 bis 7 | 1 à 7 | 1から7 | 1–7 |
| 약어 | — | z. B. → zum Beispiel | p. ex. → par exemple | — | — |

- 소수점 쉼표 언어(21개)는 0.30을 0,30으로 바꿉니다. 이렇게 하면 TTS가 날짜나 천 단위로 잘못 읽지 않습니다.
- 1.500(천 단위)과 1.2.3(버전 번호)은 그대로 둡니다.
- 통화 기호($ € £ ¥ ₩)는 9개 주요 언어에서 단어로 읽습니다.

## 4. 음성(Voice) 기능

| 기능 | 무료 플레이어(HTML) | SSML(유료 TTS 사용자용) |
|---|---|---|
| 음성 선택 | 기기 음성 전체 목록. Natural·Neural·Premium·Enhanced·Online 음성을 ★로 우선 표시 | `voice`로 공급자 음성 이름 지정(Azure는 필수) |
| 낭독 스타일 | 5종: 기본, 차분하게, 브리핑(빠름), 밝게, 빠른 훑기(1.35배) | `prosodyRate`: slow·medium·fast·50~200% |
| 제목 음성 | 제목만 두 번째 음성으로 읽기(선택) | — |
| 자연스러운 쉼 | 제목 뒤 0.45초, 장 시작 0.75초 | 제목 뒤 450ms, 장 시작 700ms `<break>` |
| 속도 | 0.6~2.0배 슬라이더 | prosody |

## 5. 지속 업데이트 방식

| 단계 | 내용 | 주기 |
|---|---|---|
| 1 | `node scripts/listen-lint.mjs --show`로 25개 언어 점수·경고·원고 확인 | 매주(주간 점검 예약 작업) |
| 2 | 점수가 낮거나 경고가 있는 언어부터 `src/services/listen-lang.js`의 규칙·문구를 1개 이상 개선 | 매주 |
| 3 | `npm test`(코퍼스 95점 이상, 기호 잔존 0) 통과 후 push → 서버가 6시간 내 자동 반영 | 매주 |
| 4 | 실제 구매 문서에서 발견된 오독은 코퍼스(`test/fixtures/listen-corpus.mjs`)에 추가해 재발 방지 | 수시 |

2026-12-20 1차 개선 사항:
- 소수점 쉼표를 적용했습니다(21개 언어).
- 범위 낱말을 적용했습니다(pl·cs·sk·sl·el·is·et·lv).
- 날짜 뒤 이중 마침표를 제거했습니다(hu·lt).

2026-12-21 2차 개선 사항:
- 리투아니아어(lt) 범위·변화 읽기를 낱말로 바꿨습니다("1–7" → "1 iki 7", "0,30 – 0,27" → "nuo 0,30 iki 0,27"). 회귀 시험을 추가했습니다. 원어민 검수가 필요합니다.
- 핀란드어(fi) 범위 대시는 수사 격변화(예: 1:stä 7:ään)가 필요해 규칙 적용을 보류했습니다. 원어민 검수 후 반영합니다.
- 튀르키예식 %15 표기를 "yüzde 15"로 읽습니다.

2026-12-28 3차 개선 사항:
- 핀란드어(fi) 범위·변화를 숫자 격어미로 읽습니다("1–7" → "1:stä 7:ään", "0,30 – 0,27" → "0,30:stä 0,27:ään"). 어미는 말로 읽을 때의 마지막 수사(예: 2 kahdesta/kahteen, 12 -toista, 100 sata)에 맞추며, 100만 이상은 기존 표기를 유지합니다. 원어민 검수가 필요합니다.
- 쉼표 소수(0,27)가 화살표 변화에서 잘려 읽히던 문제와, 숫자 바로 뒤 쌍점에 공백이 들어가던 문제를 고쳤습니다(모든 언어 공통, 기존 출력 변화 없음).
- 25개 언어 평균 100점, 경고 0개 언어. 회귀 시험을 추가했습니다.

## 6. 확인 필요사항

| 구분 | 내용 |
|---|---|
| 원어민 검수 필요 | 낭독 문구는 규칙 기반 초안입니다. 특히 lv "15 procenti"(par 뒤 격), 발트·핀란드·헝가리어 격변화는 검수가 필요합니다. |
| 지역 변형 | es는 es-ES 기준(소수점 쉼표)입니다. 멕시코 등은 소수점 마침표를 쓰는 경우가 있어 es-MX 분리 여부를 검토해야 합니다. pt는 pt-PT 기준이며, 브라질(pt-BR)은 OECD 비회원국입니다. |
| 기기별 음성 보유 | 무료 플레이어는 사용자 기기에 설치된 음성만 사용합니다. 언어별 음성 유무와 품질은 OS·브라우저마다 다릅니다. |
| OECD 회원국 | 38개국 기준(2026-12 작성 시점)입니다. 가입·탈퇴 현황은 최신 기준 확인이 필요합니다. |
| 공급자 SSML | Google·Polly·Azure의 SSML 지원 범위와 음성 이름은 공급자 최신 문서 확인이 필요합니다. |
