// Listen-Ready Script: "읽는 문서"(보고서·마크다운·노션/HTML·AI 답변) → "듣는 원고"(TTS 입력용)
// - 표 → 문장, 코드·URL·이모지·마크다운 기호 제거, 날짜·범위(~)·화살표(→)·%·통화·약어를 말하듯 변환 (OECD 25개 언어)
// - 문장 경계에서 TTS API 글자 수 한도에 맞게 분할, 선택: SSML, 무료 낭독 플레이어(기기 내장 음성, TTS 요금 0)
// 규칙 기반(LLM·외부 API 호출 없음) → 원가 0, 결과 재현 가능
import { ServiceError } from "./common.js";
import { LANGS, detectLang, PLAYER_UI, OECD } from "./listen-lang.js";
export { detectLang };

const MAX_DOC_CHARS = 100_000;

/** 한국어 조사 로/으로 (받침 없음·ㄹ받침 → 로) */
export function roJosa(word) {
  const ch = String(word).trim().slice(-1);
  const code = ch.charCodeAt(0);
  if (code >= 0xac00 && code <= 0xd7a3) { const j = (code - 0xac00) % 28; return j === 0 || j === 8 ? "로" : "으로"; }
  if (/[0-9]/.test(ch)) return /[036]/.test(ch) ? "으로" : "로"; // 영·삼·육(받침) → 으로, 10·100 등 0끝도 으로
  if (ch === "%") return "로";
  return /[mnbkpt]/i.test(ch) ? "으로" : "로";
}

function decodeEntities(s) {
  return s.replace(/&nbsp;/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&#(\d+);/g, (m, n) => String.fromCodePoint(+n)).replace(/&amp;/g, "&");
}

/** HTML(노션·웹 페이지 등) → 마크다운 근사 */
export function htmlToMarkdown(s) {
  if (!/<\/?(p|div|h[1-6]|table|tr|td|th|li|ul|ol|br|span|b|strong|em|i|code|pre|page|a)\b[^>]*>/i.test(s)) return s;
  return decodeEntities(
    s.replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, "")
      .replace(/<pre\b[^>]*>([\s\S]*?)<\/pre>/gi, (m, c) => `\n\`\`\`\n${c.replace(/<\/?[a-zA-Z][^>]*>/g, "")}\n\`\`\`\n`)
      .replace(/<h([1-6])\b[^>]*>/gi, (m, l) => `\n${"#".repeat(+l)} `).replace(/<\/h[1-6]>/gi, "\n")
      .replace(/<br\s*\/?>/gi, "\n").replace(/<li\b[^>]*>/gi, "\n- ").replace(/<tr\b[^>]*>/gi, "\n").replace(/<t[dh]\b[^>]*>/gi, "| ")
      .replace(/<\/(p|div|li|tr|table|ul|ol|blockquote|page)>/gi, "\n")
      .replace(/<\/?[a-zA-Z][^>]*>/g, "")
  );
}

function splitRow(line) {
  let t = line.trim();
  if (t.startsWith("|")) t = t.slice(1);
  if (t.endsWith("|") && !t.endsWith("\\|")) t = t.slice(0, -1);
  return t.split(/(?<!\\)\|/).map((c) => c.trim());
}

