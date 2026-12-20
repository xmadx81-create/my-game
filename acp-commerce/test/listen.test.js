// Listen-Ready Script 엔진 시험 (가상 보고서 문서, 실제 회사 자료 없음)
import { test } from "node:test";
import assert from "node:assert/strict";
import { runListen, speakInline, roJosa, chunkSentences, detectLang, htmlToMarkdown } from "../src/services/listen.js";
import { fulfil, resolveService } from "../src/services/index.js";
import { CATALOG } from "../src/growth/catalog.js";
import { findComparable } from "../src/core/pricing.js";

const LIMITS = { maxInputBytes: 1_000_000, maxRows: 20_000, maxDeliverableBytes: 500_000 };

const REPORT = `## 1. 결론

| 구분 | 결과 |
| --- | --- |
| 판매 | 상품 **16종** 공개 |
| 주문·매출 | 0건 / 0 USDC |

### 1-2. 가격

| 상품 | 이전 | 현재 | 비고 |
| --- | --- | --- | --- |
| Data Cleaning | 0.30 | 0.27 | 하한 유지 ✅ |

- 변경: 0.30→0.27, 기간 1\\~7일, 수수료 20%
- 흐름: open → funded → completed
- 자세한 내용은 [노션](https://www.notion.so/x) 참고 🎉

\`\`\`bash
sudo acpctl status
\`\`\`
`;

test("listen: report markdown -> speech-ready Korean script", () => {
  const r = runListen({ document: REPORT }, LIMITS);
  assert.equal(r.summary.language, "ko");
  assert.equal(r.sections[0].title, "제 1장, 결론");
  assert.equal(r.sections[1].title, "1장 2절, 가격");
  assert.match(r.script, /판매: 상품 16종 공개\./); // 2열 표 → "항목: 값." (머리행 생략)
  assert.match(r.script, /Data Cleaning: 이전 0\.30, 현재 0\.27, 비고 하한 유지 예\./); // 다열 표 → 머리글 붙여 읽기
  assert.match(r.script, /0\.30에서 0\.27로/);
  assert.match(r.script, /1에서 7일/);
  assert.match(r.script, /20 퍼센트/);
  assert.match(r.script, /open, 다음 funded, 다음 completed/);
  assert.match(r.script, /노션 참고/);
  assert.match(r.script, /코드 블록은 생략합니다\./);
  assert.doesNotMatch(r.script, /\*\*|```|https?:|\||🎉|sudo/);
  assert.equal(r.summary.tables, 2);
  assert.equal(r.summary.codeBlocksSkipped, 1);
  assert.ok(r.summary.reductionPct > 0 && r.summary.charsSpoken < r.summary.charsIn);
});

test("listen: chunks respect TTS limit at sentence boundaries, SSML escaped, player embedded", () => {
  const long = Array.from({ length: 60 }, (_, i) => `This is sentence number ${i} about R&D <results> and more words to fill.`).join(" ");
  const r = runListen({ document: `# Title\n\n${long}`, maxChunkChars: 300, ssml: true, player: true }, LIMITS);
  assert.equal(r.summary.language, "en");
  assert.ok(r.chunks.length > 5);
  for (const c of r.chunks) {
    assert.ok(c.chars <= 300);
    assert.match(c.text, /\.$/); // 문장 중간에서 자르지 않음
    assert.match(c.ssml, /^<speak>.*<\/speak>$/);
    assert.match(c.ssml, /R&amp;D &lt;results&gt;/);
  }
  assert.ok(r.player.data.startsWith("<!doctype html>"));
  assert.ok(r.player.data.includes("speechSynthesis"));
  assert.ok(!r.player.data.includes("<results>")); // 데이터 내 '<' 이스케이프
  const pieces = chunkSentences(["a".repeat(50) + ", " + "b".repeat(50)], 60);
  assert.ok(pieces.every((p) => p.join(" ").length <= 60));
});

test("listen: helpers (josa, language, html, pronunciations) and clean errors", () => {
  assert.equal(roJosa("결과"), "로");
  assert.equal(roJosa("서울"), "로");
  assert.equal(roJosa("완료됨"), "으로");
  assert.equal(roJosa("0.27"), "로");
  assert.equal(roJosa("10"), "으로");
  assert.equal(detectLang("월간 보고서 report"), "ko");
  assert.equal(detectLang("Weekly report"), "en");
  assert.match(htmlToMarkdown("<h2>Intro</h2><p>Hello &amp; welcome</p>"), /## Intro\n+Hello & welcome/);
  assert.equal(speakInline("USDC 결제", "ko", { pronunciations: { USDC: "유에스디씨" } }), "유에스디씨 결제");
  assert.equal(speakInline("2026-12-20 Q&A", "en"), "December 20, 2026 Q&A");
  assert.throws(() => runListen({}, LIMITS), (e) => e.code === "MISSING_DOCUMENT");
  assert.throws(() => runListen({ document: "x", maxChunkChars: 50 }, LIMITS), (e) => e.code === "BAD_CHUNK_SIZE");
  assert.throws(() => runListen({ document: "🎉 🎉" }, LIMITS), (e) => e.code === "NOTHING_TO_READ");
  assert.throws(() => runListen({ document: "x".repeat(100_001) }, LIMITS), (e) => e.code === "TOO_LARGE");
});

test("listen: fulfil passes self-QA, resolves from requirement shape, catalog + pricing rules", async () => {
  const out = await fulfil("job-test", "listen-ready", { document: REPORT, ssml: true, player: true }, LIMITS);
  assert.equal(out.ok, true, JSON.stringify(out.qa));
  assert.ok(out.qa.checks.some((c) => c.name === "ssml_well_formed" && c.passed));
  assert.equal(resolveService({ document: REPORT }, null, []), "listen-ready");
  assert.equal(resolveService({ text: "hello", tts: true }, null, []), "listen-ready");
  assert.equal(resolveService({ text: "{bad json" }, null, []), "json-repair"); // 기존 상품 라우팅 유지
  const c = CATALOG.find((x) => x.service === "listen-ready");
  assert.equal(c.status, "ready");
  assert.ok(c.name.length <= 20 && c.description.length <= 500 && c.slaMinutes >= 5);
  // 가격 비교: 실제 음성 생성(TTS) 상품은 비교 대상에서 제외 → 0.01 USDC 경쟁가로 끌려 내려가지 않음
  const agents = [{ walletAddress: "0x1", offerings: [{ name: "venice_tts", description: "text-to-speech audio", priceValue: 0.01 }, { name: "ssml_prep", description: "SSML script prep for TTS", priceValue: 0.2 }] }];
  assert.deepEqual(findComparable(agents, "listen-ready").map((x) => x.offering), ["ssml_prep"]);
});
