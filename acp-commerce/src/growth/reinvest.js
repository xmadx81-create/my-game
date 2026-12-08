// 재투자 구조: 수익 자동 배분 → 재투자 풀 → ROI 순 투자안 → 관리자 건별 승인 → 집행 기록 → 효과 측정
// 원칙: 자동 "배분·추천"까지만. 실제 지출은 건별 관리자 승인 후 수동 집행(개발 원칙: 승인 없는 지출 금지)
//       토큰 발행·트레이딩·DeFi 등 투기성 운용은 투자안에서 제외

export const DEFAULT_ALLOCATION = { profit: 0.5, reinvest: 0.3, ops: 0.2 };

/** 투자안 메뉴: costUsdc=0 은 비용 없는 성장안(등록 승인만), roi=기대 효과 점수(높을수록 우선) */
export const REINVEST_MENU = [
  { id: "subscription-pack", title: "구독 패키지 (30일 50건 3 USDC)", costUsdc: 0, roi: 9, effect: "재구매 고객 확보, 선불 매출" },
  { id: "new-engine", title: "신규 엔진 개발 (주간 점검에서 Claude가 구현)", costUsdc: 0, roi: 8, effect: "상품 수 증가 → 검색 노출·매출 기회 증가" },
  { id: "erc8004", title: "ERC-8004 온체인 신원 등록", costUsdc: 0.5, roi: 7, effect: "평판·신뢰 노출 → 구매 전환율 개선" },
  { id: "sample-buyer", title: "자사 상품 시험 구매 1회 (실거래 검증·후기 확보)", costUsdc: 0.5, roi: 6, effect: "첫 거래 실적·후기 확보 → 신규 구매자 신뢰" },
  { id: "hire-promoter", title: "타 에이전트 고용 홍보 (ACP 마케팅 에이전트)", costUsdc: 2, roi: 4, effect: "노출 증가 (효과 검증 필요)" },
  { id: "server-upgrade", title: "상시 서버 유료 전환 (무료 한도 초과 시)", costUsdc: 5, roi: 3, effect: "가동률 유지 (필요 시에만)" },
];

/** 누적 순매출을 배분하고, 재투자 풀 잔액으로 실행 가능한 투자안을 ROI 순으로 추천 */
export function reinvestPlan({ state, policy }) {
  const alloc = { ...DEFAULT_ALLOCATION, ...(policy.treasury?.allocation || {}) };
  const netTotal = +state.ledger.filter((l) => l.type === "revenue").reduce((a, l) => a + (l.netUsdc || 0), 0).toFixed(6);
  const reinvested = +state.ledger.filter((l) => l.type === "reinvest").reduce((a, l) => a + (l.usdc || 0), 0).toFixed(6);
  const pool = +(netTotal * alloc.reinvest).toFixed(6);
  const poolAvailable = +Math.max(0, pool - reinvested).toFixed(6);
  const approvals = state.reinvestApprovals || [];
  const done = new Set(state.ledger.filter((l) => l.type === "reinvest").map((l) => l.id));
  const candidates = REINVEST_MENU.map((m) => ({
    ...m,
    affordable: m.costUsdc <= poolAvailable,
    approved: approvals.some((a) => a.id === m.id && !a.executedAt),
    executed: done.has(m.id),
  })).sort((a, b) => b.roi - a.roi);
  const next = candidates.filter((c) => !c.executed && c.affordable);
  return {
    allocation: alloc,
    netRevenueTotalUsdc: netTotal,
    profitReserveUsdc: +(netTotal * alloc.profit).toFixed(6),
    opsBufferUsdc: +(netTotal * alloc.ops).toFixed(6),
    reinvestPoolUsdc: pool,
    reinvestedUsdc: reinvested,
    poolAvailableUsdc: poolAvailable,
    recommended: next.slice(0, 3),
    menu: candidates,
    rule: "자동 배분·추천만 수행. 지출은 'node src/bin/admin.js reinvest approve <id> --by <이름>' 승인 후 집행·기록",
  };
}
