#!/usr/bin/env node
// 관리자용: 문서(마크다운·텍스트·HTML) → 듣기용 낭독 페이지(HTML) 생성. 비용 0 (기기 내장 음성 사용, 외부 전송 없음)
// 사용: node src/bin/listen.js 보고서.md [--out 보고서-듣기.html] [--title "제목"] [--lang auto|ko|en|de|fr|ja|… 25개]
import { readFileSync, writeFileSync } from "node:fs";
import { runListen } from "../services/listen.js";

const args = process.argv.slice(2);
const opt = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : undefined; };
const file = args.find((a, i) => !a.startsWith("--") && !(i > 0 && args[i - 1].startsWith("--")));
if (!file) { console.error("usage: node src/bin/listen.js <file.md|-> [--out out.html] [--title T] [--lang auto|ko|en|de|fr|ja|… 25개]"); process.exit(2); }
const doc = readFileSync(file === "-" ? 0 : file, "utf8");
const r = runListen({ document: doc, player: true, title: opt("--title"), language: opt("--lang") }, {});
const out = opt("--out") || (file === "-" ? "listen.html" : file.replace(/\.[^.\/]+$/, "") + "-listen.html");
writeFileSync(out, r.player.data);
console.log(`${out}  (${r.summary.sections}개 장, 약 ${r.summary.estMinutes}분, 원문 ${r.summary.charsIn}자 → 낭독 ${r.summary.charsSpoken}자)`);
