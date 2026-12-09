# B1. 마켓별 판매·정산 구조 비교 (③ 판매 및 수익 정산구조)

- 작성: 수익성 분석 B팀
- 조사일: 2026-12-09 (모든 수치는 이 날짜 기준이며 **수수료·세금·정책은 최신 기준 확인 필요**)
- 환율 가정: 1 USD = 1,400원 (**최신 환율 확인 필요**)
- 근거 등급: [확인] 공식 문서 직접 확인 / [3자] 제3자 자료 / [3자·교차] 제3자 2건 이상 일치 / [추정] 계산·가정 / [확인 필요] 미확인

> **조사 한계(중요)**: 이번 세션은 WebFetch가 공식 사이트(stripe.com, gumroad.com, lemonsqueezy.com 등)에 접속하지 못했습니다(세션 네트워크 허용 목록 밖). 그래서 공식 문서는 **검색 결과에 노출된 공식 페이지 본문 발췌**로 확인했고, 이 경우 [확인]으로 표기했습니다. 조사 후반에는 세션 전체의 웹 검색 한도(200회)에 도달했습니다. 그래서 x402 수수료, 국내 거래소의 Base 네트워크 USDC 입금 지원, PayPal·Payoneer 한국 출금 수수료, Make/Zapier, OGQ, 한국데이터거래소 수수료는 **미조사 [확인 필요]**로 남겼습니다. 이 항목에 적은 값은 조사자가 이미 알고 있던 통상값이며, 이번에 검증하지 않았습니다.

---

## 0. 결론 먼저

| 질문 | 결론 |
|---|---|
| **국내에서 정산·출금이 가장 쉬운 마켓** | **크몽·네이버 스마트스토어·클래스101·카카오 이모티콘·숨고**입니다. 원화로 국내 계좌에 바로 입금되고, 환전·해외송금 단계가 없습니다. 크몽은 출금 신청 후 영업일 1~2일 안에 입금됩니다 [확인, S23]. 해외 마켓 중에서는 **Fiverr·Etsy(Payoneer 경유)**가 가장 무난합니다. 한국 거주자가 공식 지원 대상이고, Payoneer가 원화로 국내 계좌에 보내 줍니다 [확인, S16·S21]. |
| **실수령률이 가장 높은 구조** | 수수료가 낮은 **B2B·인프라형** 구조입니다. AWS Marketplace(listing fee 3%, 약 96%), Shopify App Store(누적 100만 달러까지 0%와 결제 2.9%, 약 94%), 스마트스토어(약 94%), 미국 법인으로 Stripe 직접 판매(약 94%, 고정비 별도), x402 직접 과금(약 89~98%, 단가에 따라 다름)이 상위권입니다 [추정, 아래 계산]. 반대로 **스톡·이모티콘·스티커(작가 몫 15~40%)**와 **큐레이션 에셋 마켓(Creative Market·Envato, 약 50%)**은 실수령률이 가장 낮습니다. |
| **한국 거주자가 막히는 곳** | ① **Stripe 직접 판매**: 한국 사업자는 Stripe 계정을 만들 수 없어 해외 법인이 필요합니다 [3자·교차, S2·S3·S4·S5]. ② **Lemon Squeezy**: 2026-11-16부터 신규 판매자를 받지 않고, 2027-03-31에 서비스를 종료합니다 [3자·교차, S14]. ③ **Figma Community 유료 파일**: 신규 판매자 승인을 중단한 상태입니다 [확인, S29]. ④ **Payhip**: Stripe를 연결할 수 없어 PayPal만 쓸 수 있습니다 [추정]. ⑤ **AWS Marketplace**: 법인·W-8BEN-E·적격 관할권 은행 계좌가 필요하고, 한국이 적격 관할권인지는 [확인 필요]입니다. ⑥ **PayPal**: 한국 계정끼리는 송금도 수취도 할 수 없습니다 [확인, S12]. ⑦ **LINE**: PayPal Premier/Business 계정이 필수입니다 [확인, S32]. ⑧ **RapidAPI**: PayPal로만 지급합니다 [확인, S25]. |

---

## 1. 비교표 ③: 판매 → 판매자 실수령 → 국내 계좌 출금

