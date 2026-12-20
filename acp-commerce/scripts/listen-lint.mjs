#!/usr/bin/env node
// Listen-Ready 주간 자연스러움 점검: 25개 언어 코퍼스를 낭독 원고로 바꾸고 언어별 점수·문제·원고를 출력한다.
// 사용: node scripts/listen-lint.mjs [--lang de] [--show] [--json]
// 주간 점검에서 점수가 낮거나 원고가 어색한 언어부터 listen-lang.js 문구/규칙을 1개 이상 개선한다.
import { CORPUS } from "../test/fixtures/listen-corpus.mjs";
import { runListen, detectLang } from "../src/services/listen.js";
import { LANGS, NOT_YET } from "../src/services/listen-lang.js";

const args = process.argv.slice(2);
const only = args.includes("--lang") ? args[args.indexOf("--lang") + 1] : null;
const rows = [];
for (const [lang, doc] of Object.entries(CORPUS)) {
  if (only && lang !== only) continue;
  const r = runListen({ document: doc }, {});
  // 휴리스틱 경고(점수 미반영): 숫자 소수점 표기, 범위 대시, 문장 끝 이중 구두점
  const warn = [];
  if (/\d\.\d/.test(r.script) && !["en", "ja", "ko", "he"].includes(lang)) warn.push("decimal-point");
  if (/\d–\d/.test(r.script)) warn.push("range-dash");
  if (/[.!?]{2}(?!\.)/.test(r.script)) warn.push("double-punct");
  rows.push({ lang, tag: LANGS[lang].tag, detected: detectLang(doc), score: r.naturalness.score, issues: r.naturalness.issues, warn, minutes: r.summary.estMinutes, script: r.script });
}
if (args.includes("--json")) { console.log(JSON.stringify(rows, null, 2)); process.exit(0); }
console.log("lang  tag     detect score warn");
for (const x of rows.sort((a, b) => a.score - b.score || b.warn.length - a.warn.length)) {
  console.log(`${x.lang.padEnd(5)} ${x.tag.padEnd(7)} ${x.detected === x.lang ? "ok    " : "✗ " + x.detected.padEnd(4)} ${String(x.score).padStart(5)} ${[...Object.keys(x.issues), ...x.warn].join(",")}`);
  if (args.includes("--show")) console.log("      " + x.script.replace(/\n+/g, " | "));
}
const avg = rows.reduce((a, x) => a + x.score, 0) / (rows.length || 1);
console.log(`\n평균 ${avg.toFixed(1)}점 · 판별 오류 ${rows.filter((x) => x.detected !== x.lang).length}개 · 경고 ${rows.filter((x) => x.warn.length).length}개 언어 · 미지원(다음 후보): ${NOT_YET.join(", ")}`);
