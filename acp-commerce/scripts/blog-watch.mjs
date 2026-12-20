#!/usr/bin/env node
// 티스토리 공개 글 점검(읽기 전용): RSS·사이트맵으로 지금 공개된 글·페이지를 나열하고,
// 투자 카테고리 밖의 공개 글이 있으면 "비공개 전환 필요"로 표시합니다. 로그인·게시·수정은 하지 않습니다.
// 사용: node scripts/blog-watch.mjs [--blog https://13jmeow.tistory.com] [--category "공식자료로 읽는 투자"]
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const BLOG = opt("--blog", "https://13jmeow.tistory.com").replace(/\/$/, "");
const CATEGORY = opt("--category", "공식자료로 읽는 투자");

const get = async (path) => { const r = await fetch(BLOG + path); if (!r.ok) throw new Error(`${path} HTTP ${r.status}`); return r.text(); };
const un = (s = "") => s.replace(/<!\[CDATA\[|\]\]>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&").trim();
const tag = (s, t) => un((s.match(new RegExp(`<${t}>([\\s\\S]*?)</${t}>`)) || [])[1]);

export function parseRss(xml) {
  return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map(([, it]) => ({
    link: tag(it, "link"), title: tag(it, "title"), category: tag(it, "category"),
    date: new Date(tag(it, "pubDate")).toISOString().slice(0, 10),
  }));
}
export function classify(items, category) {
  return items.map((x) => ({ ...x, kind: /\/pages\//.test(x.link) ? "page" : "post",
    ok: x.category === category || x.category.startsWith(category + "/") }));
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const [rss, sitemap] = await Promise.all([get("/rss"), get("/sitemap.xml")]);
  const items = classify(parseRss(rss), CATEGORY);
  const sitemapPosts = new Set([...sitemap.matchAll(/<loc>[^<]*?\/(\d+)<\/loc>/g)].map((m) => m[1]));
  const bad = items.filter((x) => !x.ok);
  console.log(`블로그 ${BLOG} · 기준 카테고리 "${CATEGORY}" · 공개 글/페이지 ${items.length}건 (사이트맵 글 번호 ${[...sitemapPosts].join(", ") || "없음"})`);
  for (const x of items) console.log(`${x.ok ? "OK  " : "비공개 전환 필요"} | ${x.kind} | ${x.date} | ${x.category || "(분류 없음)"} | ${x.link}`);
  console.log(bad.length ? `→ 투자 카테고리 밖 공개 항목 ${bad.length}건. 관리 > 콘텐츠 > 글 관리(페이지는 페이지 관리)에서 비공개로 바꿔 주세요.` : "→ 투자 카테고리 글만 공개되어 있습니다.");
  process.exitCode = bad.length ? 1 : 0;
}
