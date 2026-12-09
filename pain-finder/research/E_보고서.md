# 작업 가지 E 보고서 — AI 사용자·AI 에이전트 분야 미충족 수요 (2026-12-09)

## ① 결론

- **85점 이상(최우선)과 75~84점(검증) 후보는 없다.** 근거 있는 후보 12개 중 60점 이상은 3개뿐이며 모두 "후보 유지" 등급이다.
- E 분야는 불편 근거가 매우 많다. 그러나 대부분 이미 무료 확장·OSS로 해결되어 있다. 남은 불편도 대형 AI 회사가 다음 업데이트에서 흡수할 가능성이 높다. **불편이 크다는 것과 1인 개발자가 돈을 받을 수 있다는 것은 별개**라는 점이 이번 조사의 핵심 결과이다.
- 상위 5개:
  1. **E-01 AI 답변 서식 복원 붙여넣기 — 68점(A)**: 독립 출처가 가장 많고(2025~2026-10 반복), 매일 생긴다. 유료 확장이 실제로 팔리고 있다는 지불 근거도 있다. 다만 경쟁이 과밀하고(희소성 3점), OpenAI가 복사 기능을 고치면 수요가 즉시 줄어든다.
  2. **E-OL 원본 고정(OriginalLock) — 62점(B)**: 불편 근거는 가장 많다(OpenAI·Google·Adobe 포럼, Recraft 요청, GitHub 자체 구현 사례). "편집 후 정렬·차이 검사·원본 복원"만 하는 범용 도구는 찾지 못했다. 다만 이 기능에 따로 돈을 낸 근거가 없고, 흡수 위험이 매우 높다(아래 ④-2 별도 절).
  3. **E-06 AI 코딩 에이전트 위험 명령 차단 가드 — 61점(B)**: 피해 사례가 크고 반복된다(Codex 이슈 반응 3,487개, 1만 달러 이상 손해 주장). 그러나 무료 OSS(dcg)가 있고 플랫폼 몫이라 지불 근거가 약하다.
  4. **E-03 AI 인용 실존 검증 — 59점(A)**: 법조 제재가 1,148건 이상이고 arXiv도 제재 정책을 도입했다. GPTZero 같은 유료 상품도 있다. 하지만 무료 OSS가 과밀하다(citegate, refcheck MCP 등).
  5. **E-04 LLM JSON 복구 — 59점(B, 기존 자산 재사용)**: 이미 출시되어 개발비가 0이다. 하지만 무료 라이브러리(json_repair 별 5,149개)와 공급사 구조화 출력으로 사실상 해결되었고, 우리 판매도 0건이다.
- **권고**: E 분야에서 단기 현금(약 280만원)을 기대할 후보는 없다. E-01은 저비용 Chrome 확장 실험으로만, E-OL은 무료 웹 도구와 ACP 서비스 1개로만 시도해 인지도 확보용 시험대로 쓰는 것이 합리적이다. 기존 ACP 자산(E-04·E-05·E-07)은 시장 근거상 추가 투자 가치가 낮다.

## ② 조사 범위·검색어·채널

- **실제 접근한 채널**
  - WebSearch 결과 요약: OpenAI 커뮤니티, Google AI 개발자 포럼, Adobe 커뮤니티, Recraft 피드백, Zotero 포럼, Microsoft Q&A, Chrome 웹스토어, dev.to, 업체 블로그, 법률 뉴스
  - Hacker News: `allowed_domains` 지정 검색
  - GitHub Search API(`gh`): 이슈 반응 수·상태, 저장소 별 수
- **주요 검색어**
  - "copy paste ChatGPT formatting Word Google Docs"
  - "preserve exact logo inpainting", "Nano Banana logo changes", "Generative Fill outside selection"
  - "is there an MCP server for", "Ask HN MCP server wish existed"
  - "hallucinated citations verify", "lawyers sanctioned AI fake citations"
  - "redact before ChatGPT", "agent deleted database guardrail"
  - "AI visibility tracking pricing", "Midjourney vectorize POD", "Korean text broken AI image"
  - "paid MCP servers revenue", "Virtuals ACP most used services"
  - GitHub: `repo:anthropics/claude-code` 기능 요청(AGENTS.md, usage limit, copy, context), `json repair llm`, `hwp mcp`, `citation verify hallucinated`, `claude code usage tracker`
