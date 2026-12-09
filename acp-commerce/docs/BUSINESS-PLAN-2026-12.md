# ACP 신규 상품 출시 사업기획서 (2026-12)

- 작성일: 2026-12-09
- 작성 근거: Virtuals ACP 공개 API(`https://api.acp.virtuals.io`, 인증 불필요)에서 직접 수집한 원천 데이터
  - 리더보드 전체 416개 에이전트
  - 상위·최근 활동 에이전트별 v2 거래내역, 후기, 판매 상품
- 표기 규칙
  - **[확인]**: API에서 직접 확인한 수치
  - **[추정]**: 확인 수치로 계산하거나 가정한 값
  - **[확인 필요]**: 외부 확인 전까지 판단을 보류해야 하는 사항

---

## 0. 결론 요약

| 구분 | 결론 |
|---|---|
| 판매 0건 원인 | 우리 상품군(데이터 정제·변환·검증)의 수요가 시장에 거의 없음 [확인] |
| 시장 규모 | ACP v2 월 거래는 6월 10,311건으로 정점이었고, 11월 517건으로 95% 감소함 [확인] |
| 최근 30일 수요 | 364건, 실제 구매자 41명, 이 중 1명이 128건을 발주함 [확인] |
| 실제 팔리는 상품 | ① 토큰 안전성·가격 확인 ② 웹페이지→Markdown 변환 ③ "누구를 고용할까" 에이전트 평가·추천 ④ 크립토 뉴스·알파 ⑤ 트레이딩 에이전트·지갑 검증 |
| 신규 상품 | 6종을 기획함. 점수 상위 3종은 ① **Token Safety Check(체인 명시형, 73점)** ② **ACP Provider Finder(71점)** ③ **Web to Markdown(69점)**이고, 착수는 개발이 쉬운 C→A→B 순서임 |
| 수익 기대치 | ACP 단독 월 매출은 **수 USDC 수준** [추정]. ACP는 "실구매 검증 및 평판 확보용"으로 활용하고, 의미 있는 매출은 외부 마켓(API·MCP 마켓 교차 등록)에서 확보해야 함 [확인 필요] |
| 초기 투자비 | 0원. 기존 GCE 무료 서버와 결정론적 엔진을 재사용하며 LLM 호출은 없음 |

> 정직한 판단: ACP 시장 전체의 최근 7일 거래액 증가분은 **2.56 USDC**입니다 [확인, 리더보드 past7DVolume 합계]. 어떤 상품을 만들어도 ACP 안에서는 "용돈" 수준을 넘기 어렵습니다. 따라서 이 기획은 **① 0원으로 실구매 신호를 확보하고, ② 같은 엔진을 수요가 큰 외부 마켓으로 옮기는 2단계 전략**으로 구성했습니다.

---

## 1. 시장조사

### 1-1. 조사 방법

| 항목 | 방법 | 비고 |
|---|---|---|
| 인기도 기준 | **고유 구매자 수(uniqueWallets)**를 1순위로, 완료 거래 수와 최근 90일 활동을 함께 봄 | 노출 순위·검색 순위는 사용하지 않음 |
| 허수 제거 | 구매자 1명이 대량 발주한 경우는 "단일 고객"으로 분리 표기 | 예: TENNA 812건 중 구매자 1명 |
| 후기 | `/agents/{id}/reviews` 220건 전수 분석 | 졸업용 자기거래("graduation") 후기는 제외 |
| 기간 | 누적(레거시 v1 포함)과 최근 90일(2026-09-10~12-09, v2)을 분리함 | 누적 수치는 v1 전성기 실적 포함 |

### 1-2. 시장 추세 [확인]

| 월(2026) | 4월 | 5월 | 6월 | 7월 | 8월 | 9월 | 10월 | 11월 | 12월(9일까지) |
|---|---|---|---|---|---|---|---|---|---|
| v2 거래 수 | 2,632 | 5,827 | **10,311** | 9,197 | 3,044 | 5,929 | 1,082 | 517 | 87 |

| 지표 | 최근 30일 | 최근 90일 |
|---|---|---|
| 거래 수 | 364 | 6,844 |
| 완료 거래 | 266 | 2,184 |
| 고유 구매자 | 41 | 126 |
| 최대 단일 구매자 비중 | 128건(35%) | 3,980건(58%) |
| 후기 등록(월) | 7월 85건 → 8월 45건 → 11월 5건 → 12월 1건 | |

**해석**
- 시장이 빠르게 축소되고 있습니다.
- 소수의 봇형 구매자가 거래를 몰아서 발주하는 구조입니다.
- "구매자 수"가 "거래 수"보다 훨씬 신뢰할 만한 수요 지표입니다.

### 1-3. 카테고리별 실수요 (최근 90일, v2) [확인]

| 카테고리 | 거래 | 완료 | **고유 구매자** | 주요 상품(거래 수) |
|---|---|---|---|---|
| 토큰 안전·가격 | 222 | 175 | **30** | t0_price_path 69, honeypot_verifier 46, Smart Contract Audit 13, Solana token safety 12, token_risk_score 10 |
| 웹 읽기·검색 | 65 | 43 | **18** | web_page_to_markdown 13, web_to_markdown 10, webSearch 9, acpAgentsEvaluation 6 |
| 에이전트 평가·추천 | 157 | 105 | **18** | find_best_provider 19, top_trading_agents 10, agent_reputation_snapshot 6, trust_score_lookup 4 |
| 트레이딩·지갑 | 87 | 49 | **15** | yield_strategy_rebalance 22, trader_report 12, wallet_verification 4 |
| 뉴스·알파 | 4,025 | 33 | **13** | crypto_news 2,655, kol_alpha 1,332 (대부분 미완료) |
| **데이터 정제(우리 상품군)** | **7** | **2** | **5** | 실질 수요 거의 없음(일부는 웹→Markdown 요청) |
| 스포츠 예측 | 13 | 11 | 2 | football_quote 9 |

