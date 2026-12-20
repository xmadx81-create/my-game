// Listen-Ready Script: "읽는 문서"(보고서·마크다운·노션/HTML·AI 답변) → "듣는 원고"(TTS 입력용)
// - 표 → 문장, 코드·URL·이모지·마크다운 기호 제거, 날짜·범위(~)·화살표(→)·%를 말하듯 변환 (한국어/영어)
// - 문장 경계에서 TTS API 글자 수 한도에 맞게 분할, 선택: SSML, 무료 낭독 플레이어(기기 내장 음성, TTS 요금 0)
// 규칙 기반(LLM·외부 API 호출 없음) → 원가 0, 결과 재현 가능
import { ServiceError } from "./common.js";

const MAX_DOC_CHARS = 100_000;
const L10N = {
  ko: {
    code: "코드 블록은 생략합니다.", image: "", link: "링크", yes: "예", no: "아니오", hold: "보류", warn: "주의", note: "참고, ",
    percent: " 퍼센트", pm: "플러스 마이너스 ", times: " 곱하기 ", and: " 및 ", then: ", 다음 ", so: ", 그래서 ",
    tableIntro: (n) => `표, ${n}개 항목입니다.`, tableCut: (shown, n) => `표가 길어 ${n}개 중 ${shown}개만 읽습니다.`,
    section: (nums, title) => (nums.length === 1 ? `제 ${nums[0]}장, ${title}` : `${nums[0]}장 ${nums.slice(1).join("의 ")}절, ${title}`),
    circled: (n) => `${n}번 `, hash: (n) => `${n}번`, date: (y, m, d) => `${y}년 ${m}월 ${d}일`, untitled: "본문",
  },
  en: {
    code: "Code block omitted.", image: "", link: "link", yes: "yes", no: "no", hold: "on hold", warn: "warning", note: "Note: ",
    percent: " percent", pm: "plus or minus ", times: " times ", and: " and ", then: ", then ", so: ", so ",
    tableIntro: (n) => `Table with ${n} rows.`, tableCut: (shown, n) => `The table is long; reading ${shown} of ${n} rows.`,
    section: (nums, title) => `Section ${nums.join(".")}: ${title}`,
    circled: (n) => `${n}. `, hash: (n) => `number ${n}`, date: (y, m, d) => `${["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"][m - 1]} ${d}, ${y}`, untitled: "Main text",
  },
};

export function detectLang(text) {
  const ko = (text.match(/[가-힣]/g) || []).length;
  const en = (text.match(/[A-Za-z]/g) || []).length;
  return ko > 0 && ko / (ko + en) >= 0.3 ? "ko" : "en";
}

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

