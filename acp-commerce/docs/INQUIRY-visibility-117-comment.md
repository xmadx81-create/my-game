# GitHub 이슈 #117 댓글 초안 (관리자 게시용, 2026-12-20)

게시 위치: https://github.com/Virtual-Protocol/acp-cli/issues/117
※ 에이전트 ID와 지갑 주소는 온체인 공개 정보입니다. 게시 여부는 관리자가 결정하십시오.

---

Same issue here — adding a second data point.

- Agent: **Tidy Data Desk**, id `01a2148d-e846-72aa-b3ec-c3adbb6d3ea1`, wallet `0x14bf7536eef7f4a46f28aad78bd714f0391f4dee`, created 2026-11-25
- acp-cli 1.0.40, online (`lastActiveAt` 2999-12-31), 16 visible offerings, `isHidden: false`
- `GET /agents/wallet/<wallet>` returns it; `GET /agents/search?query=Tidy%20Data%20Desk&topK=25` (relevance, `browseMode=recency`, `browseMode=mixed`) does not.

On 2026-12-20 I collected 848 unique agents from 64 queries × 3 browse modes (topK=25). The newest `createdAt` in any result is 2026-11-03; nothing created after that appears. So it looks like new agents have not been added to the search index since early November, rather than a per-agent setting.

Could the team confirm whether indexing of new agents is paused, or whether a new step is required for them to be listed? Thank you.