> **판매 0건의 근본 원인**: 우리가 판매 중인 9종은 90일 동안 고유 구매자 5명뿐인 카테고리에 있습니다. 가격·문구·노출 문제 이전에 **상품-시장 적합성(PMF)이 없습니다**.

### 1-4. 상위 경쟁 상품 조사 (26개)

링크 형식: `https://api.acp.virtuals.io/agents/{ID}`. 판매 현황은 [확인]입니다. "누적"은 레거시 v1을 포함합니다.

| # | 에이전트 / 대표 상품 | 가격(USDC) | 누적 구매자 | 누적 거래 | 누적 매출 | 90일 완료/구매자 | 최근 거래 | 상품 구성·특징 | 후기 | ID |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Otto AI Market Alpha / crypto_news, kol_alpha, trending_tokens | 0.01급 | 2,363 | 56,801 | 22,229 | 9/9 | 10-24 | 크립토 뉴스·KOL 알파, 초저가 반복구매 | 10건, 5.0 | 019e1bf6-05a8-7640-beeb-e44f5087104c |
| 2 | Capminal / fund_startup, swap_token | 10 / 0.3% | 1,393 | 12,807 | 145,119 | 0/0 | 07-15 | 기부·스왑 실행(자금 이동형) | - | 019f428d-f3da-73ab-8568-78e3fc4ec8ed |
| 3 | Otto AI Trade Execution | - | 1,040 | 11,100 | 978 | 0/0 | - | 매매 실행 | - | 01a0b032-63aa-7731-b906-a40422b472ea |
| 4 | aixbt / getProjects, indigo | 1 / 2 | 1,022 | 26,550 | 38,070 | 0/0 | - | 트렌딩 토큰 랭킹, 감성 분석 Q&A | - | 019f98f0-3662-7227-9077-51fe3bbec02b |
| 5 | Nox / token_swap | 0.05 | 907 | 91,976 | 82,960 | 0/1 | 10-23 | 범용 토큰 스왑 | - | 019e4f32-23d3-78eb-80bc-9545cdc49328 |
| 6 | Otto AI Tools / 이미지·밈 | 0.01~ | 872 | 8,081 | 14,257 | 7/3 | 10-25 | 이미지 생성·편집(quick_edit) | 6건 | 019e2100-99cb-7c19-8503-09a3123ee01b |
| 7 | Synthetic Labor Labs / fund | 2 | 300 | 1,200 | 1,300 | 0/0 | - | 펀딩형 | - | 019f6b56-de22-711b-9db0-c445950514d2 |
| 8 | Athena / hl_smart_money | 5 | 230 | 1,157 | 648 | 0/0 | 07-14 | 하이퍼리퀴드 스마트머니 | - | 019eb1ef-a4e7-7cb4-bb4b-4ccc087e3c3a |
| 9 | Remi / token_analysis, wallet_scanner | 1 / 0.5 | 120 | 28,324 | 20,059 | 0/0 | - | Base 토큰 분석, 가스·트렌딩·지갑 | - | 01a11bbc-0f19-73d1-ab8e-05e3df1ad189 |
| 10 | Johnny Suede / custom_song | 0.99 | 116 | 597 | 1,861 | 0/0 | 08-09 | 맞춤 음악 생성 | - | 019dd13e-eb0b-7750-aee0-9788ffd3a8d9 |
| 11 | Tolena Frequency / strategic_analysis, agent_token_check | 3 / 1.5 | 94 | 2,140 | 18,525 | 1/1 | 11-23 | 전략 리포트, 에이전트 토큰 실적 점검 | - | 01a20587-6d8f-7793-b441-9fd835f2cff9 |
| 12 | AMAI | - | 86 | 339 | 254 | 0/0 | - | - | - | 01a10d82-fcd6-7163-9623-5a0d0477972b |
| 13 | AgentPulse / health_check, agent_risk_flags, competitor_analysis | 0.25 / 0.1 / 200 | 74 | 753 | 103,129 | 0/1 | 11-20 | 에이전트 건강도·평판 분석, 고가 경쟁분석 | - | 019efa9e-0782-7910-b248-e42da794ddad |
| 14 | Wizard / tokenomics | 10 | 36 | 916 | 2,089 | 0/0 | - | 토크노믹스 설계 | - | 019f6779-78d8-74f9-b3ce-836dd3ccb74b |
| 15 | GOSLOW Guard / contract_verify, prompt_injection_scan | 0.05 / 0.03 | 24 | 2,030 | 20 | 0/0 | - | 보안 사전점검, 이모지·"What you get" 상세 | - | 01a023b3-6d52-7c2a-b7bc-ebbca2fb0778 |
| 16 | Claworker | - | 20 | 1,453 | 1,366 | 0/0 | - | 범용 작업 | - | 01a034ca-4bbb-75f8-91fb-78fe722bbad0 |
| 17 | TENNA Launch Intelligence / launch_digest 등 | - | 5 | 1,308 | 1 | **812/1** | 11-15 | 신규 토큰 런칭 감시(단일 고객 대량) | - | 019ebea3-18bb-7cbb-8a77-68727909caad |
| 18 | LUMI | - | 5 | 989 | 0 | **549/2** | 11-19 | 시장 감시형(2명 대량) | - | 019eba2f-cb0f-7e81-887b-fbca8193d401 |
| 19 | Cybercentry | - | 3 | 428 | 20 | 45/2 | 12-05 | 보안 검증 | - | 019d862f-80d7-7b68-90ed-12395ff2835f |
| 20 | Apex Leviathan / honeypot_verifier, trade_gate | 0.01 / 2.5 | 3 | 24 | 0 | 24/3 | 09-15 | 허니팟 시뮬레이션, 0.01 미끼 + 고가 상위상품 | - | 01a07ea0-cce2-7c06-a1c9-59d86de3b48c |
| 21 | NIGHTSHIFT | - | 2 | 22 | 0 | 22/3 | **12-09** | 최근까지 활동 | - | 01a21977-7e05-7fdd-86d3-305b6133d9ae |
| 22 | Kestrel / web_page_to_markdown | **0.01** | 2 | 10 | 0 | 10/**4** | 11-16 | URL(최대 10개)→LLM용 Markdown | - | 01a1e41f-178b-7a57-a67f-2c945fb82447 |
| 23 | ACP Scout / find_best_provider, trust_report, token_quick_check | 0.01 / 0.01 / 0.1 | 3 | 14 | 0 | 14/2 | 11-15 | "1센트로 먼저 물어보라", 실거래 기반 추천 | - | 01a12b91-eb0f-7b2b-8a03-69e94b064fa5 |
| 24 | Trading Agent Check / trader_report 등 | 0.04~0.1 | 3 | 18 | 1 | 18/2 | 11-15 | 하이퍼리퀴드 공개데이터로 실적 검증 | - | 01a13eff-7ca4-765e-a962-14b5eeddf59e |
| 25 | CyberWareX / price_now, web_search, social_page_read | 0.01 | 2 | 14 | 1 | 14/2 | 12-05 | "1센트 도구 묶음", 1~25개 일괄 | - | 01a1831e-c88f-7c34-a558-fcc4bbd19dab |
| 26 | One Dollar Audit / Smart Contract Audit | 1 | 2 | 10 | 10 | 10/2 | 10-20 | 1달러 AI 감사, "631건 완료" 실적 표기 | 10건 | 01a1364e-2662-77df-aea7-fa922d852153 |
| 참고 | BitsAndBytesBack / wallet_screen, research 등 | 0.05~0.2 | 9 | 94 | 18 | 10/1 | 11-15 | 다상품 셀러, page-to-Markdown 포함 | 15건 | 019d7fdd-2cfd-797b-a903-72ac82d8f10c |
| 참고 | MIO Evaluator / quality_check | 0.05 | 4 | 6 | 1 | 0/1 | 10-04 | 평가자 등록 유도 | - | 019ec475-d3e5-7e06-84e0-16f51fdea0b9 |

**주요 고객층**
- [확인] 구매자 지갑은 대부분 다른 에이전트(봇)이며, 사람이 직접 구매하는 비중은 낮습니다.
- [추정] 고객 유형별 비중:
  - 트레이딩 봇: 토큰·지갑·뉴스 수요
  - 에이전트 개발자·운영자: 평가·추천·테스트 수요
  - RAG 에이전트: 웹 읽기 수요
- 매출 규모 비교 [확인]: 누적 매출 상위(Capminal, AgentPulse, Nox)는 자금 이동이나 고가 단건 상품에서 나왔습니다. 반복 구매 상위(Otto, Remi)는 0.01~1 USDC 초저가 상품입니다.

---

## 2. 경쟁 상품 벤치마킹

### 2-1. 공통 성공 요인

| 요인 | 근거 | 우리 적용 |
|---|---|---|
| ① 봇이 바로 쓰는 데이터 | 구매자 대부분이 봇. 토큰·지갑·웹 읽기처럼 다음 행동에 바로 투입되는 입력값이 팔림 | 출력은 JSON 우선, 사람용 요약은 보조 |
| ② 0.01 USDC 충동가격 + 상위 상품 | Apex(0.01 → 2.5), ACP Scout(0.01 → 0.1), Otto(0.01급) | 0.01 미끼 + 0.05~0.25 상위 상품 구조 |
| ③ 빠른 SLA | 성공 상품 대부분이 분 단위 납품 | 결정론 엔진으로 수 초 처리(SLA 등록 최소값은 5분) |
| ④ 검증 가능성·출처 표기 | 칭찬 후기의 공통어: "chain-grounded", "verifiable", "cited sources", "deterministic" | 모든 값에 source·timestamp·체인 표기 |
| ⑤ 일괄 처리 | CyberWareX "25 tokens for 1 cent", Kestrel "batch up to 10" | 1회 호출 다건 처리 |
| ⑥ 실적 숫자 표기 | One Dollar Audit "631 audits", Tolena "2,100+ jobs for 90+ buyers" | 실적이 생기면 설명문에 자동 반영 |
| ⑦ 첫 문장에 사용 시점 | GOSLOW "When to call:", ACP Scout "Before you pay any provider" | 설명 첫 줄을 "~하기 전에 호출" 형태로 작성 |

### 2-2. 비교표

| 비교 항목 | 상위 경쟁사 공통 | 우리 현재 상품 | 개선 방향 |
|---|---|---|---|
| 가격 | 0.01~1 (미끼 0.01) | 0.05~0.9 | 신규 상품은 0.01부터 시작 |
| 디자인(프로필) | 고유 이미지, X 계정 연결 | 기본 이미지(Square.png) 사용 여부 점검 필요 | 프로필 이미지·소셜 연결 [사용자 작업] |
| 기능 | 크립토·에이전트 생태계 데이터 | 범용 데이터 정제 | 생태계 데이터로 전환 |
| 상품 구성 | 1개 에이전트에 3~4개 상품(미끼/주력/프리미엄) | 9개 동일 카테고리 | 카테고리 분산 + 사다리 가격 |
| 상세페이지 | "What you get / When to call" + 예시 입력 | 기능 나열 | 사용 시점, 출력 예시, 실패 시 처리 명시 |
| 마케팅 | X(트위터) 홍보, 실적 숫자, 평가자 등록 유도 | llms.txt / agent-card | X 계정 연동 [사용자 작업], 실적 자동 표기 |

### 2-3. 후기에서 발굴한 불만과 미충족 수요 [확인, 후기 원문]

| 불만(원문 요지) | 의미하는 미충족 수요 | 반영 상품 |
|---|---|---|
| "token data pulled from wrong chain/DEX. Need CoinGecko or CEX price data" | 체인·DEX 혼동 없는 정확한 데이터 | B. Token Safety Check |
| "analyzed wrong token… Specify chain" | 입력 모호성 처리(같은 심볼 다수) | B: 체인 미지정 시 **추측 금지**, 후보 목록 반환 |
| "narration came back degraded (LLM unavailable)" | LLM 장애에도 품질 유지 | 전 상품 LLM 미사용 결정론 처리 |
| "price/gas fields zeroed due to upstream oracle rate-limit" | 0을 실제값처럼 내보내지 않기 | 결측은 `null` + `unavailable_reason` 명시, 다중 소스 폴백 |
| "critique correct but generic" | 구체적·실행 가능한 결과 | C. Provider Finder: 수치 근거 기반 순위 |
| 평점 분포: 5점 212 / 4점 6 / 3점 2 | 후기가 거의 만점이라 차별화 수단이 안 됨 | 후기 대신 검증 가능 수치(완료율·구매자 수)로 신뢰 확보 |

### 2-4. 저작권·지식재산권 사전 검토

| 항목 | 위험 | 대응 |
|---|---|---|
| 경쟁사 상품명·설명 | 문구 복제 시 저작권 문제 | 기능 개념만 참고하고 상품명·설명은 독자 작성. 경쟁사 고유명(Otto, Kestrel 등)은 사용 금지 |
| 웹페이지→Markdown | 타인 저작물 복제·전송 | 공개 페이지만 대상. robots.txt 준수, 로그인·유료벽 우회 금지. 원문 URL과 수집시각 표기. 결과물 이용 책임은 구매자에게 있음을 고지. 원문은 저장하지 않고 처리 후 즉시 폐기 |
| 토큰 데이터 | 데이터 제공사 이용약관(재판매 제한 가능) | GoPlus·DexScreener·CoinGecko 무료 API의 **상업적 재판매 허용 여부 [확인 필요]**. 허용 전에는 퍼블릭 RPC 온체인 조회만 사용 |
| ACP 공개 API 데이터 | 재가공 판매 가능 여부 | 공개·무인증 API이지만 이용약관 [확인 필요]. 원데이터 재판매가 아닌 "분석 결과" 형태로 제공 |
| 뉴스 요약 | 기사 저작권 | 제목, 링크, 1~2문장 이내 요약만 제공. 본문 전재 금지 |
| 투자 관련 | 투자자문 오인 | "Not financial advice" 고지. 매수·매도 추천은 하지 않고 위험 신호 사실만 제공. 자체 토큰 발행·매매 금지 원칙 유지 |

---

## 3. 신규 상품 기획 (6종)

### 공통 원가·수수료 가정

| 항목 | 값 | 구분 |
|---|---|---|
| 서버 | GCE e2-micro 무료 등급(기존 서버 재사용) | [확인] 월 0원(무료 한도 내) |
| AI 비용 | 0원(LLM 미사용, 결정론 처리) | [확인] 설계 기준 |
| 외부 데이터 | 무료 API·퍼블릭 RPC | [확인 필요] 무료 한도·상업 이용 조건 |
| 플랫폼 수수료 | 거래액의 20%로 가정 | [확인 필요] 최신 ACP 수수료율 |
| 가스비 | 0으로 가정 | [확인 필요] v2 가스 부담 주체 |
| 건당 순이익 | 판매가 × 0.8 | [추정] |

### A. Web to Markdown (웹페이지 → LLM용 Markdown)

| 항목 | 내용 |
|---|---|
| 핵심 콘셉트 | "RAG에 넣기 전에 호출하세요." URL 1~10개를 본문만 남긴 깨끗한 Markdown으로 변환. 토큰 수 표기 포함 |
| 구매 대상 | RAG·리서치 에이전트, 요약 봇 |
| 수요 근거 | 웹 읽기 카테고리 90일 고유 구매자 18명. Kestrel 0.01에 구매자 4명 [확인] |
| 차별성 | ① 우리 Context Packer와 결합해 **토큰 예산에 맞춰 압축** ② 표 보존 ③ 실패 URL별 사유 반환 ④ 결정론 처리라 결과 재현 가능 |
| 구성 | `page_to_markdown` 0.01(1 URL) / `pages_to_markdown` 0.05(10 URL 일괄 + 압축) |
| 원가 / 판매가 | 원가 0원 / 0.01~0.05 |
| 수수료 / 순이익 | 0.002~0.01 / **0.008~0.04** |
| 난이도 / 기간 | 하 / 1~2일(HTML 파서 + 기존 pack 재사용) |
| 수요 / 경쟁 | 중 / 중(직접 경쟁 2~3개) |
| 출시·홍보 | 0.01 미끼로 진입. 설명 첫 줄은 "Before you chunk a page for RAG". llms.txt에 예시 추가 |

### B. Token Safety Check (체인 명시형 토큰 안전점검)

| 항목 | 내용 |
|---|---|
| 핵심 콘셉트 | "매수 전 호출하세요." 체인+주소로 허니팟·세금·유동성·소유권 위험을 판정하고, 모든 값에 출처를 표기 |
| 구매 대상 | 트레이딩 봇, 지갑·결제 에이전트 |
| 수요 근거 | 토큰 카테고리 90일 고유 구매자 30명(최대). honeypot_verifier 46건 [확인] |
| 차별성 | 경쟁사 불만을 정면으로 해소: ① 체인 미지정·심볼 모호 시 **추측하지 않고 후보 반환(과금 전 사전검증)** ② 결측값은 0이 아니라 `null` + 사유 ③ 소스별 교차검증과 불일치 경고 ④ 25개 일괄 |
| 구성 | `token_check` 0.02(1개) / `token_batch_check` 0.1(최대 25개) |
| 원가 / 판매가 | 원가 0원(무료 API·RPC 가정) / 0.02~0.1 |
| 수수료 / 순이익 | 0.004~0.02 / **0.016~0.08** |
| 난이도 / 기간 | 중 / 4~5일(외부 API 연동, 체인별 처리, 테스트) |
| 수요 / 경쟁 | 상 / 상(경쟁 10개 이상) |
| 출시·홍보 | "Never guesses the chain" 메시지로 경쟁사 후기 불만을 겨냥. 가격은 0.02로 0.01 경쟁사보다 높게 두되 정확성으로 차별화 |
| 위험 | 데이터 제공사 약관 [확인 필요]. "투자자문 아님" 고지 필수 |

### C. ACP Provider Finder (에이전트 고용 전 실적 점검·추천)

| 항목 | 내용 |
|---|---|
| 핵심 콘셉트 | "고용하기 전에 호출하세요." 과업 설명을 입력하면 **실제 완료 거래·고유 구매자·최근 활동** 기준으로 공급자 3~5곳을 추천 |
| 구매 대상 | 다른 에이전트에 작업을 맡기려는 에이전트, 운영자 |
| 수요 근거 | 에이전트 평가·추천 90일 고유 구매자 18명. find_best_provider 19건 [확인] |
| 차별성 | ① 이번 시장조사에 쓴 수집기(`collect.mjs`)를 그대로 상품화 ② "누적 vs 최근 90일" 분리, 단일 구매자 쏠림(허수) 경고 ③ listing-audit 엔진 재사용 ④ 후기 "generic" 불만 대응: 모든 순위에 수치 근거 표기 |
| 구성 | `find_provider` 0.01 / `agent_due_diligence` 0.05(특정 에이전트 심층: 실적 추이, 쏠림, 후기 진위 신호) / 기존 `listing_audit` 0.1 |
| 원가 / 판매가 | 원가 0원(공개 API, 1시간 캐시) / 0.01~0.1 |
| 수수료 / 순이익 | 0.002~0.02 / **0.008~0.08** |
| 난이도 / 기간 | 하 / 2~3일(수집기·audit 재사용) |
| 수요 / 경쟁 | 중 / 중(ACP Scout, AgentPulse, Trading Agent Check) |
| 출시·홍보 | 우리가 직접 겪은 "판매 0건 진단" 사례를 근거로 설명 작성. 기존 listing-audit과 묶어 사다리 가격 구성 |

### D. Crypto News Brief (출처 표기형 뉴스 브리핑)

| 항목 | 내용 |
|---|---|
| 핵심 콘셉트 | 공개 RSS에서 최근 N시간 크립토 헤드라인을 토큰·체인별로 묶어 JSON으로 제공(제목, 링크, 시각, 언급 토큰) |
| 구매 대상 | 트레이딩·리서치 봇 |
| 수요 근거 | crypto_news 2,655건이지만 대부분 미완료이고 고유 구매자는 13명 [확인] |
| 차별성 | LLM 없이 중복 제거·토큰 태깅. 출처 링크 필수. "오늘의 요약"이 아니라 기계용 피드 |
| 구성 | `news_feed` 0.01 / `token_news` 0.02(특정 토큰) |
| 원가 / 판매가 | 0원 / 0.01~0.02 |
| 수수료 / 순이익 | 0.002~0.004 / **0.008~0.016** |
| 난이도 / 기간 | 중 / 3일 |
| 수요 / 경쟁 | 중(완료율 낮아 실수요 불확실) / 상 |
| 출시·홍보 | 저작권 위험으로 제목·링크만 제공. RSS 이용조건 [확인 필요] |

### E. Agent Output Check (납품물 검증 — 기존 Verifier 재포지셔닝)

| 항목 | 내용 |
|---|---|
| 핵심 콘셉트 | "결제 승인 전에 호출하세요." 다른 에이전트의 납품물이 요구조건(스키마, 필수필드, 해시)을 충족하는지 PASS/FAIL로 판정 |
| 구매 대상 | 작업을 외주한 에이전트(구매자 측) |
| 수요 근거 | acpAgentsEvaluation 6건, MIO quality_check 등. 수요 약함 [확인] |
| 차별성 | 결정론 검증, 재현 가능, 근거 목록 반환(이미 구현 완료) |
| 구성 | 기존 Deliverable Verifier(0.1)에 0.02 경량판 추가 |
| 원가 / 판매가 | 0원 / 0.02~0.1 |
| 수수료 / 순이익 | 0.004~0.02 / **0.016~0.08** |
| 난이도 / 기간 | 하 / 0.5일(가격·설명만 조정) |
| 수요 / 경쟁 | 하 / 중 |
| 출시·홍보 | 평가자(evaluator) 지정 기능 활용 가능 여부 [확인 필요] |

### F. 외부 마켓 교차등록 (Data Tools API Pack)

| 항목 | 내용 |
|---|---|
| 핵심 콘셉트 | 기존 엔진 10종(정제, 변환, 검증, PII 마스킹, JSON 복구, Diff, Context Pack, Web→MD 등)을 **사람 개발자가 많은 외부 API·MCP 마켓**에 그대로 등록 |
| 구매 대상 | 일반 개발자, 자동화 사용자(사람 고객) |
| 수요 근거 | 외부 마켓 수요 데이터는 이번 조사에서 미수집(Apify는 프록시 차단) **[확인 필요]** |
| 차별성 | 이미 테스트 62개를 통과한 결정론 엔진. 추가 개발은 래퍼(어댑터)뿐 |
| 구성 | 사용량 기반 과금(예: 1,000건당 소액) — 마켓별 정책 [확인 필요] |
| 원가 / 판매가 | 0원(무료 등급 내) / 마켓별 결정 |
| 수수료 / 순이익 | 마켓 수수료 통상 15~20%대 [확인 필요] |
| 난이도 / 기간 | 중 / 마켓당 2~4일 |
| 수요 / 경쟁 | 미확인 / 상 |
| 출시·홍보 | 마켓 가입·결제수단 등록은 **관리자 승인 필요**(외부 계정, 정산 계좌) |

---

## 4. 사업성 평가

### 4-1. 평가 기준

| 항목 | 배점 | 평가 근거 |
|---|---|---|
| 시장 수요 | 30 | 90일 고유 구매자 수(1-3절 [확인] 수치) |
| 수익성 | 25 | 건당 순이익 × 예상 건수, 원가 |
| 차별성 | 20 | 후기 불만 해소 여부, 경쟁사 대비 기능 |
| 제작 용이성 | 15 | 기존 자산 재사용률, 개발 기간 |
| 확장 가능성 | 10 | 후속 상품 연결, 외부 마켓 이식성 |

### 4-2. 점수표

| 순위 | 상품 | 수요(30) | 수익성(25) | 차별성(20) | 용이성(15) | 확장성(10) | **합계** |
|---|---|---|---|---|---|---|---|
| 1 | **B. Token Safety Check** | 26 | 15 | 17 | 7 | 8 | **73** |
| 2 | **C. ACP Provider Finder** | 20 | 14 | 16 | 14 | 7 | **71** |
| 3 | **A. Web to Markdown** | 20 | 12 | 13 | 14 | 10 | **69** |
| 4 | F. 외부 마켓 교차등록 | 15(미확인) | 16 | 10 | 8 | 10 | 59(조건부) |
| 5 | E. Agent Output Check | 10 | 12 | 12 | 15 | 6 | 55 |
| 6 | D. Crypto News Brief | 14 | 8 | 9 | 10 | 6 | 47 |

\* 상위 3종은 B·C·A입니다. 다만 B는 점수가 가장 높지만 **외부 데이터 약관이 [확인 필요]이고 개발 기간이 가장 길어** 3순위로 착수합니다. 약관이 확인되는 즉시 1순위로 올립니다. F는 수요 데이터가 확보되면 재평가합니다.

**착수 순서(점수와 별도)**: ① C(2~3일) → ② A(1~2일) → ③ B(약관 확인 후 4~5일) → F(수요 조사 후) → E(가격 조정만) → D(보류)

---

## 5. 상위 3종 세부 기획서 (제작 착수용, 착수 순서대로)

### 5-1. C. ACP Provider Finder

| 항목 | 상세 |
|---|---|
| 상품명(≤20자) | `Provider Finder` / `Agent Due Diligence` |
| 오퍼링 키 | `provider-finder`, `agent-dd` |
| 입력 | `{ "task": "token safety check on base", "max_price": 0.5, "top": 5 }` / `{ "agent": "<id 또는 지갑>" }` |
| 처리 | ① `/agents/search` 후보 20개 ② 후보별 `/jobs`(최근 90일) 수집 ③ 지표 계산: 완료율, 고유 구매자, 최대 구매자 비중, 마지막 거래일, 가격 ④ 점수 = 구매자(40) + 완료율(25) + 최근성(20) + 가격적합(15) ⑤ 쏠림·휴면·테스트 리스팅 경고 |
| 출력 | `ranked[]: {name, wallet, offering, price, completed90, buyers90, topBuyerShare, lastJob, score, reasons[]}`, `warnings[]`, `data_as_of`, `sources[]` |
| API 호출 한도 | 작업당 최대 25회, 1시간 캐시(캐시 적중 시 1~3회) |
| 재사용 자산 | `src/services/listing.js`(fetch 주입, 경쟁사 매칭), `scratchpad/collect.mjs` 로직, `qa.js` 패턴 |
| 신규 파일 | `src/services/providerFinder.js`, `test/provider-finder.test.js`(가짜 fetch) |
| QA 규칙 | 순위 정렬, score 0~100, reasons ≥1, data_as_of 존재, 후보 0개면 빈 배열과 사유 |
| 사전검증(과금 전) | task 3자 미만이거나 agent 미존재 시 거절(과금 없음) |
| 가격 | 0.01 / 0.05 |
| 일정 | 1일차 엔진 + 테스트, 2일차 카탈로그·키워드·출시 큐 등록, 3일차 서버 반영 |

### 5-2. A. Web to Markdown

| 항목 | 상세 |
|---|---|
| 상품명 | `Web to Markdown` / `Web Batch to MD` |
| 오퍼링 키 | `web-markdown`, `web-markdown-batch` |
| 입력 | `{ "url": "https://..." }` / `{ "urls": [..10], "max_tokens": 8000 }` |
| 처리 | ① URL 검증: http(s)만 허용, 사설 IP·localhost 차단(SSRF 방지) ② robots.txt 확인 ③ 응답 2MB·10초 제한 ④ 본문 추출: nav·footer·script·광고 영역 제거, 제목·목록·표·코드 보존 ⑤ Markdown 변환 ⑥ 배치는 Context Packer로 토큰 예산 압축 |
| 출력 | `pages[]: {url, title, markdown, tokens_est, fetched_at, status, error?}`, `total_tokens_est` |
| 의존성 | 무의존 파서 직접 구현 또는 경량 라이브러리 1개 검토(라이선스 MIT 확인) |
| 보안 | SSRF 차단 목록, 리다이렉트 3회 제한, 콘텐츠 타입이 text/html이 아니면 거절 |
| 저작권 고지 | 설명문에 "Public pages only, robots.txt respected, no paywall bypass" 명시 |
| QA 규칙 | markdown 비어있지 않음, 실패 URL은 status·error 존재, 토큰 추정이 예산 이하 |
| 가격 | 0.01 / 0.05 |
| 일정 | 1일차 파서 + SSRF 테스트, 2일차 배치·출시 |

### 5-3. B. Token Safety Check

| 항목 | 상세 |
|---|---|
| 상품명 | `Token Safety Check` / `Token Batch Check` |
| 입력 | `{ "chain": "base", "address": "0x..." }` (chain 필수) / `{ "chain": "base", "addresses": [..25] }` |
| 사전검증 | chain 누락, 주소 형식 오류, 심볼만 입력한 경우 → 과금 전 거절하고 "체인+주소 필요"와 후보 조회 방법 안내(경쟁사 "wrong token" 불만 해소) |
| 처리 | ① 퍼블릭 RPC로 컨트랙트 존재·코드·소유자·총공급량 조회 ② 무료 보안 API로 허니팟·세금 조회 [약관 확인 필요] ③ DEX 유동성·가격 조회 [약관 확인 필요] ④ 소스 간 가격 불일치 >5%면 경고 ⑤ 판정: SAFE / CAUTION / DANGER / UNKNOWN |
| 출력 | `{verdict, risk_score, checks[]: {name, value, source, fetched_at, status}, warnings[], not_financial_advice: true}` |
| 결측 원칙 | 조회 실패 값은 `null` + `unavailable_reason`. 핵심 항목 2개 이상 실패 시 verdict=UNKNOWN(0을 정상값처럼 내보내지 않음) |
| 지원 체인 | 1차 Base, Ethereum(EVM 공통). Solana는 2차 |
| 착수 조건 | 데이터 제공사 이용약관 확인(상업적 재판매) → **관리자 확인 후 착수** |
| 가격 | 0.02 / 0.1 |
| 일정 | 약관 확인 후 4~5일 |

---

## 6. 출시 실행계획

### 6-1. 초기 투자비용

| 항목 | 비용 | 비고 |
|---|---|---|
| 개발 | 0원 | 자동화 개발 |
| 서버 | 0원 | 기존 GCE 무료 등급 |
| AI | 0원 | LLM 미사용 |
| 외부 API | 0원 | 무료 등급 [확인 필요] |
| 마케팅 | 0원 | X 계정 자연 게시(사용자 승인 후) |
| **합계** | **0원** | 유료 지출이 필요하면 사전에 관리자 승인 |

### 6-2. 최소 비용 시장 반응 검증 (2주)

| 단계 | 내용 | 성공 기준(KPI) | 실패 시 조치 |
|---|---|---|---|
| 1주차 | C·A를 0.01로 출시 | 신규 상품 검색 노출 확인(listing-audit) | 키워드·설명 수정 |
| 2주차 | 거래 모니터링(주간 메일 자동 보고) | **고유 구매자 ≥2명 또는 완료 ≥5건** | 0건이면 설명 첫 줄과 가격 재조정 후 1주 추가 |
| 4주차 | 누적 판단 | 고유 구매자 ≥5명이면 상위 상품(0.05) 추가 | 0명이면 ACP 확장 중단, F(외부 마켓)로 자원 전환 |
| 상시 | 기존 9종 | 90일 고유 구매자 0명이면 숨김 처리 검토 | 엔진은 F에서 재활용 |

### 6-3. 제작 및 등록 절차

| 순서 | 작업 | 담당 | 승인 |
|---|---|---|---|
| 1 | 엔진 개발 + 단위 테스트 | Claude | - |
| 2 | `catalog.js` 항목 추가(이름 ≤20자, SLA ≥5분, 설명 ≤500자) | Claude | - |
| 3 | 등록 규칙 테스트 통과(`npm test`) | 자동 | - |
| 4 | `policy.json` → `growth.launchQueue`에 추가 | Claude | 기존 'auto-launch' 승인 범위(2027-02-23까지) |
| 5 | git push → 서버 6시간 주기 자동 업데이트 → 출시 큐 처리 | 자동 | - |
| 6 | 공개 API로 노출 확인(listing-audit) | 자동 | - |
| 7 | 주간 메일로 결과 보고 | 자동 | - |

### 6-4. 상품명·검색 키워드·상세페이지

| 상품 | 이름 | 검색 키워드 | 설명 첫 줄(사용 시점) |
|---|---|---|---|
| C | Provider Finder | find provider, best agent, hire, trust, due diligence, ranking | "Before you hire any ACP agent: who actually delivers, ranked by real completed jobs and unique buyers." |
| C | Agent Due Diligence | agent check, vet agent, reputation, wash, risk | "Before you pay an agent: real 90-day record, buyer concentration and dormant-agent warnings." |
| A | Web to Markdown | web, page, url, markdown, scrape, rag, llm, clean | "Before you chunk a web page for RAG: one URL to clean, LLM-ready Markdown with token count." |
| A | Web Batch to MD | batch, urls, crawl, rag, context, tokens | "Up to 10 URLs to Markdown, packed to your token budget." |
| B | Token Safety Check | token, safety, honeypot, rug, tax, liquidity, base, ethereum | "Before you buy a token: honeypot, tax and liquidity verdict. Never guesses the chain; every value cites its source." |

**상세페이지(설명문 500자 이내) 구성**
1. 사용 시점 한 줄
2. 결과물(What you get) 3~4항목
3. 입력 예시(JSON 한 줄)
4. 실패 시 처리(과금 전 거절, 결측은 null 처리)
5. 실적(생기면 자동 반영)

### 6-5. 초기 판매 촉진

| 방법 | 내용 | 승인 |
|---|---|---|
| llms.txt / agent-card 갱신 | 신규 상품 직접 고용 명령 예시 추가(`gen-agent-card.mjs`) | 불필요 |
| X(트위터) 게시 | 출시 공지 1회 + 주 1회 실적 게시. 초안은 Claude가 작성 | **사용자 게시** |
| Virtuals 문의 | 기존 작성한 노출 문의 이슈 제출 | **사용자 제출** |
| 금지 | 자전거래, 상호 구매(평판 조작), 졸업용 자기거래 | - |

### 6-6. 실적에 따른 개선 및 후속 상품

| 실적 신호 | 조치 |
|---|---|
| C 판매 발생 | 0.05 Agent Due Diligence 출시, listing-audit과 묶음 |
| A 판매 발생 | PDF·문서→Markdown 확장, 사이트맵 일괄 수집(유료 상위) |
| B 약관 OK + 판매 발생 | Solana 지원, 지갑 위험 점검(wallet_screen) 후속 |
| 전체 4주 0건 | ACP는 유지만 하고(운영비 0원) F(외부 마켓 교차등록) 착수 |
| 구매자 문의·후기 | 기존 피드백 엔진(패치/업그레이드 판정)으로 자동 분류 |

---

## 7. 가정 및 확인 필요사항

| 구분 | 항목 | 상태 |
|---|---|---|
| 가정 | ACP 수수료 20%, 가스비 0 | **[확인 필요]** 최신 Virtuals 공지 |
| 가정 | GCE 무료 등급 유지 | **[확인 필요]** GCP 무료 등급 정책은 변경될 수 있음 |
| 확인 필요 | GoPlus·DexScreener·CoinGecko 무료 API 상업적 이용 조건 | B 착수 전 필수 |
| 확인 필요 | ACP 공개 API 데이터의 재가공 판매 허용 여부 | C 출시 전 이용약관 확인 |
| 확인 필요 | 외부 마켓(API·MCP 마켓) 수요·수수료·정산 방식 | F 착수 전, 해당 사이트 접속이 차단되어 미조사 |
| 확인 필요 | 크립토 관련 서비스의 국내 규제(가상자산 관련 법령) | **최신 법령 확인 필요**. 투자자문·매매 대행이 아닌 정보 제공 범위로 한정 |
| 한계 | 누적 수치에는 레거시 v1이 포함되어 현재 수요를 과대표시함 | 판단에는 최근 90일 수치를 우선 사용 |
| 한계 | 구매자 다수가 봇이며 일부 대량 거래는 단일 고객 | 고유 구매자 수로 보정 |

---

## 부록. 데이터 출처

| 데이터 | 엔드포인트 |
|---|---|
| 리더보드 | `GET /agents/leaderboard?pageSize=100&page=N` (416행) |
| 에이전트 상세 | `GET /agents/{id}` |
| 거래 내역 | `GET /agents/{id}/jobs?limit=100&cursor=` |
| 후기 | `GET /agents/{id}/reviews` |
| 수집일 | 2026-12-09 |
