// acp CLI 호출 안전장치 (2026-12-08 사고 재발 방지)
// 사고: 조회 목적의 `acp job list --all`이 구버전(v1) 경로에서 지갑 서명 승인 요청을 발생시킴
// 원칙: 허용 목록(allowlist)에 있는 명령·옵션만 실행. 자금 이동·서명 유발 가능 명령은 코드 경로에서 차단

const ALLOW = {
  "wallet address": [],
  "wallet balance": ["--chain-id"],
  "events listen": ["--output"],
  "events drain": ["--file", "--limit"],
  "provider set-budget": ["--job-id", "--amount", "--chain-id"],
  "provider submit": ["--job-id", "--deliverable", "--chain-id"],
  "message send": ["--job-id", "--chain-id", "--content"],
  "job list": [],
  "job history": ["--job-id", "--chain-id"],
  "browse": ["--top-k", "--sort-by", "--online", "--chain-ids", "--mode"],
  "offering list": [],
  "offering create": ["--name", "--description", "--price-type", "--price-value", "--sla-minutes", "--requirements", "--deliverable", "--no-required-funds", "--no-hidden"],
  "offering update": ["--offering-id", "--price-value", "--description", "--deliverable", "--requirements", "--sla-minutes"],
  "agent whoami": [],
  "agent update": ["--description"],
  "agent signer-policy": [],
  "email compose": ["--to", "--subject", "--body"],
};
// 위치 인자를 받는 명령 (browse "<query>")
const POSITIONAL = new Set(["browse"]);
// 어떤 경우에도 금지: 구버전 경로(서명 유발), 전체 조회, 자금 이동·트레이딩·토큰발행
const DENY_FLAGS = ["--legacy", "--all"];
const DENY_CMDS = ["trade", "wallet send-transaction", "wallet topup", "wallet sol", "agent tokenize", "client fund", "card", "compute top-up", "provider set-budget-with-fund-request"];

export class UnsafeAcpCommand extends Error {
  constructor(msg) { super(`차단된 acp 명령: ${msg}`); this.code = "UNSAFE_ACP_COMMAND"; }
}

export function assertSafeAcpArgs(args) {
  const a = args.filter((x) => x !== "--json");
  const joined = a.join(" ");
  for (const d of DENY_CMDS) if (joined === d || joined.startsWith(d + " ")) throw new UnsafeAcpCommand(`${d} (자금 이동·서명 유발 가능)`);
  for (const f of DENY_FLAGS) if (a.includes(f)) throw new UnsafeAcpCommand(`${f} 옵션 (구버전 경로 서명 승인 요청 유발)`);
  const key2 = a.slice(0, 2).join(" ");
  const key = ALLOW[key2] ? key2 : ALLOW[a[0]] && POSITIONAL.has(a[0]) ? a[0] : null;
  if (!key) throw new UnsafeAcpCommand(`허용 목록에 없음: ${a.slice(0, 2).join(" ")}`);
  const rest = a.slice(key.split(" ").length + (POSITIONAL.has(key) ? 1 : 0));
  for (const x of rest) if (x.startsWith("--") && !ALLOW[key].includes(x)) throw new UnsafeAcpCommand(`${key}: 허용되지 않은 옵션 ${x}`);
  return true;
}