- **시장 구조 참고(후보 아님)**
  - MCP 서버는 95% 이상이 수익 0이라는 개발자 추정이 있다(dev.to, 미검증).
  - ACP는 자체 발표로 작업 177만 건이 있지만, 서비스 종류별 구매 순위는 공개 자료에서 찾지 못했다.
  - 즉 "에이전트 마켓에 올리면 팔린다"는 가정을 뒷받침하는 자료가 없다. 우리 판매 0건과도 맞는 결과이다.

## ③ 후보 표

| id | 이름 | 유형 | 점수 | 근거수준 | 재사용 |
|---|---|---|---|---|---|
| E-01 | AI 답변 서식 복원 붙여넣기 | H,F | 68 | A | 부분(K-Form DOCX) |
| E-OL | 원본 고정(OriginalLock) 보호 영역 검증·복원 | H,G | 62 | B | 부분(원본 보존 검수 개념) |
| E-06 | AI 코딩 에이전트 위험 명령 차단 가드 | H | 61 | B | 없음 |
| E-03 | AI 인용·참고문헌 실존 검증 | H | 59 | A | 기존 자산 재사용(부분, 검수) |
| E-04 | LLM 출력 JSON 복구 | H | 59 | B | 기존 자산 재사용(판매 0) |
| E-07 | AI 대화 맥락 이관 요약 | H,G | 58 | B | 기존 자산 재사용(컨텍스트 압축) |
| E-02 | AI 수식 → Word 수식(OMML) | H,F | 56 | B | 부분 |
| E-05 | AI 붙여넣기 전 개인정보 가림 | H | 56 | B | 기존 자산 재사용(마스킹) |
| E-08 | AI 문체 버릇 정리 린터 | H | 54 | B | 없음 |
| E-09 | AI 검색 노출(GEO) 점검 | H,C | 53 | B | 부분(시트 템플릿) |
| E-10 | AI 이미지 인쇄용 벡터 변환 | H | 51 | B | 없음 |
| E-11 | AI 이미지 속 깨진 한글 교체 | H,E | 51 | B | 없음(E-OL로 통합 권장) |

기존 자산과 겹치는 후보(E-03·E-04·E-05·E-07)는 판매 0건을 반영해 지불 점수를 3~9점으로 낮게 주었다.

## ④ 상위 5개 상세

