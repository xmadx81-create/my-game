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

// ── 다국어(OECD 25개 언어)·음성·자연스러움 ──
import { lintScript, supportedLanguages } from "../src/services/listen.js";
import { OECD, LANGS } from "../src/services/listen-lang.js";
import { CORPUS } from "./fixtures/listen-corpus.mjs";

test("listen-ready: 25개 언어 코퍼스 자동 판별 + 자연스러움 95점 이상", () => {
  assert.equal(Object.keys(CORPUS).length, Object.keys(LANGS).length);
  for (const [lang, doc] of Object.entries(CORPUS)) {
    assert.equal(detectLang(doc), lang, `detect ${lang}`);
    const r = runListen({ document: doc }, LIMITS);
    assert.equal(r.summary.language, lang);
    assert.ok(r.naturalness.score >= 95, `${lang} score ${r.naturalness.score} ${JSON.stringify(r.naturalness.issues)}`);
    assert.doesNotMatch(r.script, /%|2026-12-14|→|~|(?<!\.)\.\.(?!\.)/, `${lang} residue`);
  }
});

test("listen-ready: 언어별 날짜·%·약어·화살표 낭독", () => {
  const de = speakInline("Am 2026-12-14 stieg der Umsatz um 15%, z. B. 0.30→0.27.", "de");
  assert.match(de, /14\. Dezember 2026/); assert.match(de, /15 Prozent/); assert.match(de, /zum Beispiel/); assert.match(de, /von 0,30 auf 0,27/);
  assert.equal(speakInline("Version 1.2.3, 1.500 Euro, Kapitel 3.1, 12.30 und 15.5%.", "de"), "Version 1.2.3, 1.500 Euro, Kapitel 3.1, 12,30 und 15,5 Prozent.");
  assert.match(speakInline("v týdnech 1~7", "cs"), /1 až 7/);
  const fr = speakInline("Le 2026-12-14, +15%, p. ex. le service.", "fr");
  assert.match(fr, /14 décembre 2026/); assert.match(fr, /15 pour cent/); assert.match(fr, /par exemple/);
  assert.match(speakInline("Satışlar %15 arttı.", "tr"), /yüzde 15/);
  const ja = speakInline("2026-12-14に15%増えました。", "ja");
  assert.match(ja, /2026年12月14日/); assert.match(ja, /15パーセント/);
  assert.match(speakInline("Price $5 & fee", "en"), /5 dollars|dollars 5|dollar/i);
});

test("listen-ready: 언어 코드 별칭·오류 코드", () => {
  assert.equal(runListen({ text: "Hei maailma. Tämä on testi.", language: "fi-FI", tts: true }, LIMITS).summary.bcp47, "fi-FI");
  assert.equal(runListen({ text: "Hei verden. Dette er en test.", language: "no", tts: true }, LIMITS).summary.language, "nb");
  assert.throws(() => runListen({ text: "hello", language: "xx", tts: true }, LIMITS), (e) => e.code === "BAD_LANGUAGE");
  assert.throws(() => runListen({ text: "hello world.", ssml: "watson" }, LIMITS), (e) => e.code === "BAD_SSML_TARGET");
  assert.throws(() => runListen({ text: "hello world.", ssml: "azure" }, LIMITS), (e) => e.code === "BAD_VOICE");
  assert.throws(() => runListen({ text: "hello world.", ssml: true, prosodyRate: "300%" }, LIMITS), (e) => e.code === "BAD_RATE");
});

test("listen-ready: SSML 대상별 출력(azure voice·prosody·제목 쉼)", () => {
  const r = runListen({ document: CORPUS.de, ssml: "azure", voice: "de-DE-KatjaNeural", prosodyRate: "95%" }, LIMITS);
  const s = r.chunks[0].ssml;
  assert.match(s, /^<speak version="1\.0" xmlns="http:\/\/www\.w3\.org\/2001\/10\/synthesis" xml:lang="de-DE"><voice name="de-DE-KatjaNeural">/);
  assert.match(s, /<prosody rate="95%">/); assert.match(s, /<break time="450ms"\/>/); assert.match(s, /<\/voice><\/speak>$/);
  const g = runListen({ document: CORPUS.en, ssml: true }, LIMITS).chunks[0].ssml;
  assert.match(g, /^<speak>/); assert.doesNotMatch(g, /<voice/);
});

test("listen-ready: 플레이어 — 음성 순위·5가지 스타일·제목 음성·rtl", () => {
  const p = runListen({ document: CORPUS.he, player: true }, LIMITS).player.data;
  assert.match(p, /dir="rtl"/); assert.match(p, /lang="he"/);
  const k = runListen({ document: CORPUS.ko, player: true }, LIMITS).player.data;
  for (const w of ["natural", "neural", "premium"]) assert.match(k, new RegExp(w, "i"));
  assert.match(k, /제목/);
});

test("listen-ready: 자연스러움 점검이 잔존 기호를 감점", () => {
  const bad = lintScript("Sales | 15% → 2026-12-14 see https://x.io e.g. this.", "en");
  assert.ok(bad.score < 90); assert.ok(bad.issues.percentSigns && bad.issues.isoDates && bad.issues.urls);
  assert.equal(lintScript("Sales grew by fifteen percent.", "en").score, 100);
});

test("listen-ready: OECD 38개국 전부 1개 이상 언어 지원", () => {
  assert.equal(Object.keys(OECD).length, 38);
  const covered = new Set(supportedLanguages().flatMap((l) => l.countries));
  for (const c of Object.keys(OECD)) assert.ok(covered.has(c), c);
});

test("listen: 리투아니아어 범위·변화는 낱말로 읽음 (2026-12-21 주간 개선)", () => {
  const r = runListen({ document: CORPUS.lt }, LIMITS);
  assert.match(r.script, /nuo 0,30 iki 0,27/);
  assert.match(r.script, /1 iki 7/);
  assert.doesNotMatch(r.script, /\d–\d/);
});

test("listen: 핀란드어 범위·변화는 숫자 격어미로 읽음 (2026-12-28 주간 개선)", async () => {
  const { fiCase } = await import("../src/services/listen-lang.js");
  const r = runListen({ document: CORPUS.fi }, LIMITS);
  assert.match(r.script, /0,30:stä 0,27:ään/);
  assert.match(r.script, /1:stä 7:ään/);
  assert.doesNotMatch(r.script, /\d–\d|\d: \p{Ll}/u);
  // 마지막 수사 기준 어미: 2 kahdesta/kahteen, 4 neljästä/neljään, 8 kahdeksasta/kahdeksaan, 12 -toista, 20 -kymmentä, 100 sata, 1000 tuhat
  assert.deepEqual(["2", "4", "8", "12", "20", "100", "1000", "0,05"].map((n) => [fiCase(n, "from"), fiCase(n, "to")]), [
    ["2:sta", "2:een"], ["4:stä", "4:ään"], ["8:sta", "8:aan"], ["12:sta", "12:een"], ["20:stä", "20:een"], ["100:sta", "100:aan"], ["1000:sta", "1000:een"], ["0,05:stä", "0,05:een"],
  ]);
  assert.equal(fiCase("2000000", "to"), null);
  // 다른 언어는 그대로: 독일어 소수 변화, 영어 시각의 쌍점
  assert.match(runListen({ document: CORPUS.de }, LIMITS).script, /von 0,30 auf 0,27/);
});