/** 마크다운 → 블록 (heading / para / list / table / code / hr) */
export function parseBlocks(md) {
  const lines = md.replace(/\r\n?/g, "\n").split("\n");
  const blocks = [];
  let para = [];
  const flush = () => { if (para.length) { blocks.push({ type: "para", text: para.join(" ") }); para = []; } };
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const fence = line.match(/^\s*(```|~~~)/);
    if (fence) {
      flush();
      const body = [];
      for (i++; i < lines.length && !lines[i].trim().startsWith(fence[1]); i++) body.push(lines[i]);
      blocks.push({ type: "code", text: body.join("\n") });
      continue;
    }
    if (/^\s*\|/.test(line)) {
      flush();
      const rows = [];
      let hasSep = false;
      for (; i < lines.length && /^\s*\|/.test(lines[i]); i++) {
        if (/^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(lines[i])) { hasSep = true; continue; }
        rows.push(splitRow(lines[i]));
      }
      i--;
      blocks.push({ type: "table", rows, hasHeader: hasSep || rows.length > 1 });
      continue;
    }
    const h = line.match(/^\s*(#{1,6})\s+(.*)$/);
    if (h) { flush(); blocks.push({ type: "heading", level: h[1].length, text: h[2].replace(/\s*#+\s*$/, "") }); continue; }
    if (/^\s*(-{3,}|\*{3,}|_{3,})\s*$/.test(line)) { flush(); blocks.push({ type: "hr" }); continue; }
    const li = line.match(/^\s*(?:[-*+•▪◦▶■□◆]|\d+[.)])\s+(.*)$/);
    if (li) { flush(); blocks.push({ type: "list", text: li[1] }); continue; }
    if (!line.trim()) { flush(); continue; }
    para.push(line.replace(/^\s*>\s?/, "").trim());
  }
  flush();
  return blocks;
}

function host(u) { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return ""; } }

const reEsc = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** 인라인 정리: 마크다운 기호 제거 + 말하기 변환 (언어 팩 기반) */
export function speakInline(s, lang, opts = {}, stats = { urls: 0, images: 0, emoji: 0 }) {
  const L = LANGS[lang];
  let t = String(s);
  t = t.replace(/!\[([^\]]*)\]\([^)]*\)/g, (m, alt) => { stats.images++; return alt; });
  t = t.replace(/\[([^\]]+)\]\(([^)\s]+)[^)]*\)/g, "$1");
  t = t.replace(/<?(https?:\/\/[^\s<>)\]]+)>?/g, (m, u) => { stats.urls++; return opts.urls === "skip" ? "" : `${host(u)} ${L.link}`.trim(); });
  t = t.replace(/`([^`]+)`/g, "$1");
  t = t.replace(/(\*\*|__)(.+?)\1/g, "$2").replace(/(^|[^\w*])[*_]([^*_\s][^*_]*?)[*_](?=[^\w*]|$)/g, "$1$2").replace(/~~(.+?)~~/g, "$1");
  t = t.replace(/\\([\\`*_{}\[\]()#+\-.!~|>])/g, "$1");
  for (const [from, to] of Object.entries(opts.pronunciations || {})) {
    if (!from) continue;
    t = t.replace(new RegExp(/^\w/.test(from) ? `\\b${reEsc(from)}\\b` : reEsc(from), "g"), String(to));
  }
  // 약어 풀어 읽기 (문장 끝 약어는 마침표 유지 → 문장 경계 보존)
  for (const [ab, v] of Object.entries(L.abbr)) {
    const [full, canEnd] = Array.isArray(v) ? v : [v, false];
    t = t.replace(new RegExp(`(?<![\\p{L}])${reEsc(ab)}`, "gu"), (m, off, str) => full + (canEnd && (/^\s+\p{Lu}/u.test(str.slice(off + m.length)) || off + m.length === str.length) ? "." : ""));
  }
  t = t.replace(/\b(\d{4})-(\d{2})-(\d{2})\b/g, (m, y, mo, d) => (+mo >= 1 && +mo <= 12 && +d >= 1 && +d <= 31 ? L.date(+y, +mo, +d) : m));
  // 소수점 쉼표 언어: 0.5 / 12.30 → 0,5 / 12,30 (1.500 같은 천 단위·1.2.3 버전 번호는 그대로)
  if (L.dec === ",") t = t.replace(/(?<![\d.\p{L}])(0\.\d+|\d+\.\d{2}|\d+\.\d(?=\s*%))(?![\d.]*\d)/gu, (m) => m.replace(".", ","));
  if (L.cur) {
    const glue = L.curGlue ?? " ";
    t = t.replace(/([$€£¥₩])\s?(\d[\d.,]*)/g, (m, c, n) => `${n}${glue}${L.cur[c]}`).replace(/(\d[\d.,]*)\s?([€£¥₩])/g, (m, n, c) => `${n}${glue}${L.cur[c]}`);
  }
  t = t.replace(/[✅✔☑]\uFE0F?/g, ` ${L.yes} `).replace(/[❌✖]\uFE0F?/g, ` ${L.no} `).replace(/⏸\uFE0F?/g, ` ${L.hold} `).replace(/⚠\uFE0F?/g, ` ${L.warn} `);
  t = t.replace(/[①-⑳]/g, (c) => L.circled(c.charCodeAt(0) - 0x245f)).replace(/※\s*/g, L.note);
  t = t.replace(/\p{Extended_Pictographic}\uFE0F?/gu, () => { stats.emoji++; return " "; });
  // 화살표: 연쇄(A→B→C)는 "다음", 단일(값 변화)은 언어별 "A에서 B로 / from A to B"
  const ARROW = "(?:→|->|=>|⇒|⟶)";
  if ((t.match(new RegExp(ARROW, "g")) || []).length >= 2) t = t.replace(new RegExp(`\\s*${ARROW}\\s*`, "g"), L.then);
  t = t.replace(new RegExp(`(\\S+)\\s*${ARROW}\\s*(\\d[\\d.,]*\\d|[^\\s,;:)]+)`, "g"), (m, a, b) => {
    if (lang === "ko") return /^([\d.,]+%?|[A-Za-z0-9_.\-]+)$/.test(b) ? `${a}에서 ${b}${roJosa(b)}` : `${a}${L.so}${b}`;
    return L.arrow(a, b);
  });
  t = t.replace(new RegExp(`\\s*${ARROW}\\s*`, "g"), L.so);
  if (L.range2) t = t.replace(/(\d[\d.,]*\d|\d)\s*~\s*(\d[\d.,]*\d|\d)/g, (m, a, b) => L.range2(a, b) ?? m);
  t = t.replace(/(\d[\d.,]*)\s*~\s*(?=\d)/g, (m, a) => L.range(a)).replace(/(\S)\s*~\s*(?=\S)/g, (m, a) => L.range(a));
  t = t.replace(/(\d[\d.,]*)\s*%/g, (m, n) => L.pct(n)).replace(/%\s?(\d[\d.,]*)/g, (m, n) => L.pct(n)).replace(/±\s*/g, L.pm).replace(/\s*×\s*/g, L.times);
  t = t.replace(/\s+&\s+/g, L.and).replace(/#(\d+)/g, (m, n) => L.hash(n));
  t = t.replace(/([\p{L}\p{N})])\s*·\s*(?=[\p{L}\p{N}(])/gu, "$1, ");
  t = t.replace(/(\p{L})_(?=\p{L})/gu, "$1 "); // snake_case → 띄어 읽기
  t = t.replace(/(\p{L})\/(?=\p{L})/gu, "$1 ").replace(/\s+\/\s+/g, ", ");
  t = t.replace(/[|]/g, ", ").replace(/[•▪◦▶■□◆★☆]/g, " ").replace(/[*_`#]{2,}/g, " ");
  t = t.replace(/\s+/g, " ").replace(/\s+([,.!?:;。、])/g, "$1").replace(/([,;]|(?<!\d):)(?=[^\s\d])/g, "$1 ").replace(/,\s*,/g, ",").replace(/\(\s*\)/g, "").replace(/(?<!\.)\.\.(?!\.)/g, ".").trim();
  return t;
}

const endSentence = (s, lang = "en") => (!s ? s : /[.!?。…:！？]$/.test(s) ? s : `${s}${LANGS[lang]?.end || "."}`);

function tableToSentences(rows, hasHeader, lang, opts, stats) {
  const L = LANGS[lang];
  const clean = rows.map((r) => r.map((c) => speakInline(c, lang, opts, stats)));
  const header = hasHeader ? clean[0] : null;
  const body = hasHeader ? clean.slice(1) : clean;
  const max = opts.maxTableRows;
  const out = [];
  if (body.length > 3) out.push(L.tableIntro(body.length));
  if (body.length > max) { out.push(L.tableCut(max, body.length)); stats.tableRowsSkipped += body.length - max; }
  const isShort = (c) => c.length <= 14 && !/[,.]/.test(c.replace(/\d[.,]\d/g, ""));
  const compact = body.slice(0, max).every((r) => r.slice(1).every((c) => !c || /^[-–—]+$/.test(c) || isShort(c.replace(/[.]$/, ""))));
  for (const r of body.slice(0, max)) {
    stats.tableRowsRead++;
    const cells = r.map((c) => (/^[-–—]+$/.test(c) ? "" : c.replace(/[.]$/, "")));
    if (cells.length <= 2 || !header) { const s = cells.filter(Boolean).join(": "); if (s) out.push(endSentence(s, lang)); continue; }
    const h = (i) => (header[i] || "").replace(/[.]$/, "");
    const rest = cells.map((c, i) => [i, c]).slice(1).filter(([, c]) => c);
    if (compact) {
      // 짧은 값(숫자 등): "행: 열 값, 열 값."
      const s = [cells[0], rest.map(([i, c]) => (h(i) ? `${h(i)} ${c}` : c)).join(", ")].filter(Boolean).join(": ");
      if (s) out.push(endSentence(s, lang));
    } else {
      // 긴 값: 행 이름 다음에 "열: 값." 문장으로 끊어 읽기 (열 이름과 값이 붙어 들리지 않도록)
      if (cells[0]) out.push(endSentence(cells[0], lang));
      for (const [i, c] of rest) out.push(endSentence(h(i) ? `${h(i)}: ${c}` : c, lang));
    }
  }
  return out;
}

function headingText(text, lang, opts, stats) {
  const L = LANGS[lang];
  const t = speakInline(text, lang, opts, stats);
  const m = t.match(/^(\d+(?:[-.]\d+)*)\.?\s+(.+)$/);
  return m ? L.section(m[1].split(/[-.]/), m[2]) : t;
}

export function splitSentences(text) {
  return text.split(/(?<=[.!?…])\s+|(?<=[。！？])\s*/).map((s) => s.trim()).filter(Boolean);
}

/** 문장 경계 우선 분할 (긴 문장은 쉼표 → 공백 → 강제 절단) */
export function chunkSentences(sentences, maxChars) {
  const pieces = [];
  for (const s of sentences) {
    if (s.length <= maxChars) { pieces.push(s); continue; }
    let buf = "";
    for (const w of s.split(/(?<=[,;:、])\s*|\s+/)) {
      if (!w) continue;
      if (w.length > maxChars) { if (buf) pieces.push(buf); buf = ""; for (let i = 0; i < w.length; i += maxChars) pieces.push(w.slice(i, i + maxChars)); continue; }
      if (buf && buf.length + 1 + w.length > maxChars) { pieces.push(buf); buf = w; } else buf = buf ? `${buf} ${w}` : w;
    }
    if (buf) pieces.push(buf);
  }
  const chunks = [];
  let cur = [];
  let len = 0;
  for (const p of pieces) {
    if (cur.length && len + 1 + p.length > maxChars) { chunks.push(cur); cur = []; len = 0; }
    cur.push(p);
    len += (cur.length > 1 ? 1 : 0) + p.length;
  }
  if (cur.length) chunks.push(cur);
  return chunks;
}

/** 낭독 시간 추정 (1.0배속): 한국어·일본어는 글자/초, 그 외는 단어/초 */
export function estimateSeconds(text, lang) {
  const L = LANGS[lang] || LANGS.en;
  if (L.cps) return Math.round(text.replace(/\s/g, "").length / L.cps);
  return Math.round(text.split(/\s+/).filter(Boolean).length / L.wps);
}

/** 자연스러움 점검: 기호 잔존·긴 문장·미변환 날짜/약어 등 → 0~100점 (주간 개선 지표) */
export function lintScript(script, lang) {
  const L = LANGS[lang] || LANGS.en;
  const count = (re) => (script.match(re) || []).length;
  const longLimit = L.cps ? 140 : 260;
  const sentences = splitSentences(script.replace(/\n+/g, " "));
  const issues = {
    residualSymbols: count(/[|*#_`<>{}\[\]^→~\\]/g),
    urls: count(/https?:|www\./g),
    isoDates: count(/\b\d{4}-\d{2}-\d{2}\b/g),
    percentSigns: count(/%/g),
    longSentences: sentences.filter((x) => x.length > longLimit).length,
    unexpandedAbbr: Object.keys(L.abbr).reduce((a, ab) => a + count(new RegExp(`(?<![\\p{L}])${reEsc(ab)}`, "gu")), 0),
  };
  const W = { residualSymbols: 3, urls: 5, isoDates: 3, percentSigns: 2, longSentences: 2, unexpandedAbbr: 2 };
  const penalty = Object.entries(issues).reduce((a, [k, v]) => a + W[k] * v, 0);
  return { score: Math.max(0, 100 - penalty), issues: Object.fromEntries(Object.entries(issues).filter(([, v]) => v)), longSentenceLimit: longLimit };
}

const xmlEsc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export const SSML_TARGETS = ["generic", "google", "polly", "azure"];
/** SSML: 문장 <s>, 제목 뒤 짧은 쉼, 장 시작 쉼. azure는 <voice> 필수, rate는 <prosody> */
export function toSsml(sentences, { sectionStart = false, headingFirst = false, target = "generic", tag = "en-US", voice = null, rate = null } = {}) {
  let body = sentences.map((x, i) => `<s>${xmlEsc(x)}</s>${i === 0 && headingFirst ? '<break time="450ms"/>' : ""}`).join("");
  body = `${sectionStart ? '<break time="700ms"/>' : ""}<p>${body}</p>`;
  if (rate) body = `<prosody rate="${rate}">${body}</prosody>`;
  if (target === "azure") return `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="${tag}"><voice name="${xmlEsc(voice)}">${body}</voice></speak>`;
  return `<speak>${body}</speak>`;
}

/** 무료 낭독 플레이어: 브라우저 내장 음성(Web Speech API) → TTS 요금 없음, 서버 전송 없음
 *  - 기기 음성 자동 추천(자연스러운 신경망·프리미엄 음성 우선), 낭독 스타일 5종, 제목은 다른 목소리, 장·제목 뒤 자연스러운 쉼 */
export function buildPlayer({ title, lang, sections, minutes = null }) {
  const L = LANGS[lang];
  const K = PLAYER_UI[L.ui] || PLAYER_UI.en;
  const data = JSON.stringify({ title, lang, tag: L.tag, minutes, K, sections: sections.map((s) => ({ t: s.title, h: s.level > 0, s: s.sentences })) }).replace(/</g, "\\u003c");
  return `<!doctype html><html lang="${lang}" dir="${L.dir || "ltr"}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${xmlEsc(title)}</title><style>
:root{color-scheme:light dark;--bg:light-dark(#fff,#0d1a17);--fg:light-dark(#10201c,#e8f0ec);--mut:light-dark(#55635f,#9fb0aa);--g:#00463c;--lime:#e6f5c8;--card:light-dark(#f2f7f4,#14241f)}
:root[data-theme=light]{color-scheme:light}:root[data-theme=dark]{color-scheme:dark}
*{box-sizing:border-box;min-width:0}body{margin:0 auto;padding:16px;background:var(--bg);color:var(--fg);font:17px/1.55 system-ui,sans-serif;max-width:760px}
h1{font-size:22px;margin:4px 0}.mut{color:var(--mut);font-size:14px}.ctl{display:grid;grid-template-columns:1fr 1.4fr 1fr;gap:10px;margin:14px 0}
button,select{font:600 17px system-ui,sans-serif;border:0;border-radius:14px;background:var(--card);color:var(--fg);min-height:44px;cursor:pointer}
.ctl button{min-height:72px;font-size:19px}#play{background:var(--g);color:var(--lime)}button:focus-visible,select:focus-visible{outline:3px solid var(--g);outline-offset:2px}
.row{display:flex;gap:8px;align-items:center;margin:8px 0;flex-wrap:wrap}.row button{padding:0 12px;font-size:15px}.row button[aria-pressed=true]{background:var(--g);color:var(--lime)}
select{flex:1 1 220px;font-size:16px;padding:0 10px;max-width:100%}#now{background:var(--card);border-radius:12px;padding:14px;min-height:3.5em;font-size:19px}
ol{padding-inline-start:22px}li{padding:8px 0;cursor:pointer}li.on{font-weight:700;color:var(--g)}@media(prefers-color-scheme:dark){li.on{color:var(--lime)}}
</style></head><body><h1 id="t"></h1><div class="mut" id="meta"></div><p class="mut" id="safe"></p>
<div class="ctl"><button id="prev"></button><button id="play"></button><button id="next"></button></div>
<div class="mut" id="stl"></div><div class="row" id="styles" role="group"></div>
<div class="row"><select id="voice" aria-label="voice"></select></div>
<div class="row"><label><input type="checkbox" id="dual"> <span id="dl"></span></label></div>
<div class="row"><label><span id="spl"></span> <input id="rate" type="range" min="0.6" max="2" step="0.05" value="1"> <span id="rv">1.00</span>x</label></div>
<div id="now"></div><ol id="toc"></ol>
<script type="application/json" id="data">${data}</script><script>
{const D=JSON.parse(document.getElementById('data').textContent),K=D.K,S=window.speechSynthesis,Q=[],st=[];
D.sections.forEach((c,i)=>{st.push(Q.length);c.s.forEach((t,k)=>Q.push({c:i,k,t,h:c.h&&k===0}))});
const $=(id)=>document.getElementById(id);const key='lr:'+D.title;let pos=0,on=false,rate=1,pitch=1,voices=[],cur=null;
try{pos=Math.min(Q.length-1,+localStorage.getItem(key)||0)}catch(e){}
$('t').textContent=D.title;$('meta').textContent=D.sections.length+K.sections+(D.minutes!=null?' · '+D.minutes+' '+K.min:'');$('safe').textContent=K.safety;
$('prev').textContent='⏮ '+K.prev;$('next').textContent=K.next+' ⏭';$('stl').textContent=K.style;$('dl').textContent=K.second;$('spl').textContent=K.speed;
const STY=[[1,1],[0.9,0.95],[1.1,1],[0.95,1.05],[1.35,1]];
$('styles').innerHTML=K.styles.map((n,i)=>'<button data-i="'+i+'" aria-pressed="'+(i===0)+'"></button>').join('');
[...$('styles').children].forEach((b,i)=>{b.textContent=K.styles[i];b.onclick=()=>{[rate,pitch]=STY[i];$('rate').value=rate;$('rv').textContent=rate.toFixed(2);[...$('styles').children].forEach(x=>x.setAttribute('aria-pressed',String(x===b)));if(on)restart()}});
const rank=(v)=>(/natural|neural|premium|enhanced|wavenet|online/i.test(v.name)?4:0)+(/google|siri|microsoft|samsung/i.test(v.name)?1:0)+(v.lang.toLowerCase()===D.tag.toLowerCase()?1:0);
function loadV(){if(!S)return;const all=S.getVoices();voices=all.filter(v=>(v.lang||'').toLowerCase().replace('_','-').startsWith(D.lang));if(D.lang==='nb'&&!voices.length)voices=all.filter(v=>/^(no|nn)/i.test(v.lang||''));
voices.sort((a,b)=>rank(b)-rank(a));$('voice').innerHTML='';voices.forEach((v,i)=>{const o=document.createElement('option');o.value=i;o.textContent=(i===0||rank(v)>=4?'★ ':'')+v.name+' ('+v.lang+')';$('voice').appendChild(o)});
$('now').textContent=voices.length?(Q[pos]?Q[pos].t:''):K.nov;$('dual').disabled=voices.length<2}
if(S){loadV();S.onvoiceschanged=loadV}else $('now').textContent=K.nov;
function mark(){const q=Q[pos];[...$('toc').children].forEach((li,i)=>li.className=i===q.c?'on':'');$('now').textContent=q.t;try{localStorage.setItem(key,pos)}catch(e){}}
D.sections.forEach((c,i)=>{const li=document.createElement('li');li.textContent=c.t;li.onclick=()=>go(st[i]);$('toc').appendChild(li)});
function speak(){if(!on||!S)return;if(pos>=Q.length){on=false;pos=0;ui();mark();return}mark();const q=Q[pos],u=new SpeechSynthesisUtterance(q.t);u.lang=D.tag;u.rate=rate;u.pitch=pitch;
const vi=+$('voice').value||0;const v=(q.h&&$('dual').checked&&voices.length>1)?voices[(vi+1)%voices.length]:voices[vi];if(v)u.voice=v;cur=u;
u.onend=()=>{if(!on||u!==cur)return;const nx=Q[pos+1];const gap=q.h?450:(nx&&nx.k===0?750:60);pos++;setTimeout(speak,gap/rate)};
u.onerror=(e)=>{if(on&&u===cur&&e.error!=='interrupted'&&e.error!=='canceled'){pos++;setTimeout(speak,60)}};S.speak(u)}
function restart(){cur=null;if(S)S.cancel();setTimeout(speak,80)}
function ui(){$('play').textContent=on?'⏸ '+K.pause:'▶ '+K.play}
function go(p){pos=Math.max(0,Math.min(Q.length-1,p));mark();if(on)restart()}
$('play').onclick=()=>{if(!S)return;on=!on;ui();if(on)restart();else{cur=null;S.cancel()}};
$('next').onclick=()=>go(st[Math.min(Q[pos].c+1,st.length-1)]);$('prev').onclick=()=>{const q=Q[pos];go(st[q.k>0?q.c:Math.max(q.c-1,0)])};
$('rate').oninput=function(){rate=+this.value;$('rv').textContent=rate.toFixed(2)};$('voice').onchange=()=>{if(on)restart()};ui();mark();}
</script></body></html>`;
}

/** 지원 언어 목록 (구매 에이전트·안내문용) */
export function supportedLanguages() {
  return Object.entries(LANGS).map(([code, l]) => ({ code, bcp47: l.tag, name: l.name, countries: Object.entries(OECD).filter(([, ls]) => ls.includes(code)).map(([c]) => c) }));
}

/**
 * 요구사항: { document | text: string, language?: "auto"|<25개 코드>, maxChunkChars?: 200~5000 (기본 1500),
 *   ssml?: bool|"generic"|"google"|"polly"|"azure", voice?: string(azure 필수), prosodyRate?: "slow"|"medium"|"fast"|"90%"..,
 *   player?: bool, title?: string, options?: { code: "skip"|"read", urls: "domain"|"skip", maxTableRows, pronunciations: {from: to} } }
 */
export function runListen(req, limits = {}) {
  const raw = typeof req?.document === "string" ? req.document : typeof req?.text === "string" ? req.text : null;
  if (raw === null || !raw.trim()) throw new ServiceError("MISSING_DOCUMENT", "Provide the document as a string in 'document' (markdown, plain text or HTML).");
  if (raw.length > MAX_DOC_CHARS) throw new ServiceError("TOO_LARGE", `Document too long (${raw.length} chars, max ${MAX_DOC_CHARS}). Split it into parts.`);
  const reqLang = typeof req.language === "string" ? req.language.toLowerCase().split(/[-_]/)[0].replace(/^no$/, "nb") : "auto";
  const lang = reqLang !== "auto" ? reqLang : detectLang(raw);
  if (!LANGS[lang]) throw new ServiceError("BAD_LANGUAGE", `language must be auto or one of: ${Object.keys(LANGS).join(", ")}`);
  const maxChunkChars = req.maxChunkChars === undefined ? 1500 : Number(req.maxChunkChars);
  if (!Number.isInteger(maxChunkChars) || maxChunkChars < 200 || maxChunkChars > 5000) throw new ServiceError("BAD_CHUNK_SIZE", "maxChunkChars must be an integer between 200 and 5000");
  const ssmlTarget = req.ssml === true ? "generic" : typeof req.ssml === "string" ? req.ssml : null;
  if (ssmlTarget && !SSML_TARGETS.includes(ssmlTarget)) throw new ServiceError("BAD_SSML_TARGET", `ssml must be true or one of: ${SSML_TARGETS.join(", ")}`);
  const voice = typeof req.voice === "string" ? req.voice.trim() : null;
  if (voice && !/^[A-Za-z0-9_.:()\- ]{2,100}$/.test(voice)) throw new ServiceError("BAD_VOICE", "voice must be a provider voice name (letters, digits, - _ . :)");
  if (ssmlTarget === "azure" && !voice) throw new ServiceError("BAD_VOICE", "ssml 'azure' needs a voice name, e.g. one of your Azure neural voices for this language");
  const prosodyRate = req.prosodyRate === undefined ? null : String(req.prosodyRate);
  if (prosodyRate && !/^(x-slow|slow|medium|fast|x-fast|[5-9]\d%|1\d\d%|200%)$/.test(prosodyRate)) throw new ServiceError("BAD_RATE", "prosodyRate must be x-slow|slow|medium|fast|x-fast or 50%-200%");
  const o = req.options || {};
  const opts = { code: o.code === "read" ? "read" : "skip", urls: o.urls === "skip" ? "skip" : "domain", maxTableRows: Math.max(1, Math.min(200, Number(o.maxTableRows) || 30)), pronunciations: o.pronunciations && typeof o.pronunciations === "object" ? o.pronunciations : {} };
  const L = LANGS[lang];
  const stats = { urls: 0, images: 0, emoji: 0, tables: 0, tableRowsRead: 0, tableRowsSkipped: 0, codeBlocksSkipped: 0 };

  const blocks = parseBlocks(htmlToMarkdown(raw));
  const sections = [];
  let cur = null;
  const ensure = () => (cur ??= (sections.push({ title: L.untitled, level: 0, lines: [] }), sections[sections.length - 1]));
  for (const b of blocks) {
    if (b.type === "heading") {
      const title = headingText(b.text, lang, opts, stats);
      if (!title) continue;
      cur = { title, level: b.level, lines: [endSentence(title, lang)] };
      sections.push(cur);
    } else if (b.type === "table") { stats.tables++; ensure().lines.push(...tableToSentences(b.rows, b.hasHeader, lang, opts, stats)); }
    else if (b.type === "code") {
      if (opts.code === "read") ensure().lines.push(...b.text.split("\n").map((l) => endSentence(speakInline(l, lang, opts, stats), lang)).filter((l) => l.length > 1));
      else { stats.codeBlocksSkipped++; ensure().lines.push(L.code); }
    } else if (b.type === "para" || b.type === "list") { const s = endSentence(speakInline(b.text, lang, opts, stats), lang); if (s && s !== "." && s !== "。") ensure().lines.push(s); }
  }
  const outSections = sections.map((s) => ({ title: s.title, level: s.level, sentences: splitSentences(s.lines.join(" ")) })).filter((s) => s.sentences.length);
  if (!outSections.length) throw new ServiceError("NOTHING_TO_READ", "No readable text after removing markup/code.");
  if (outSections[0].title === L.untitled && typeof req.title === "string" && req.title.trim()) outSections[0].title = req.title.trim();

  const chunks = [];
  for (const [si, s] of outSections.entries()) {
    chunkSentences(s.sentences, maxChunkChars).forEach((sent, k) => {
      const text = sent.join(" ");
      chunks.push({ i: chunks.length, section: si, sectionTitle: s.title, chars: text.length, estSeconds: estimateSeconds(text, lang), text,
        ...(ssmlTarget ? { ssml: toSsml(sent, { sectionStart: k === 0 && si > 0, headingFirst: k === 0 && s.level > 0, target: ssmlTarget, tag: L.tag, voice, rate: prosodyRate }) } : {}) });
    });
  }
  const script = outSections.map((s) => s.sentences.join(" ")).join("\n\n");
  const estSeconds = estimateSeconds(script, lang);
  const title = (typeof req.title === "string" && req.title.trim()) || outSections.find((s) => s.level > 0)?.title || outSections[0].title;
  const naturalness = lintScript(script, lang);
  const result = {
    notes: [
      lang === "ko" ? "듣기용 원고입니다. 각 chunk를 순서대로 TTS에 넣으면 됩니다(문장 경계에서 분할)." : "Speech-ready script. Send chunks to your TTS in order (split at sentence boundaries).",
      `Language: ${L.name} (${L.tag}). Use a voice for ${L.tag}; neural/natural voices sound best.`,
      ...(ssmlTarget ? [`SSML target: ${ssmlTarget}${ssmlTarget === "azure" ? ` (voice ${voice})` : ""}. Headings are followed by a short break; sections start with a longer one.`] : []),
      ...(req.player ? ["player: self-contained HTML. Open in any browser; picks the most natural voice on the device (neural/premium first), 5 reading styles, optional second voice for headings, natural pauses. No TTS fee, no upload."] : []),
      ...(stats.tableRowsSkipped ? [`${stats.tableRowsSkipped} table rows not read (maxTableRows=${opts.maxTableRows}).`] : []),
    ],
    summary: {
      language: lang, bcp47: L.tag, title, charsIn: raw.length, charsSpoken: script.length,
      reductionPct: Math.max(0, Math.round((1 - script.length / raw.length) * 1000) / 10),
      estMinutes: Math.round((estSeconds / 60) * 10) / 10, sections: outSections.length, sentences: outSections.reduce((a, s) => a + s.sentences.length, 0),
      chunks: chunks.length, maxChunkChars, naturalnessScore: naturalness.score, ...stats,
    },
    naturalness,
    sections: outSections.map((s, i) => ({ i, title: s.title, level: s.level, sentences: s.sentences.length, estSeconds: estimateSeconds(s.sentences.join(" "), lang) })),
    script,
    chunks,
    ...(req.player ? { player: { format: "html", data: buildPlayer({ title, lang, sections: outSections, minutes: Math.round((estSeconds / 60) * 10) / 10 }) } } : {}),
  };
  const size = Buffer.byteLength(JSON.stringify(result));
  if (limits.maxDeliverableBytes && size > limits.maxDeliverableBytes * 0.95) throw new ServiceError("OUTPUT_TOO_LARGE", `Result would be ${size} bytes (limit ${limits.maxDeliverableBytes}). Split the document or turn off ssml/player.`);
  return result;
}
