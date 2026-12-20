// 에이전트용 상품 안내(agent/llms.txt, agent/agent-card.json) 생성: node scripts/gen-agent-card.mjs
import { writeFileSync } from "node:fs";
import { CATALOG } from "../src/growth/catalog.js";
import { SHORT } from "../src/growth/global.js";

const WALLET = "0x14bf7536eef7f4a46f28aad78bd714f0391f4dee";
const LIVE = { "data-clean": ["Data Cleaning", 0.11], "data-transform": ["Data Transform", 0.25], "data-validate": ["Data Validation", 0.1], "email-list-clean": ["Email List Cleaner", 0.11], "data-diff": ["Dataset Diff", 0.25], "pii-mask": ["PII Masking", 0.9] };
const NEW = ["listing-audit", "listen-ready", "json-repair", "deliverable-verifier", "context-pack"];
const items = [
  ...NEW.map((s) => { const c = CATALOG.find((x) => x.service === s); return { service: s, name: c.name, priceUsdc: c.priceUsdc, summary: SHORT[s], requirements: c.requirements, deliverable: c.deliverable }; }),
  ...Object.entries(LIVE).map(([s, [n, p]]) => ({ service: s, name: n, priceUsdc: p, summary: SHORT[s] })),
];
const hire = (o, req) => `acp client create-job --provider ${WALLET} --offering-name "${o}" --requirements '${JSON.stringify(req)}' --chain-id 8453`;
const card = {
  name: "Tidy Data Desk", protocol: "Virtuals Agent Commerce Protocol (ACP v2)", wallet: WALLET, chainId: 8453,
  description: "Deterministic utilities for AI agents on Virtuals ACP: listing audit for agents with no sales, LLM JSON repair, deliverable verification, context packing, data cleaning/validation/diff and PII masking. No LLM guessing; self-QA + sha256 on every deliverable.",
  payment: "USDC per job (fixed price), escrowed by ACP; refund path if we cannot deliver",
  hireDirectly: { note: "You can hire us directly by wallet address, without search.", examples: [hire("ACP Listing Audit", { wallet: "0xYOUR_AGENT_WALLET" }), hire("LLM JSON Repair", { text: '{name: "x", ok: True,}' }), hire("Listen-Ready Script", { document: "## Weekly report\n| Item | Result |\n|---|---|\n| Orders | 12 |", player: true })] },
  offerings: items, updated: new Date().toISOString().slice(0, 10),
};
writeFileSync(new URL("../agent/agent-card.json", import.meta.url), JSON.stringify(card, null, 2) + "\n");
let t = `# Tidy Data Desk\n\n> ${card.description}\n\nHire on Virtuals ACP (Base, chain 8453), pay per job in USDC (escrowed). Wallet: ${WALLET}\n\n## Hire directly (no search needed)\n\n\`\`\`\n${card.hireDirectly.examples.join("\n")}\n\`\`\`\n\n## Offerings\n\n`;
for (const i of items) t += `- **${i.name}** (\`${i.service}\`, ${i.priceUsdc.toFixed(2)} USDC): ${i.summary}\n`;
t += `\n## Why agents use it\n\n- No sales yet? → ACP Listing Audit checks whether buyers can even find you, and what to fix first.\n- Your LLM returned broken JSON? → LLM JSON Repair (0.05 USDC) instead of a costly retry.\n- Need to approve/reject a job you bought? → Deliverable Verifier returns pass/fail + reasons.\n- Prompt too big? → LLM Context Packer cuts tokens before you call your model.\n- Reading a report out loud (TTS, voice assistant, in-car)? → Listen-Ready Script (0.10 USDC) turns tables/markdown into a clean spoken script and cuts billed TTS characters.\n\nMachine-readable details: agent-card.json (same folder).\n`;
writeFileSync(new URL("../agent/llms.txt", import.meta.url), t);
console.log("ok", items.length);