/** 인라인 정리: 마크다운 기호 제거 + 말하기 변환 */
export function speakInline(s, lang, opts = {}, stats = { urls: 0, images: 0, emoji: 0 }) {
  const L = L10N[lang];
  let t = String(s);
  t = t.replace(/!\[([^\]]*)\]\([^)]*\)/g, (m, alt) => { stats.images++; return alt; });
  t = t.replace(/\[([^\]]+)\]\(([^)\s]+)[^)]*\)/g, "$1");
  t = t.replace(/<?(https?:\/\/[^\s<>)\]]+)>?/g, (m, u) => { stats.urls++; return opts.urls === "skip" ? "" : `${host(u)} ${L.link}`.trim(); });
  t = t.replace(/`([^`]+)`/g, "$1");
  t = t.replace(/(\*\*|__)(.+?)\1/g, "$2").replace(/(^|[^\w*])[*_]([^*_\s][^*_]*?)[*_](?=[^\w*]|$)/g, "$1$2").replace(/~~(.+?)~~/g, "$1");
  t = t.replace(/\\([\\`*_{}\[\]()#+\-.!~|>])/g, "$1");
  for (const [from, to] of Object.entries(opts.pronunciations || {})) {
    if (!from) continue;
    const esc = from.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    t = t.replace(new RegExp(/^\w/.test(from) ? `\\b${esc}\\b` : esc, "g"), String(to));
  }
  t = t.replace(/\b(\d{4})-(\d{2})-(\d{2})\b/g, (m, y, mo, d) => (+mo >= 1 && +mo <= 12 && +d >= 1 && +d <= 31 ? L.date(+y, +mo, +d) : m));
  t = t.replace(/[✅✔☑]\uFE0F?/g, ` ${L.yes} `).replace(/[❌✖]\uFE0F?/g, ` ${L.no} `).replace(/⏸\uFE0F?/g, ` ${L.hold} `).replace(/⚠\uFE0F?/g, ` ${L.warn} `);
  t = t.replace(/[①-⑳]/g, (c) => L.circled(c.charCodeAt(0) - 0x245f)).replace(/※\s*/g, L.note);
  t = t.replace(/\p{Extended_Pictographic}\uFE0F?/gu, () => { stats.emoji++; return " "; });
  // 화살표: 연쇄(A→B→C)는 "다음", 단일(값 변화)은 "A에서 B로"
  const ARROW = "(?:→|->|=>|⇒|⟶)";
  if ((t.match(new RegExp(ARROW, "g")) || []).length >= 2) t = t.replace(new RegExp(`\\s*${ARROW}\\s*`, "g"), L.then);
  t = t.replace(new RegExp(`(\\S+)\\s*${ARROW}\\s*([^\\s,;:)]+)`, "g"), (m, a, b) => {
    if (lang === "ko" && /^([\d.,]+%?|[A-Za-z0-9_.\-]+)$/.test(b)) return `${a}에서 ${b}${roJosa(b)}`;
    if (lang === "en") return `${a} to ${b}`;
    return `${a}${L.so}${b}`;
  });
  t = t.replace(new RegExp(`\\s*${ARROW}\\s*`, "g"), L.so);
  t = t.replace(/(\d[\d.,]*)\s*~\s*(?=\d)/g, lang === "ko" ? "$1에서 " : "$1 to ").replace(/(\S)\s*~\s*(?=\S)/g, lang === "ko" ? "$1에서 " : "$1 to ");
  t = t.replace(/(\d)\s*%/g, `$1${L.percent}`).replace(/±\s*/g, L.pm).replace(/\s*×\s*/g, L.times);
  t = t.replace(/\s+&\s+/g, L.and).replace(/#(\d+)/g, (m, n) => L.hash(n));
  t = t.replace(/([가-힣A-Za-z0-9)])\s*·\s*(?=[가-힣A-Za-z0-9(])/g, "$1, ");
  t = t.replace(/([A-Za-z가-힣])\/(?=[A-Za-z가-힣])/g, "$1 ").replace(/\s+\/\s+/g, ", ");
  t = t.replace(/[|]/g, ", ").replace(/[•▪◦▶■□◆★☆]/g, " ").replace(/[*_`#]{2,}/g, " ");
  t = t.replace(/\s+/g, " ").replace(/\s+([,.!?:;])/g, "$1").replace(/([,:;])(?=[^\s\d])/g, "$1 ").replace(/,\s*,/g, ",").replace(/\(\s*\)/g, "").trim();
  return t;
}

const endSentence = (s) => (!s ? s : /[.!?。…:]$/.test(s) ? s : `${s}.`);

function tableToSentences(rows, hasHeader, lang, opts, stats) {
  const L = L10N[lang];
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
    if (cells.length <= 2 || !header) { const s = cells.filter(Boolean).join(": "); if (s) out.push(endSentence(s)); continue; }
    const h = (i) => (header[i] || "").replace(/[.]$/, "");
    const rest = cells.map((c, i) => [i, c]).slice(1).filter(([, c]) => c);
    if (compact) {
      // 짧은 값(숫자 등): "행: 열 값, 열 값."
      const s = [cells[0], rest.map(([i, c]) => (h(i) ? `${h(i)} ${c}` : c)).join(", ")].filter(Boolean).join(": ");
      if (s) out.push(endSentence(s));
    } else {
      // 긴 값: 행 이름 다음에 "열: 값." 문장으로 끊어 읽기 (열 이름과 값이 붙어 들리지 않도록)
      if (cells[0]) out.push(endSentence(cells[0]));
      for (const [i, c] of rest) out.push(endSentence(h(i) ? `${h(i)}: ${c}` : c));
    }
  }
  return out;
}

function headingText(text, lang, opts, stats) {
  const L = L10N[lang];
  const t = speakInline(text, lang, opts, stats);
  const m = t.match(/^(\d+(?:[-.]\d+)*)\.?\s+(.+)$/);
  return m ? L.section(m[1].split(/[-.]/), m[2]) : t;
}

export function splitSentences(text) {
  return text.split(/(?<=[.!?。…])\s+/).map((s) => s.trim()).filter(Boolean);
}

/** 문장 경계 우선 분할 (긴 문장은 쉼표 → 공백 → 강제 절단) */
export function chunkSentences(sentences, maxChars) {
  const pieces = [];
  for (const s of sentences) {
    if (s.length <= maxChars) { pieces.push(s); continue; }
    let buf = "";
    for (const w of s.split(/(?<=[,;:])\s+|\s+/)) {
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

export function estimateSeconds(text, lang) {
  if (lang === "ko") return Math.round(text.replace(/\s/g, "").length / 5.5); // 한국어 TTS 약 5.5음절/초
  return Math.round(text.split(/\s+/).filter(Boolean).length / 2.5); // 영어 약 150단어/분
}

const xmlEsc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function toSsml(sentences, sectionStart) {
  return `<speak>${sectionStart ? '<break time="700ms"/>' : ""}<p>${sentences.map((s) => `<s>${xmlEsc(s)}</s>`).join("")}</p></speak>`;
}

/** 무료 낭독 플레이어: 브라우저 내장 음성(Web Speech API) 사용 → TTS 요금 없음, 서버 전송 없음 */
export function buildPlayer({ title, lang, sections, minutes = null }) {
  const data = JSON.stringify({ title, lang, minutes, sections: sections.map((s) => ({ title: s.title, sentences: s.sentences })) }).replace(/</g, "\\u003c");
  const K = lang === "ko"
    ? { play: "재생", pause: "일시정지", prev: "이전 장", next: "다음 장", speed: "속도", voice: "음성", safety: "운전 중에는 화면을 조작하지 마세요. 출발 전에 재생을 시작하세요.", nov: "이 기기에는 음성 엔진이 없습니다." }
    : { play: "Play", pause: "Pause", prev: "Prev", next: "Next", speed: "Speed", voice: "Voice", safety: "Do not operate the screen while driving. Start playback before you set off.", nov: "No speech voices on this device." };
  return `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${xmlEsc(title)}</title><style>
:root{--bg:#fff;--fg:#111;--mut:#666;--acc:#1f6feb;--card:#f3f4f6}@media(prefers-color-scheme:dark){:root{--bg:#111;--fg:#eee;--mut:#aaa;--acc:#58a6ff;--card:#1e1e1e}}
body{margin:0;padding:16px;background:var(--bg);color:var(--fg);font:17px/1.5 system-ui,sans-serif;max-width:720px;margin-inline:auto}
h1{font-size:20px;margin:4px 0}.mut{color:var(--mut);font-size:14px}.ctl{display:grid;grid-template-columns:1fr 1.4fr 1fr;gap:10px;margin:14px 0}
button{font-size:20px;padding:22px 8px;border:0;border-radius:14px;background:var(--card);color:var(--fg)}#play{background:var(--acc);color:#fff}
.row{display:flex;gap:10px;align-items:center;margin:8px 0;flex-wrap:wrap}select,input{font-size:16px;max-width:100%}
#now{background:var(--card);border-radius:12px;padding:12px;min-height:3em}ol{padding-left:22px}li{padding:6px 0;cursor:pointer}li.on{color:var(--acc);font-weight:600}
</style></head><body><h1 id="t"></h1><div class="mut" id="meta"></div><p class="mut">${K.safety}</p>
<div class="ctl"><button id="prev">⏮ ${K.prev}</button><button id="play">▶ ${K.play}</button><button id="next">${K.next} ⏭</button></div>
<div class="row"><label>${K.speed} <input id="rate" type="range" min="0.7" max="2" step="0.1" value="1"> <span id="rv">1.0</span>x</label></div>
<div class="row"><label>${K.voice} <select id="voice"></select></label></div><div id="now"></div><ol id="toc"></ol>
<script type="application/json" id="data">${data}</script><script>
(function(){var D=JSON.parse(document.getElementById('data').textContent),S=window.speechSynthesis,Q=[],st=[];
D.sections.forEach(function(s,i){st.push(Q.length);s.sentences.forEach(function(x){Q.push({s:i,t:x})})});
var key='lr:'+D.title,pos=0,on=false,rate=1,voices=[];try{pos=+localStorage.getItem(key)||0}catch(e){}
var $=function(id){return document.getElementById(id)};$('t').textContent=D.title;
$('meta').textContent=D.lang==='ko'?(D.sections.length+'개 장'+(D.minutes!=null?' · 약 '+D.minutes+'분':'')):(D.sections.length+' sections'+(D.minutes!=null?' · about '+D.minutes+' min':''));
D.sections.forEach(function(s,i){var li=document.createElement('li');li.textContent=s.title;li.onclick=function(){go(st[i])};$('toc').appendChild(li)});
function loadV(){if(!S)return;voices=S.getVoices().filter(function(v){return v.lang&&v.lang.toLowerCase().indexOf(D.lang)===0});if(!voices.length)voices=S.getVoices();
$('voice').innerHTML='';voices.forEach(function(v,i){var o=document.createElement('option');o.value=i;o.textContent=v.name+' ('+v.lang+')';$('voice').appendChild(o)})}
if(S){loadV();S.onvoiceschanged=loadV}else{$('now').textContent='${K.nov}'}
function mark(){var s=Q[pos]?Q[pos].s:-1;[].forEach.call($('toc').children,function(li,i){li.className=i===s?'on':''});$('now').textContent=Q[pos]?Q[pos].t:'';try{localStorage.setItem(key,pos)}catch(e){}}
function speak(){if(!on||!S)return;if(pos>=Q.length){on=false;pos=0;ui();return}mark();var u=new SpeechSynthesisUtterance(Q[pos].t);u.lang=D.lang==='ko'?'ko-KR':'en-US';u.rate=rate;
var v=voices[+$('voice').value];if(v)u.voice=v;u.onend=function(){if(on){pos++;speak()}};u.onerror=function(){if(on){pos++;setTimeout(speak,50)}};S.speak(u)}
function ui(){$('play').textContent=on?'⏸ ${K.pause}':'▶ ${K.play}'}
function go(p){pos=Math.max(0,Math.min(Q.length-1,p));if(S)S.cancel();mark();if(on)setTimeout(speak,80)}
$('play').onclick=function(){on=!on;ui();if(S){S.cancel();if(on)speak()}};
$('next').onclick=function(){var s=Q[pos]?Q[pos].s:0;go(st[Math.min(s+1,st.length-1)])};
$('prev').onclick=function(){var s=Q[pos]?Q[pos].s:0;go(st[Math.max(s-1,0)])};
$('rate').oninput=function(){rate=+this.value;$('rv').textContent=rate.toFixed(1)};mark();})();
</script></body></html>`;
}

/**
 * 요구사항: { document | text: string, language?: "auto"|"ko"|"en", maxChunkChars?: 200~5000 (기본 1500),
 *   ssml?: bool, player?: bool, title?: string, options?: { code: "skip"|"read", urls: "domain"|"skip", maxTableRows, pronunciations: {from: to} } }
 */
export function runListen(req, limits = {}) {
  const raw = typeof req?.document === "string" ? req.document : typeof req?.text === "string" ? req.text : null;
  if (raw === null || !raw.trim()) throw new ServiceError("MISSING_DOCUMENT", "Provide the document as a string in 'document' (markdown, plain text or HTML).");
  if (raw.length > MAX_DOC_CHARS) throw new ServiceError("TOO_LARGE", `Document too long (${raw.length} chars, max ${MAX_DOC_CHARS}). Split it into parts.`);
  const lang = req.language && req.language !== "auto" ? req.language : detectLang(raw);
  if (!L10N[lang]) throw new ServiceError("BAD_LANGUAGE", "language must be auto, ko or en");
  const maxChunkChars = req.maxChunkChars === undefined ? 1500 : Number(req.maxChunkChars);
  if (!Number.isInteger(maxChunkChars) || maxChunkChars < 200 || maxChunkChars > 5000) throw new ServiceError("BAD_CHUNK_SIZE", "maxChunkChars must be an integer between 200 and 5000");
  const o = req.options || {};
  const opts = { code: o.code === "read" ? "read" : "skip", urls: o.urls === "skip" ? "skip" : "domain", maxTableRows: Math.max(1, Math.min(200, Number(o.maxTableRows) || 30)), pronunciations: o.pronunciations && typeof o.pronunciations === "object" ? o.pronunciations : {} };
  const L = L10N[lang];
  const stats = { urls: 0, images: 0, emoji: 0, tables: 0, tableRowsRead: 0, tableRowsSkipped: 0, codeBlocksSkipped: 0 };

  const blocks = parseBlocks(htmlToMarkdown(raw));
  const sections = [];
  let cur = null;
  const ensure = () => (cur ??= (sections.push({ title: L.untitled, level: 0, lines: [] }), sections[sections.length - 1]));
  for (const b of blocks) {
    if (b.type === "heading") {
      const title = headingText(b.text, lang, opts, stats);
      if (!title) continue;
      cur = { title, level: b.level, lines: [endSentence(title)] };
      sections.push(cur);
    } else if (b.type === "table") { stats.tables++; ensure().lines.push(...tableToSentences(b.rows, b.hasHeader, lang, opts, stats)); }
    else if (b.type === "code") {
      if (opts.code === "read") ensure().lines.push(...b.text.split("\n").map((l) => endSentence(speakInline(l, lang, opts, stats))).filter((l) => l.length > 1));
      else { stats.codeBlocksSkipped++; ensure().lines.push(L.code); }
    } else if (b.type === "para" || b.type === "list") { const s = endSentence(speakInline(b.text, lang, opts, stats)); if (s && s !== ".") ensure().lines.push(s); }
  }
  const outSections = sections.map((s) => ({ title: s.title, level: s.level, sentences: splitSentences(s.lines.join(" ")) })).filter((s) => s.sentences.length);
  if (!outSections.length) throw new ServiceError("NOTHING_TO_READ", "No readable text after removing markup/code.");
  if (outSections[0].title === L.untitled && typeof req.title === "string" && req.title.trim()) outSections[0].title = req.title.trim();

  const chunks = [];
  for (const [si, s] of outSections.entries()) {
    chunkSentences(s.sentences, maxChunkChars).forEach((sent, k) => {
      const text = sent.join(" ");
      chunks.push({ i: chunks.length, section: si, sectionTitle: s.title, chars: text.length, estSeconds: estimateSeconds(text, lang), text, ...(req.ssml ? { ssml: toSsml(sent, k === 0 && si > 0) } : {}) });
    });
  }
  const script = outSections.map((s) => s.sentences.join(" ")).join("\n\n");
  const estSeconds = estimateSeconds(script, lang);
  const title = (typeof req.title === "string" && req.title.trim()) || outSections.find((s) => s.level > 0)?.title || outSections[0].title;
  const result = {
    notes: [
      lang === "ko" ? "듣기용 원고입니다. 각 chunk를 순서대로 TTS에 넣으면 됩니다(문장 경계에서 분할)." : "Speech-ready script. Send chunks to your TTS in order (split at sentence boundaries).",
      ...(req.ssml ? ["SSML is generic (<speak>/<p>/<s>/<break>). Azure needs a <voice> wrapper; Polly/Google accept as is."] : []),
      ...(req.player ? ["player: self-contained HTML. Open in any browser; uses the device's built-in voice (no TTS fee, no upload). Voice quality depends on the device."] : []),
      ...(stats.tableRowsSkipped ? [`${stats.tableRowsSkipped} table rows not read (maxTableRows=${opts.maxTableRows}).`] : []),
    ],
    summary: {
      language: lang, title, charsIn: raw.length, charsSpoken: script.length,
      reductionPct: Math.max(0, Math.round((1 - script.length / raw.length) * 1000) / 10),
      estMinutes: Math.round((estSeconds / 60) * 10) / 10, sections: outSections.length, sentences: outSections.reduce((a, s) => a + s.sentences.length, 0),
      chunks: chunks.length, maxChunkChars, ...stats,
    },
    sections: outSections.map((s, i) => ({ i, title: s.title, level: s.level, sentences: s.sentences.length, estSeconds: estimateSeconds(s.sentences.join(" "), lang) })),
    script,
    chunks,
    ...(req.player ? { player: { format: "html", data: buildPlayer({ title, lang, sections: outSections, minutes: Math.round((estSeconds / 60) * 10) / 10 }) } } : {}),
  };
  const size = Buffer.byteLength(JSON.stringify(result));
  if (limits.maxDeliverableBytes && size > limits.maxDeliverableBytes * 0.95) throw new ServiceError("OUTPUT_TOO_LARGE", `Result would be ${size} bytes (limit ${limits.maxDeliverableBytes}). Split the document or turn off ssml/player.`);
  return result;
}
