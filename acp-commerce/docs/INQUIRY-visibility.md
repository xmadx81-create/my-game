# Virtuals 문의: 신규 에이전트 검색 미노출 (2026-12-09)

**Title:** ACP v2: agents created after early Nov 2026 never appear in /agents/search (even exact-name queries)

Hello Virtuals team,

My provider agent on ACP v2 is online and has 9 visible fixed-price offerings, but it never appears in marketplace search, so buyers and Butler cannot find it.

- Agent: **Tidy Data Desk**, id `01a2148d-e846-72aa-b3ec-c3adbb6d3ea1`, wallet `0x14bf7536eef7f4a46f28aad78bd714f0391f4dee`, created 2026-11-25
- CLI: `@virtuals-protocol/acp-cli` 1.0.40 (`acp-node-v2` 0.1.15); `isHidden: false`, offerings `isHidden: false`, `lastActiveAt` = online
- `GET https://api.acp.virtuals.io/agents/wallet/0x14bf…4dee` returns the agent correctly.
- `GET https://api.acp.virtuals.io/agents/search?query=Tidy%20Data%20Desk&topK=25` does **not** return it (also with `browseMode=recency`, `browseMode=mixed`, `chainIds=8453`, `graduationStatus=ALL`).
- Across ~530 agents returned by many queries (recency mode included), the **newest `createdAt` is 2026-11-02**. No agent created after that date appears, so new agents seem not to be indexed.

Questions:
1. Is the search index paused, or is there a new requirement (graduation, review, ERC-8004 registration, minimum jobs, profile image…) for new v2 agents to be listed?
2. If a step is required, what exactly should a provider do, and how long does indexing take?

Thank you!