### ④-1 E-01 AI 답변 서식 복원 붙여넣기 (68)
- **불편**: ChatGPT 답변을 Word·Docs에 붙이면 `###`, `**`가 남거나 굵게·표가 사라진다. 2025년 4월 업데이트 뒤에도, 2026-10 무렵에도 OpenAI 포럼에 "또 깨졌다"는 글이 이어졌다. Figma 포럼, Codex 이슈(#2880, 반응 78)에도 같은 요청이 있다.
- **경쟁**: Google Docs "Markdown에서 붙여넣기"(무료, Docs 전용), Unmarkdown(Pro 약 $8/월, 2차 출처), Thinksolv 등 Chrome 확장 다수(유료 $12~79, 2차 출처).
- **왜 남았나**: 실제로는 이미 많이 만들어져 있다. 남은 틈은 HWP·국내 메일 같은 한국 대상 앱으로의 붙여넣기 정도이며, 이에 대한 불만 근거는 확보하지 못했다.
- **위험**: OpenAI·Anthropic이 복사 버튼을 고치면 수요가 즉시 줄어든다. 확장이 과밀해 검색 노출이 어렵다. ACP 미노출과 같은 구조적 문제이다.

### ④-2 E-OL 원본 고정(OriginalLock) — 필수 재검증 결과

**(가) 이미 해결된 부분**
| 기존 기능 | 해결 범위 | 남은 한계 |
|---|---|---|
| 인페인팅 마스크(SD·Recraft·OpenAI 편집 API) | 수정할 영역 지정 | 마스크를 무시하거나 프레임 전체를 다시 그린다는 보고가 OpenAI 포럼에 다수 있음 |
| Photoshop Generative Fill | 선택 영역 생성 | 26.x에서 마스크가 확장되어 선택 밖 10~120px가 변형된다는 보고 다수. 글자가 일그러진다는 보고도 있음 |
| Midjourney Vary(Region) | 영역 재생성 | 픽셀 보존 보장 없음(이번 세션에서 원문 확인 못 함) |
| ControlNet / IP-Adapter | 구도·스타일·인물 유사성 유지 | 로고 픽셀 보존용이 아님(일반 지식, 원문 미확인) |
| ComfyUI Inpaint Crop&Stitch | 마스크 밖 원본 픽셀 그대로 되붙임 | ComfyUI 로컬 사용자 전용. ChatGPT·Gemini 채팅 편집 결과에는 쓸 수 없음. 정렬 어긋남 보정 없음 |
| Nano Banana·GPT Image 2.x | "작은 편집이 전체를 바꾸는 문제"를 공급사가 직접 개선 중 | 2026년에도 로고·얼굴 변형 불만이 이어짐(Google 포럼, Adobe 포럼 2026) |
| Photoroom·Flair·Claid(상품 사진) | 상품 누끼를 고정하고 배경만 생성 | 상품 사진에는 **사실상 해결**. 로고 주변 일부 수정, 캐릭터 편집에는 해당 없음 |
| Bria Blend API, Stability Brand Studio, Kittl Edit Area | 로고 합성·정밀 편집 | 자사 편집기·API 안에서만 동작. 가격 미확인 |

**(나) 남은 빈틈**
- ChatGPT·Gemini 같은 범용 편집으로 결과물을 받은 사용자에게 **"원본과 정렬 → 보호 영역(로고·얼굴·글자) 변화 검사 → 원본 픽셀로 결정론적 복원"**을 해 주는 독립 도구는 찾지 못했다. 웹 검색과 GitHub 저장소 검색 결과 0건이었다.
- 그 대신 개발자들이 같은 단계를 각자 만들고 있다.
  - GitHub telegram-bot #64: "크롭→편집→로컬 합성→전체 이미지 보존 가드레일"
  - creative-engine #14: 범위 이탈을 P0로 처리
  - Transloadit·Pangram 가이드: 보호 영역 허용 오차 비교, 정렬 후 비교를 권장
- 즉 **방법은 알려져 있으나 제품으로 만들어지지 않은 상태**이다.

**(다) 누가 돈을 내는가 — 객관 판정**
- 보존 검증·복원 기능에만 따로 돈을 낸 사례는 **찾지 못했다**.
- 돈을 내는 쪽은 "처음부터 상품을 고정해 합성하는" 상품 사진 SaaS이다(Photoroom $12.99/월 등, 2차 출처). 이 수요는 이미 그쪽에서 채워지고 있다.
- 개발자는 직접 구현하는 편이다(코드 수십 줄 수준). 개인 크리에이터는 문제를 모델 탓으로 돌리고 재생성한다.
- **지불 7/20, 희소성 6/15.**

**(라) 판정: 62점, "후보 유지"(시장 선점 가정 없음)**
- 불편은 실재하고 반복된다(근거 11건).
- 그러나 ① 독립 유료 수요가 확인되지 않았고 ② OpenAI가 공개 답변에서 요청을 전달했다고 밝혔으며 Google도 일관성을 핵심 마케팅으로 내세우고 있어 흡수 위험이 매우 높고 ③ 핵심 기술이 단순해 모방이 쉽다.
- **권장 형태**: 브라우저 단독 무료 웹 도구(opencv.js, 0원), GitHub 공개, ACP에 "이미지 편집 무결성 검사" 1개 등록까지만 한다. 이후 에이전시 맞춤 의뢰가 생기는지로 지불 의사를 검증한다. 주력 매출원으로 잡지 않는다.
- E-11(깨진 한글 교체)은 E-OL의 "글자 영역 덮어쓰기" 옵션으로 통합할 수 있다.

### ④-3 E-06 AI 코딩 에이전트 위험 명령 차단 가드 (61)
- **근거**: Codex 이슈 #59060(2026-11, 반응 3,487, "1만 달러 이상 손해"), 운영 DB 삭제 사례, 홈 디렉터리 삭제 사례 등 개발자 글 다수.
- **경쟁**: dcg(OSS, 훅과 GitHub Action), guardrail crate, 각 에이전트의 권한·샌드박스 기능. 패턴 차단은 변수·서브셸·후행 슬래시로 우회된다는 한계가 지적됨.
- **판정**: 수요는 크지만 무료 OSS와 플랫폼 기본 기능이 정답에 가깝다. 수익화한다면 "팀 맞춤 설정 대행"(크몽)뿐이고, 지불 근거는 약하다(5점).

### ④-4 E-03 AI 인용 실존 검증 (59)
- **근거**: 변호사 환각 인용 1,148건 이상(Norton Rose Fulbright 2026), 2026 1분기 연방 법원 220건 이상(UIC), arXiv 1년 제출 금지 정책(HN), ICLR 2026 환각 인용(HN).
- **경쟁**: GPTZero Hallucination Check(유료), Scholar Sidekick, CheckIfExist·citegate(별 101)·refcheck MCP·RefExists(무료).
- **판정**: 학술 쪽은 무료 공개 API(Crossref·OpenAlex)로 0원 구현이 가능하지만 이미 과밀하다. 판례 쪽은 데이터 비용과 법률 책임 때문에 제외를 권장한다. Tidy Data Desk 검수 서비스의 변형으로 ACP에 올리는 정도가 적정하다.

### ④-5 E-04 LLM JSON 복구 (59, 기존 자산)
- json_repair(별 5,149개, 2026-12에도 버그 보고), partialjson(700만 다운로드 자체 표기), outputguard 등 무료 도구가 과밀하다. OpenAI·Anthropic·Gemini 구조화 출력이 근본 해결 중이다.
- 이미 출시되어 개발·출시 점수는 만점이지만, 판매 0건과 무료 대체재 때문에 지불 3점이다. **추가 투자 비권장.**

## ⑤ 버린 아이디어와 이유

| 아이디어 | 버린 이유 |
|---|---|
| AI 도구 사용량·한도 추적 | 불편 근거는 강함(Claude Code 이슈 #16157 반응 729, #38335 반응 545). 그러나 codeburn(별 12,060), tokscale(5,982), token-monitor(4,238) 등 무료 OSS가 포화 상태이다 |
| AGENTS.md·CLAUDE.md 규칙 파일 동기화 | 요청 반응 6,696(#6235), #31005(689, 2026-03 열림)으로 근거는 강함. 그러나 ai-rules-sync 등 무료 도구가 다수이고, 공급사가 지원하면 즉시 소멸한다. 지불 근거 없음 |
| 한국 HWP/HWPX MCP 서버 | kordoc(별 3,290), hwp-mcp(272), hangeul-gosu(124)가 이미 활발하다. K-Form 자산과 겹치지만 무료 OSS 경쟁이 강해 E 후보에서 제외. A·B 가지의 HWPX 조사(65점) 쪽에서 경쟁 현황으로만 참고 권장 |
| MCP 서버 판매 일반 | 95% 이상 수익 0이라는 추정(미검증), HN "원하는 MCP 서버" 글도 막연함. 특정 수요 근거를 찾지 못함 |
| AI 대화 내보내기·정리 확장 | Inkfold 등 다수, 과밀 |
| 탐지 회피형 'AI humanizer' | 학업 부정·약관 위험. E-08은 "사용자 스타일 린터"로만 제한해 남김 |
| AI 표 → Excel 붙여넣기 | 검색 한도 소진으로 근거를 확보하지 못해 후보로 올리지 않음(미확인) |
| AI 수식 → 한글(HWP) 수식 변환 | 한국 특수 빈틈 가능성은 있으나 불편 호소 출처를 확보하지 못함. 후속 조사 대상 |

## ⑥ 한계

- **Reddit 전체 접근 불가.** WebFetch는 www.reddit.com 차단, WebSearch는 `reddit.com` 도메인 거부, curl도 프록시 403이었다. 지시된 r/ChatGPT, r/ClaudeAI, r/LocalLLaMA, r/StableDiffusion, r/midjourney, r/PromptEngineering, r/AI_Agents, r/mcp, r/NewTubers, r/webdev를 **직접 확인하지 못했다.** 이 때문에 콘텐츠 제작자(유튜버) 쪽 불편 근거가 거의 없다.
- **community.openai.com, hn.algolia.com은 WebFetch 불가**(세션 네트워크 허용 목록 밖). OpenAI 포럼 글은 검색 결과 요약으로만 확인했으며, 작성일 대부분이 "미확인"이다. HN은 검색 요약으로만 확인했다.
- **GitHub는 Search API만 가능**하고 개별 저장소·이슈 API는 403이었다. 이슈 반응 수·상태는 검색 결과 기준이다.
- **Product Hunt, MCP 목록 사이트(mcp.so 등), Virtuals ACP 마켓 화면은 직접 열람하지 못했다.** ACP 서비스 종류별 판매 순위는 미확인이다.
- **WebSearch 한도(세션 공유 200회)를 조사 중간에 모두 사용했다.** "AI 표→Excel", "AI 말투(em dash) 정리", "대화 맥락 이관 도구" 검색은 수행하지 못했다. 추가 검색이 필요하면 후속 요청으로 이어서 할 수 있다.
- **가격 대부분이 2차 출처(비교 블로그)이고 서로 다르다.** Photoroom, Flair, GPTZero, Unmarkdown, Thinksolv 가격은 공식 페이지에서 재확인이 필요하다. Midjourney Vary Region, ControlNet/IP-Adapter의 한계는 이번 세션에서 원문을 확인하지 못한 일반 지식이다.
- Chrome 웹스토어 등록비(5달러)의 최신 여부는 확인하지 못했다.
