#!/usr/bin/env node
// 블로그 초안(마크다운) → 티스토리 HTML 모드에 붙여넣을 본문 조각. 의존성 0, 외부 전송 없음.
// "게시 준비 메모" 이후(--- 구분선 다음)는 넣지 않습니다. 첫 줄 # 제목은 티스토리 제목 칸에 따로 넣으므로 빼고 출력합니다.
// 사용: node scripts/blog-html.mjs docs/blog/posts/2026-12-22-crypto-tax-2029.md [--out 파일.html]
import { readFileSync, writeFileSync } from "node:fs";

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function inline(s) {
  const codes = [];
  let t = esc(s).replace(/`([^`]+)`/g, (m, c) => `\u0000${codes.push(c) - 1}\u0000`);
  t = t
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>')
    .replace(/(^|[\s(])(https?:\/\/[^\s<)]+)/g, '$1<a href="$2" target="_blank" rel="noopener">$2</a>')
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/(^|[^*])\*([^*\s][^*]*)\*/g, "$1<em>$2</em>");
  return t.replace(/\u0000(\d+)\u0000/g, (m, i) => `<code>${codes[+i]}</code>`);
}

const cells = (line) => line.trim().replace(/^\|/, "").replace(/\|$/, "").split(/(?<!\\)\|/).map((c) => c.trim().replace(/\\\|/g, "|"));

export function toTistoryHtml(md) {
  const lines = md.replace(/\r/g, "").split("\n");
  const cut = lines.findIndex((l) => /^---\s*$/.test(l));
  const body = (cut >= 0 ? lines.slice(0, cut) : lines).filter((l, i) => !(i === 0 && /^# /.test(l)));
  const out = [];
  let i = 0;
  const TD = 'style="border:1px solid #ddd;padding:6px 8px;vertical-align:top"';
  while (i < body.length) {
    const l = body[i];
    if (!l.trim()) { i++; continue; }
    let m;
    if ((m = l.match(/^(#{2,4})\s+(.*)$/))) { const n = m[1].length; out.push(`<h${n}>${inline(m[2])}</h${n}>`); i++; continue; }
    if (/^\|/.test(l) && /^\|?\s*:?-{3,}/.test(body[i + 1] || "")) {
      const head = cells(l); i += 2; const rows = [];
      while (i < body.length && /^\|/.test(body[i])) rows.push(cells(body[i++]));
      out.push('<div style="overflow-x:auto"><table style="border-collapse:collapse;width:100%">',
        `<thead><tr>${head.map((c) => `<th ${TD.replace("padding", "background:#f5f5f5;padding")}>${inline(c)}</th>`).join("")}</tr></thead>`,
        `<tbody>${rows.map((r) => `<tr>${head.map((_, k) => `<td ${TD}>${inline(r[k] ?? "")}</td>`).join("")}</tr>`).join("")}</tbody>`,
        "</table></div>");
      continue;
    }
    if (/^>\s?/.test(l)) {
      const q = []; while (i < body.length && /^>\s?/.test(body[i])) q.push(body[i++].replace(/^>\s?/, ""));
      out.push(`<blockquote>${inline(q.join(" "))}</blockquote>`); continue;
    }
    if (/^\s*[-*]\s+/.test(l)) {
      const items = []; while (i < body.length && /^\s*[-*]\s+/.test(body[i])) items.push(body[i++].replace(/^\s*[-*]\s+/, ""));
      const task = items.every((t) => /^\[[ xX]\]\s/.test(t));
      out.push(task
        ? `<ul style="list-style:none;padding-left:0">${items.map((t) => `<li>${/^\[[xX]\]/.test(t) ? "☑" : "☐"} ${inline(t.slice(4))}</li>`).join("")}</ul>`
        : `<ul>${items.map((t) => `<li>${inline(t)}</li>`).join("")}</ul>`);
      continue;
    }
    if (/^\d+\.\s+/.test(l)) {
      const items = []; while (i < body.length && /^\d+\.\s+/.test(body[i])) items.push(body[i++].replace(/^\d+\.\s+/, ""));
      out.push(`<ol>${items.map((t) => `<li>${inline(t)}</li>`).join("")}</ol>`); continue;
    }
    const p = []; while (i < body.length && body[i].trim() && !/^(#{2,4}\s|\||>|\s*[-*]\s|\d+\.\s)/.test(body[i])) p.push(body[i++]);
    out.push(`<p>${inline(p.join(" "))}</p>`);
  }
  return out.join("\n") + "\n";
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2);
  const file = args.find((a) => !a.startsWith("--"));
  if (!file) { console.error("usage: node scripts/blog-html.mjs <post.md> [--out out.html]"); process.exit(2); }
  const oi = args.indexOf("--out");
  const out = oi >= 0 ? args[oi + 1] : file.replace(/\.md$/, "-tistory.html");
  const html = toTistoryHtml(readFileSync(file, "utf8"));
  writeFileSync(out, html);
  console.log(`${out}  (${html.length}자, 티스토리 글쓰기 → 오른쪽 위 기본모드 → HTML 로 바꾼 뒤 붙여넣기)`);
}