공통 가정(실수령률 계산용, [추정]·**최신 기준 확인 필요**):
- PayPal 원화 환전·출금 스프레드 **3%**(범위 2.5~4%) [확인 필요]
- Payoneer 원화 국내 계좌 출금 **2%**(최대치 가정) [확인 필요, https://www.payoneer.com/ko/about/pricing 미열람]
- Wise 1%, Stripe Express 해외지급(0.25%, S1)에 환전을 더해 1.25%, 해외 전신송금 수취 1%(건당 은행 수취수수료 약 5천~1만 원 별도) [확인 필요]
- USDC를 국내 거래소에서 원화로 바꾸는 비용 1.5%(매도 수수료, 스프레드, 원화 출금 1,000원 수준) [확인 필요]
- 실수령률 = 국내 계좌 원화 입금액 ÷ 구매자 결제액(부가세·판매세 제외) × 100. **소득세·원천징수는 제외합니다**(아래 §3 참고).

| # | 마켓 | 구분 | 등록비 | 판매 수수료 | 결제 수수료 | 정산 주기·최소 출금 | 정산 통화·수단 | 한국 거주자 지원 | 환전·송금 비용 | 원천징수·세금 메모 | 실수령률(일반) | 근거 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | **Gumroad** | 유료 거래 | 없음 | 직접 링크 10% + $0.50, Discover 유입 30% | 카드 2.9% + $0.30 별도(직접 판매) | 주 단위(통상 금요일), 최소액 [확인 필요] | 현지 은행 입금(가능 국가), 그 외 PayPal. **Payoneer·Wise는 지원하지 않음** | **부분 확인**: 한국 은행 정산 사례는 [3자] 자료뿐이고, 공식 국가 목록은 접속 차단으로 [확인 필요] | 환전 약 2%(가정) | 미국 세금 서식 제출 필요(W-8BEN) [확인 필요] | **약 77%**($10 직접), Discover 약 69% | S8 [확인·3자·교차], S9·S10 [확인], S11 [3자] |
| 2 | **Etsy(디지털)** | 유료 거래 | 리스팅 $0.20/건, 신규 상점 개설비 [확인 필요] | 거래 수수료 6.5%(배송 포함 총액 기준) | 한국 6.5% + $0.30(공식 표), 제3자 계산기는 3% + $0.25와 규제 수수료 2.27%로 **상충** | Etsy Payments 입금 주기, 최소 입금액은 국가별 [확인 필요] | **한국은 Payoneer 계정 등록 필수**. KRW 직접 입금은 지원 통화 목록에 없음 | **지원**(한국은 Payoneer 경유) | Payoneer 2%(가정) | 미국 세금 서식 [확인 필요] | **약 80%**($10) | S16 [확인·3자] |
| 3 | **Creative Market** | 유료 거래(큐레이션) | 없음(상점 승인제) | 상점·상품별로 다름(공식). 제3자 자료는 기본 50%, 일부 30~50%로 표기 | 수수료에 포함 [추정] | 월말 마감, **최소 $20** | PayPal(비미국 1%, 최대 $10). PayPal 수취 가능 국가만 | PayPal 수취가 되면 가능 [추정] | PayPal 1% + 환전 3% | 미국 세금 서식 [확인 필요] | **약 48%**(몫 50% 가정, 70%면 약 67%) | S17 [확인·3자] |
| 4 | **Envato Market / Elements** | 유료 거래 | 없음(심사제) | Market: 공식 도움말은 비독점 55%, 독점 12.5~37.5%. **2026-07-01부터 50% 단일 체계로 바뀌었다는 보도 [3자·교차]**. Elements: 구독 수익 풀 배분 | 수수료에 포함 | **최소 $50**, 월 단위 | PayPal 또는 은행 송금(Payoneer·Wise·Revolut은 "Bank Transfer"로 등록) | 지원 [확인] | PayPal 3% 또는 송금 1~2% | 미국 구매분 원천징수(W-8BEN, 조약 세율) [확인 필요] | **약 49%**(Market, 몫 50%) | S18 [확인·3자·교차] |
| 5 | **PromptBase** | 유료 거래 | 없음 | 20%(맞춤 의뢰 10%는 [3자]) | 수수료에 포함 [추정] | 잔액 **$30 이상이면 자동 지급**, Stripe 처리 3~5일 | Stripe(Express) | Stripe Express 해외지급 국가에 한국이 들어 있는지 [확인 필요]. Figma와 Polar의 Stripe 지급 국가 목록에는 한국이 있음 | 1.25%(가정) | 미국 세금 서식 [확인 필요] | **약 79%**($5) | S19 [확인], S6·S29 [3자·확인] |
| 6 | **Lemon Squeezy** | 유료 거래(MoR) | 없음 | 5% + $0.50(+해외 결제 1.5%) [3자] | 수수료에 포함 | [확인 필요] | 은행(한국 포함, 공식) 또는 PayPal. 비미국 은행 지급 1%, PayPal 3%(상한 $30) [3자] | **신규 가입 불가**: 2026-11-16 신규 판매자 접수 종료, 2027-03-31 결제 중단. 이전 대상인 Stripe Managed Payments는 한국 사업장을 지원하지 않는다는 보도 [3자] | 1%(은행) | MoR이 판매세를 대행 | (참고) 약 88%. **신규 이용 불가** | S13 [확인], S14 [3자·교차], S15 [3자] |
| 7 | **Payhip** | 유료 거래 | 무료 플랜 0원(Plus $29/월, Pro $99/월) | 무료 5%, Plus 2%, Pro 0% | PayPal·Stripe 수수료 별도. 한국 PayPal 판매 수수료(약 4.4% + 고정비)는 [확인 필요] | 결제 즉시 판매자 PayPal·Stripe로 입금 | 판매자 본인의 PayPal·Stripe 계정 | **PayPal로만 가능** [추정](한국에서는 Stripe 계정 개설 불가) | PayPal 3% | 판매자 직접 처리 | **약 85%**($10, PayPal) | S20 [확인·3자] |
| 8 | **Fiverr** | 유료 거래(의뢰) | 없음 | 판매자 20%(주문·추가 옵션·팁 포함) | 구매자가 서비스 수수료를 따로 부담 | 대금 확정까지 **14일**(우수 등급 7일). PayPal 최소 $1, Payoneer 최소 $20 | PayPal($0), Payoneer 은행 송금($1/건) | **지원**(Payoneer 원화 국내 계좌) | Payoneer 2%(가정) | 미국 세금 서식 [확인 필요] | **약 77%**($100) | S21 [확인·3자] |
| 9 | **Upwork** | 유료 거래(의뢰) | 무료. 지원권(Connects)은 유료 | 계약별 0~15% 변동(2026), 과거 10% | 수수료에 포함 | 대금 확정 후 출금. 비미국 거주자의 미국 은행 직접 출금은 $2.99(2026-09부터) [3자], Payoneer 약 $2 [3자] | 현지 은행 직접, Payoneer, PayPal 등 | 지원 [3자] | 2% + 건당 $2 | 미국 세금 서식 [확인 필요] | **약 81%**($100, 수수료 10%, Connects $5 가정) | S22 [3자·교차] |
| 10 | **크몽** | 유료 거래(국내) | 없음 | 서비스 이용료(금액 구간별 역누진) + 결제망 이용료 + 각각의 부가세. 과거 20%/12%/6% [3자], 최근 15%/8%/3%라는 블로그 [3자·미검증] | 판매 수수료에 포함. 구매자 수수료 4.5%는 별도 | 출금 신청은 매일 18시~다음날 12시, **영업일 1~2일 내 입금** | **원화·국내 계좌** | **완전 지원** | 없음 | 매월 판매 수수료 세금계산서 발급. 비사업자 개인은 3.3% 원천징수 대상일 수 있음 | **약 80%**(일반) | S23 [확인·3자], S42 [3자] |
| 11 | **숨고** | 유료 거래(리드형) | 전문가 멤버십 '성장 플랜' 월 19.9만 원(2026-11-27부터, 기존 9.99만 원) | 견적 발송 시 캐시 차감(건당 금액은 [확인 필요]). 바로결제 수수료 [확인 필요] | - | 고객이 직접 결제하는 구조가 다수 | 원화·국내 계좌 | 완전 지원 | 없음 | 숨고 비용은 필요경비 처리 가능 | **약 83%**(₩30만 건에 견적 10건 × ₩5천 가정) [추정] | S24 [3자] |
| 12 | **RapidAPI** | 유료 거래(API) | 없음 | 20%(공식 문서) | PayPal 지급 수수료는 포함되지 않음 | 월 단위, 최소 $150은 [3자·미검증] | **PayPal만** | PayPal로 가능 | PayPal 2% + 환전 3% | 미국 세금 서식 [확인 필요] | **약 76%** | S25 [확인·3자] |
| 13 | **Apify Store** | 유료 거래(Actor) | 없음 | 20% + **플랫폼 사용료(컴퓨팅) 차감** | 수수료에 포함 | 매월 11일 청구서 발행, **21~25일 지급**. PayPal·Wise 최소 $20, 그 외 $100. 본인인증(KYC) 필수 | PayPal, Wise, 은행 | 지원(PayPal·Wise) [추정] | Wise 1% | 송장 방식 | **약 74%**(사용료 5% 가정) | S26 [확인] |
| 14 | **AWS Marketplace** | 유료 거래(B2B) | 없음(판매자 등록 심사) | listing fee 3%(SaaS 비공개 오퍼, 100만 달러 미만). 한국 구매자 지역 수수료 +1%, CPPO +0.5% | 수수료에 포함 | 월 지급(지급 일정 [확인 필요]) | USD 전신송금(SWIFT), **적격 관할권 은행** | **조건부**: 비미국 판매자는 W-8, VAT/GST 등록번호, 적격 관할권 은행 필요. **한국이 적격 관할권인지 [확인 필요]** | 송금 1% + 수취수수료 | W-8BEN-E | **약 96%** | S27 [확인] |
| 15 | **Shopify App Store** | 유료 거래(앱) | 1회 $19 | **누적 총매출 100만 달러까지 0%, 초과분 15%**(2025-01-01 이후 매출 기준, 연간 초기화 없음) | 결제 처리 2.9% + 판매세 | 월 단위 지급 | Partner Dashboard 지급(PayPal 여부는 [확인 필요]) | 지원 여부 [확인 필요] | 3%(PayPal 가정) | 미국 세금 서식 | **약 94%** | S28 [확인] |
| 16 | **Figma Community** | 유료 거래 | 없음 | **15% 고정**(결제·지급 처리 포함) | 포함 | Stripe 지급 | Stripe(정산 국가에 **한국 포함**) | **제약**: 신규 유료 파일 판매자 승인 중단(공식). 플러그인은 열려 있다는 포럼 글 [3자] | 1.25%(가정) | 미국 세금 서식 | **약 84%** | S29 [확인·3자] |
| 17 | **n8n Creator Hub / Make / Zapier** | 대부분 무료 공유. 유료는 제한적 | 없음 | n8n 유료 템플릿 수익 배분은 **비공개**(인증 크리에이터만 가능, 템플릿 3개 승인 필요). n8n 제휴는 추천 매출 30%를 12개월 지급. Make/Zapier 유료 템플릿 마켓은 **미조사** | - | - | - | n8n은 가능 [추정] | - | - | 산정 불가 | S30 [확인·3자] |
| 18 | **카카오 이모티콘** | 유료 거래(국내) | 없음(제안 심사) | 앱마켓 수수료 30% 차감 후 작가·카카오 50:50으로 **작가 몫 약 35%**. 작가 30%라는 설명도 있어 **상충**. 이모티콘 플러스는 사용량 비례 배분 | 앱마켓 수수료 포함 | [확인 필요] | 원화·국내 계좌 | 완전 지원 | 없음 | 개인은 원천징수(기타소득·사업소득) [확인 필요] | **약 35%** | S31 [3자] |
| 19 | **LINE Creators Market** | 유료 거래 | 없음 | (매출 − 앱스토어 수수료 30%, 일본 Apple은 26%) × 50%로 **매출의 약 35%** | 포함 | 월말 집계, 다음 달 11~20일경 지급 | **PayPal(Premier/Business만)**. 송금 수수료 2%(상한 5,000엔). PayPal 미지원국은 가입 불가 | 가능(PayPal 비즈니스 계정 필요) | PayPal 2% + 환전 3% | 일본 원천징수·한일 조세조약 [확인 필요] | **약 33%** | S32 [확인·3자] |
| 20 | **OGQ 마켓** | 유료 거래(국내) | 없음 | **미조사** | - | - | 원화 [추정] | 지원 [추정] | 없음 | 원천징수 [확인 필요] | 산정 불가 | S33 [확인 필요] |
| 21 | **Adobe Stock** | 유료 거래(스톡) | 없음 | 작가 로열티 33%(사진·벡터), 35%(영상)는 사전지식이며 이번에 **미검증** | 포함 | 첫 판매 후 **45일 경과**와 **최소 $25**. 크레딧 1 = 1 USD | PayPal, Payoneer, Skrill | 지원 | PayPal 3% | 미국 원천징수(W-8BEN, 로열티 조약 세율) [확인 필요] | **약 32%** | S34 [확인·확인 필요] |
| 22 | **Shutterstock** | 유료 거래(스톡) | 없음 | 작가 몫 **15~40%**(6단계, 매년 1월 1일 1단계로 초기화) | 포함 | 최소 지급액은 판매자가 설정. 매월 7~15일 지급 | Payoneer, PayPal, Skrill | 지원 | 2~3% | 미국 원천징수 [확인 필요] | **약 15~39%** | S35 [확인] |
| 23 | **Freepik** | 유료 거래(구독 풀) | 없음 | 구독 순매출 풀을 다운로드 비례로 배분. 다운로드당 $0.04~0.07 [3자] | 포함 | **최소 $25 / €50**, 월 단위(청구서 승인 필요) | PayPal, Payoneer | 지원 | 2~3% | 스페인 법인 지급 [확인 필요] | 비율로 산정 불가(다운로드당 약 $0.05) | S36 [확인·3자] |
| 24 | **네이버 스마트스토어** | 유료 거래(국내) | 없음 | 판매(유입) 수수료 1~3%(유입 경로별). 개편 내용은 출처 간 **상충** | 결제 수수료 약 3.0~3.7% [3자] | 구매 확정 후 정산, 빠른정산 기능 있음 [확인 필요] | 원화·국내 계좌 | 완전 지원(통신판매업 신고, 디지털 상품 카테고리 제한 [확인 필요]) | 없음 | 부가세 10%(국내 소비자) | **약 94%** | S37 [3자] |
| 25 | **클래스101** | 유료 거래(국내) | 없음(계약제) | 계약별 정산 비율(개별판매 정책은 2026-01-01 개정). 비율 **미공개** | 외부 수수료 차감 | 정산서는 **익월 마지막 영업일** 공개. 최소 출금 **10만 원** | 원화·국내 계좌 | 완전 지원 | 없음 | **국내 개인은 원천징수 후 지급**. 세금계산서 역발행 | 산정 불가 | S38 [확인] |
| 26 | **한국데이터거래소(KDX)** | 유료 거래(B2B 데이터) | [확인 필요] | **미조사**(가격은 협의, 무료 데이터도 있음) | - | - | 원화 [추정] | 지원 [추정] | 없음 | 세금계산서 [추정] | 산정 불가 | S39 [3자·확인 필요] |
| 27 | **Virtuals ACP** | 유료 거래(에이전트 간) | 없음 | **20%**(기존 자료의 가정) | 가스비 0으로 가정 | 즉시(온체인) | **USDC on Base** → 국내 거래소 → 원화 출금 | 가능하지만, 국내 거래소의 Base 네트워크 USDC 입금 지원, 트래블룰, 개인지갑 등록은 [확인 필요] | 1.5%(가정) | USDC 수령 시점의 원화 환산액을 소득으로 인식 [확인 필요] | **약 79%** | S40(내부 자료) [확인 필요] |
| 28 | **x402(USDC)** | 직접 과금 프로토콜 | 없음 | 프로토콜 수수료 없음. Coinbase CDP facilitator는 "월 1,000건 무료, 이후 건당 $0.001"로 알려져 있으나 **미검증** | 가스는 facilitator가 부담 [확인 필요] | 즉시 | USDC on Base → 국내 거래소 | ACP와 같은 조건 | 1.5%(가정) | ACP와 같음 | **약 89%**($0.01), **약 98%**($0.10) | S41 [확인 필요] |
| 29 | **Stripe 직접 판매(SaaS)** | 직접 판매 | 한국에서는 계정 개설 불가. 미국 법인(Atlas 등) 설립비와 연간 유지비(등록대리인, 주 세금, 미국 신고) 필요 [확인 필요] | 없음 | 2.9% + $0.30, 해외 카드 +1.5%, 환전 +1%(미국 표준가, 사전지식) [확인 필요] | 일 단위 자동 지급(미국 계좌) | USD → 미국 은행 → 한국 송금 | **불가**(한국 법인·개인사업자 직접 개설 불가) | 송금 1% + 송금 수수료 | 미국 법인 세무 신고 필요 | **약 94%**($20, 고정비 제외) | S2 [확인], S3·S4·S5 [3자·교차] |
| 참고 | **Polar(MoR, Stripe Connect Express)** | 직접 판매 대안 | 없음 | 4% + $0.40(사전지식) [확인 필요] | 포함 | [확인 필요] | Stripe Express 해외지급(한국 포함) | 가능 [3자] | 1.25% | MoR이 판매세 대행 | **약 91%**($10) | S6 [3자] |

### 1-1. 실수령률 계산식 (표의 "일반" 값)

| 마켓 | 계산식(판매가 P, 달러 기준) | 결과 |
|---|---|---|
| Gumroad 직접 | (P − 0.10P − 0.50 − 0.029P − 0.30) × (1 − 0.02), P = 10 | 7.75 → 77.5% |
| Etsy | (P − 0.20 − 0.065P − 0.065P − 0.30) × 0.98, P = 10 | 8.04 → 80.4% |
| Creative Market | P × 0.50 × 0.99 × 0.97 | 48.0% |
| Envato Market | P × 0.50 × 0.97 | 48.5% |
| PromptBase | P × 0.80 × (1 − 0.0125) | 79.0% |
| Lemon Squeezy(참고) | (P − 0.05P − 0.50 − 0.015P) × 0.99, P = 10 | 87.6% |
| Payhip + PayPal | (P − 0.05P − 0.044P − 0.30) × 0.97, P = 10 | 85.0% |
| Fiverr | (P × 0.80 − 1) × 0.98, P = 100 | 77.4% |
| Upwork | (P − 0.10P − 5 − 2) × 0.98, P = 100 | 81.3% |
| 크몽 | P × (1 − 0.20) | 80.0% |
| 숨고 | (P − 10 × 5,000) / P, P = 300,000 | 83.3% |
| RapidAPI | P × 0.80 × 0.98 × 0.97 | 76.0% |
| Apify | P × (1 − 0.20 − 0.05) × 0.99 | 74.3% |
| AWS Marketplace | P × 0.97 × 0.99 | 96.0% |
| Shopify App Store | P × (1 − 0.029) × 0.97 | 94.2% |
| Figma | P × 0.85 × 0.99 | 84.2% |
| LINE | P × 0.35 × 0.98 × 0.97 | 33.3% |
| Adobe Stock | P × 0.33 × 0.97 | 32.0% |
| 스마트스토어 | P × (1 − 0.025 − 0.037) | 약 94% |
| Virtuals ACP | P × 0.80 × 0.985 | 78.8% |
| x402 | (P − 0.001) × 0.985, P = 0.01 / P = 0.10 | 88.7% / 97.5% |
| Stripe 직접 | (P − 0.029P − 0.30 − 0.015P × 0.5) × 0.99, P = 20 | 93.9% |
| Polar | (P − 0.04P − 0.40) × 0.9875, P = 10 | 90.9% |

### 1-2. 실수령률 순위 (일반 시나리오, 고정비 제외)

| 순위 | 마켓 | 실수령률 | 진입 조건 |
|---|---|---|---|
| 1 | AWS Marketplace | 약 96% | 법인, 적격 관할권 은행, W-8BEN-E 필요. 한국 적격 여부는 [확인 필요] |
| 2 | x402(단가 $0.05 이상) | 약 95~98% | 국내 거래소 출금 경로(Base USDC) 확인 필요. 단가 $0.01이면 약 89% |
| 3 | Shopify App Store | 약 94% | $19. Shopify 앱을 개발해야 함 |
| 4 | 네이버 스마트스토어 | 약 94% | 국내 사업자. 디지털 상품 판매 가능 여부 확인 필요 |
| 5 | Stripe 직접(미국 법인) | 약 94% | 미국 법인 필요. 연간 고정비와 세무 신고 부담 |
| 참고 | Polar 91%, Lemon Squeezy 88%(신규 불가), Payhip 85%, Figma 84%, Upwork 81%, Etsy 80%, 크몽 80% | | |

**한국 개인(법인 없음)이 오늘 바로 쓸 수 있는 곳만 보면** 스마트스토어(약 94%, 사업자 필요), Payhip+PayPal(약 85%), Upwork(약 81%), Etsy(약 80%), 크몽(약 80%) 순입니다 [추정].

---

## 2. 한국 거주자 지원 여부: 핵심 3개 공식 확인 결과

| 항목 | 결과 | 근거·등급 |
|---|---|---|
| **Stripe 계정(판매자 직접)** | **불가.** Stripe 한국 결제수단 문서의 "Korean 결제를 받을 수 있는 사업장 국가" 목록에 한국이 없습니다. 한국 법인·개인사업자는 직접 개설할 수 없고, 해외 법인(미국 Atlas, 싱가포르 등)이 필요합니다 | S2 [확인(공식 페이지 발췌)], S3·S4·S5 [3자·교차] |
| **Stripe Connect(수취인으로 지급받기)** | **가능성 높음 [확인 필요].** Stripe Connect 해외지급은 미국 플랫폼이 쓰는 기능이고 0.25% 수수료가 붙습니다(S1). Figma 공식 정산 국가 목록과 Polar의 Stripe Connect Express 지급 국가 목록에 한국이 들어 있습니다. 따라서 **해외 플랫폼(PromptBase·Figma·Polar 등)을 통해 한국 계좌로 지급받는 것은 가능한 것으로 판단합니다.** Stripe 공식 국가표 원문은 접속이 차단되어 직접 확인하지 못했습니다 | S1 [확인], S29 [확인], S6 [3자] |
| **Gumroad** | **부분 확인.** 공식 도움말에는 "대부분 국가는 현지 통화 은행 입금, 불가한 곳은 PayPal"이라고 되어 있고, Payoneer·Wise는 지원하지 않습니다(공식). 한국 은행 정산을 전제로 한 한국어 분석 글이 있으나 [3자], 공식 국가 목록은 직접 확인하지 못했습니다 [확인 필요]. 대체 수단인 PayPal은 한국에서 수취와 원화 출금이 가능합니다 | S9·S10 [확인], S11 [3자] |
| **Lemon Squeezy** | 공식 지원 국가 문서에는 **한국 은행 지급이 포함**되어 있습니다. 그러나 **2026-11-16 신규 판매자 접수 종료, 2027-03-31 서비스 종료**로 신규 이용은 불가능합니다. 이전 대상인 Stripe Managed Payments는 약 35~37개국만 지원하고 한국은 없다는 보도가 있습니다 | S13 [확인], S14 [3자·교차], S15 [3자] |

---

## 3. 세금·신고 일반 원칙 (**법률·세금은 최신 기준 확인 및 세무사 확인 필요**)

| 구분 | 일반 원칙 | 비고 |
|---|---|---|
| 미국 원천징수(W-8BEN) | 미국 플랫폼은 비미국인에게 W-8BEN(개인) 또는 W-8BEN-E(법인)를 받습니다. 제출하지 않으면 미국 원천소득에 최대 30%를 원천징수합니다. 한국에서 수행한 **인적용역 대가**는 미국 원천소득이 아니어서 통상 원천징수가 없습니다. **로열티(스톡·에셋·라이선스)**는 한미 조세조약상 세율(저작권 10%, 기타 15%로 알려짐)을 적용받을 수 있습니다 | [확인 필요] 조약 세율과 소득 구분은 세무사 확인 |
| 외국납부세액 | 미국에서 원천징수된 세금은 국내 종합소득세 신고 때 외국납부세액공제 대상이 될 수 있습니다 | [확인 필요] |
| 종합소득세 | 한국 거주자는 해외 플랫폼 수익도 국내 소득으로 신고합니다. 반복·계속적이면 **사업소득**, 일시적이면 기타소득으로 볼 수 있습니다 | [확인 필요] |
| 사업자등록 | 계속·반복적으로 판매하면 사업자등록 대상입니다(사업 개시일부터 20일 이내). 국내 소비자에게 판매하는 스마트스토어 등은 **통신판매업 신고**도 필요합니다 | [확인 필요] |
| 부가가치세 | 국내 소비자 대상 판매(크몽·스마트스토어 등)는 10%입니다. **국외 고객에게 공급한 용역·디지털 콘텐츠로 외화를 받으면 영세율(0%) 적용**을 검토할 수 있습니다(외화입금증명 등 증빙 필요). MoR 플랫폼(Gumroad·Lemon Squeezy·Polar·Paddle)은 구매자 국가의 VAT·판매세를 대신 징수합니다 | [확인 필요] 영세율 요건 |
| 국내 플랫폼 원천징수 | 크몽·클래스101 등은 비사업자 개인에게 지급할 때 3.3%(사업소득) 또는 8.8%(기타소득)를 원천징수할 수 있습니다. 2027년 일부 인적용역 원천징수율 인하안이 있다는 보도도 있습니다 | S42 [3자], S38 [확인] |
| 해외 송금 수취 | 해외 대금을 국내 은행으로 받을 때 은행이 수취 사유(용역대금 등)를 확인합니다 | [확인 필요] |
| 가상자산(USDC) | 판매 대가로 받은 USDC는 수령 시점의 원화 시가로 사업소득에 반영하는 것이 일반적입니다. 가상자산 양도소득 과세 시행 시점은 유예된 이력이 있으므로 [확인 필요]입니다. 거래소 원화 출금 시 트래블룰과 본인 지갑 인증이 필요합니다 | [확인 필요] |

---

## 4. 출처 목록 (데이터 기준일: 표기 없으면 "미상", 조사일 2026-12-09)

| ID | 출처 | 등급 | 기준일 |
|---|---|---|---|
| S1 | Stripe Connect cross-border payouts https://docs.stripe.com/connect/cross-border-payouts · https://docs.stripe.com/connect/connect-cross-border-payouts · 2026-02-25 신규 국가 changelog https://docs.stripe.com/changelog/clover/2026-02-25/cross-border-payouts-new-countries.md | 확인(검색 발췌) | 미상 |
| S2 | Stripe South Korean payment methods https://docs.stripe.com/payments/countries/korea | 확인(검색 발췌) | 미상 |
| S3 | inblog "한국에서도 Stripe 사용 가능?(2026)" https://inblog.ai/kr/blog/stripe-in-korea | 3자 | 2026 |
| S4 | PortOne 글로벌 결제 가이드 https://blog.portone.io/opi_globalpayment-krpg | 3자 | 미상 |
| S5 | Shopify Community "Korean Seller in Korea" https://community.shopify.com/t/korean-seller-in-korea/370369/1 | 3자 | 미상 |
| S6 | Polar supported countries https://docs.polar.sh/merchant-of-record/supported-countries | 3자(타사 공식 문서) | 미상 |
| S7 | Stripe 스테이블코인 지급 한국 추가 보도 https://www.gate.tr/en/news/detail/stripe-adds-south-korea-to-stablecoin-payout-service-countries-2371 | 3자 | 미상 |
| S8 | Gumroad's fees https://gumroad.com/help/article/66-gumroads-fees.html · Sellfy 계산기 https://sellfy.com/tools/gumroad-fee-calculator/ · Checkout Page https://checkoutpage.com/blog/gumroad-fees | 확인 / 3자·교차 | 2026 |
| S9 | Gumroad Getting paid https://gumroad.com/help/article/13-getting-paid | 확인(검색 발췌) | 미상 |
| S10 | Gumroad Payoneer https://gumroad.com/help/article/223-payoneer-and-gumroad | 확인(검색 발췌) | 미상 |
| S11 | quasa.io "Gumroad vs Lemon Squeezy: 한국 결제" https://quasa.io/ko/media/gumroad-vs-lemon-squeezy-hangug-gyeoljeneun-gibon-susuryoro-ggeutnaji-anhneunda · omidsaffari 후기 https://omidsaffari.com/ko/blog/gumroad-review-ko | 3자 | 2026-08 |
| S12 | PayPal Korea 시스템 개선 FAQ https://www.paypal.com/kr/webapps/mpp/system-enhancement-faq | 확인(검색 발췌) | 미상 |
| S13 | Lemon Squeezy Supported Countries https://docs.lemonsqueezy.com/help/getting-started/supported-countries | 확인(검색 발췌) | 미상 |
| S14 | Lemon Squeezy 종료: https://techstartups.com/2026/11/16/stripe-shuts-down-lemon-squeezy-just-two-years-after-acquisition-giving-businesses-until-march-2027-to-migrate · https://ecorpit.com/lemon-squeezy-shutting-down-stripe-managed-payments-migration-2027/ · https://checkoutpage.com/blog/lemon-squeezy-shutting-down · 공식 블로그 https://www.lemonsqueezy.com/blog/2026-update | 3자·교차(공식 블로그 본문은 미열람) | 2026-11-16 |
| S15 | devtoolpicks https://devtoolpicks.com/blog/lemon-squeezy-to-stripe-managed-payments-what-you-lose | 3자 | 2026 |
| S16 | Etsy Payments 국가 https://help.etsy.com/hc/articles/115015710408 · Payoneer https://help.etsy.com/hc/articles/16999319005207 · 정책 https://www.etsy.com/legal/etsy-payments/ · 통화 https://help.etsy.com/hc/articles/360000337767 · 계산기 https://globalfeecalculator.com/etsy-fee-south-korea/ | 확인 / 3자 | 미상 |
| S17 | Creative Market 지급 https://support.creativemarket.com/hc/en-us/articles/115004015634 · Freemius https://freemius.com/blog/creative-market-marketplace-breakdown/ | 확인 / 3자 | 미상 |
| S18 | Envato 수수료 https://help.author.envato.com/hc/en-us/articles/360000472943 · 2026-07 변경 https://peerlist.io/nicolafranchini/articles/the-end-of-envato-as-we-know-it-why-july-2026-changes-everyt · https://purethemes.net/envato-author-exclusivity-merchant-of-record · Elements 약관 https://help.elements.envato.com/hc/en-us/articles/41386026260505-Envato-Elements-Author-Terms | 확인 / 3자·교차 | 2025-09-25(Elements), 2026 |
| S19 | PromptBase 지급 https://promptbase.com/knowledge-base/payouts · https://promptbase.com/blog/payout-updates-september-2023 | 확인 | 2023-09~ |
| S20 | Payhip 수수료 https://help.payhip.com/article/102-what-are-the-fees · https://sellfy.com/blog/payhip-pricing/ | 확인 / 3자 | 2026 |
| S21 | Fiverr 출금 https://help.fiverr.com/hc/en-us/articles/360010530058-Withdrawing-your-earnings-managing-payout-methods · Payoneer https://www.payoneer.com/ko/get-paid-by-fiverr/ · Wise https://wise.com/us/blog/how-to-get-paid-on-fiverr | 확인 / 3자 | 미상 |
| S22 | Upwork 수수료 https://www.elevatepay.co/blog/upwork-freelancer-service-fee · https://www.selfemployed.com/news/upwork-direct-us-bank-withdrawal-fee-2026/ · https://uphunt.io/blog/upwork-withdrawal-fees-2026-payoneer-bank-wallet · 공식 https://www.upwork.com/resources/is-upwork-free | 3자·교차 | 2026-09 |
| S23 | 크몽 판매 수수료 정책 https://kmong.com/support/expert-center/posts/751 · 수익금 계산 https://kmong.com/support/expert-center/posts/705 · 매출 신고 https://kmong.com/support/expert-center/posts/708 · 구매 수수료 https://kmong.com/support/customer-center/posts/138 · 판매자 안내 https://kmong.com/seller/become-a-seller · 비즈한국 https://www.bizhankook.com/bk/article/19730 · wikidocs https://wikidocs.net/blog/@knarchive/26221/ | 확인 / 3자 | 2026-01(정책), 기사 미상 |
| S24 | SBS Biz 숨고 멤버십 인상 https://biz.sbs.co.kr/amp/article/20000342955 · 숨고 약관 https://soomgo.com/terms/single-match/2026-05-04 | 3자 / 확인(미열람) | 2026-10-29 |
| S25 | RapidAPI Payouts https://docs.rapidapi.com/docs/payouts-and-finance · 최소액 블로그 https://hashnode.com/posts/paypal-withdrawal-cost-api-micro-margins/6ad0f50f850bc3051bf6e2f9 | 확인 / 3자 | 미상 |
| S26 | Apify 수익화 https://docs.apify.com/platform/actors/publishing/monetize · 월 지급 https://docs.apify.com/platform/actors/publishing/monetize/monthly-payouts | 확인 | 미상 |
| S27 | AWS listing fees https://docs.aws.amazon.com/marketplace/latest/userguide/listing-fees.html · 판매자 자격 https://docs.aws.amazon.com/marketplace/latest/userguide/seller-eligibility.html · 은행 https://docs.aws.amazon.com/marketplace/latest/userguide/provide-bank-information.html · 2024-10 비미국 은행 지급 https://aws.amazon.com/about-aws/whats-new/2024/10/aws-marketplace-offers-new-currencies-non-us-bank-accounts-disbursement | 확인 | 2024-10~ |
| S28 | Shopify revenue share https://shopify.dev/docs/apps/launch/distribution/revenue-share · Partner 수익 https://help.shopify.com/en/partners/partner-program/how-to-earn | 확인 | 2025-01-01 기준 |
| S29 | Figma 판매 https://help.figma.com/hc/en-us/articles/12067637274519-About-selling-Community-resources · Stripe 활성화 https://help.figma.com/hc/en-us/articles/12730712101783 · 포럼 https://forum.figma.com/ask-the-community-7/how-do-i-actually-apply-to-sell-a-paid-plugin-support-chat-pointed-to-a-page-with-no-application-58465 | 확인 / 3자 | 2026 |
| S30 | n8n 템플릿 https://docs.n8n.io/contribute/create-templates · 제휴 https://n8n.io/affiliates · 포럼 https://community.n8n.io/t/do-people-actually-pay-for-n8n-templates-or-only-for-someone-to-set-them-up/326627 | 확인 / 3자 | 미상 |
| S31 | 인사이트 https://www.insight.co.kr/news/310172 · 주간경향 https://weekly.khan.co.kr/article/202009211643311 · 카카오 https://www.kakaocorp.com/page/detail/9609?lang=ENG | 3자(상충) | 2020~2026 |
| S32 | LINE Creators 송금 https://help2.line.me/creators/web/categoryId/20002319/3/pc?lang=en · TechCrunch https://techcrunch.com/?p=1159348 | 확인 / 3자 | 2026-01-01(Apple 일본 26%) |
| S33 | OGQ 소개 https://maily.so/tipster/posts/mvpzlppxok9 (정산 조건 미확인) | 확인 필요 | 미상 |
| S34 | Adobe Stock 지급 요건 https://helpx.adobe.com/stock/contributor/payments-earnings/payment-taxes/payment-requirements.html · 로열티 https://helpx.adobe.com/stock/contributor/payments-earnings/royalties-pricing/pricing-payment-guidelines.html (비율 미열람) | 확인 / 확인 필요 | 2026 |
| S35 | Shutterstock 지급 https://submit.shutterstock.com/help/en/articles/10617435-how-do-i-get-paid-for-my-work | 확인 | 미상 |
| S36 | Freepik 기여자 FAQ https://www.freepik.com/ai/faq/faqs-for-contributors · https://autokeyworder.com/blog/freepik-contributor-guide | 확인 / 3자 | 2026 상반기 |
| S37 | 스마트스토어 수수료 https://1point.kr/blog/business-insights/smartstore-fee/ · 네이버 보고서 https://navercorp.com/api/article/download/5a55640e-85de-45ff-b871-ba56128aebbf | 3자 / 확인(미열람) | 2026-10-14(인용 기준) |
| S38 | 클래스101 개별판매 정산 정책(26.01.01 개정) https://docs.channel.io/creator/ko/articles/%EA%B0%9C%EB%B3%84%ED%8C%90%EB%A7%A4-%ED%81%B4%EB%9E%98%EC%8A%A4-%EC%A0%95%EC%82%B0-%EC%A0%95%EC%B1%85260101-%EA%B0%9C%EC%A0%95-87294c70 · 정산·출금 https://docs.channel.io/creator/ko/articles/%EC%A0%95%EC%82%B0-%EC%9B%94%EB%A0%9B%EC%88%98%EC%9D%B5-%EC%B6%9C%EA%B8%88%EC%9D%B4-%EB%AC%B4%EC%97%87%EC%9D%B8%EA%B0%80%EC%9A%94-d2c75d3a | 확인 | 2026-01-01 |
| S39 | LG CNS KDX 데이터 등록 https://www.lg.co.kr/media/release/25481 | 3자 | 2022 |
| S40 | 내부 자료 `acp-commerce/docs/BUSINESS-PLAN-2026-12.md` §3 공통 가정, §7(ACP 수수료 20%, 가스 0은 [확인 필요]) | 내부 / 확인 필요 | 2026-12-09 |
| S41 | x402·Coinbase CDP facilitator 요금 (검색 한도 초과로 미조사) | 확인 필요 | - |
| S42 | imweb 원천세 가이드 https://imweb.me/blog?idx=500 | 3자 | 2026 |
