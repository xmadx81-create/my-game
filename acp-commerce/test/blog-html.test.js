// 블로그 마크다운 → 티스토리 HTML 변환 시험
import { test } from "node:test";
import assert from "node:assert/strict";
import { toTistoryHtml } from "../scripts/blog-html.mjs";

test("blog-html: 제목 제외·표·체크리스트·링크 변환, 게시 준비 메모와 스크립트는 넣지 않음", () => {
  const md = "# 제목\n\n> 기준일\n\n## 요약\n\n| 구분 | 값 |\n|---|---|\n| A | **1** |\n\n- [ ] 기록 보관\n\n출처 https://example.com <script>x</script>\n\n---\n\n## 게시 준비 메모\n";
  const h = toTistoryHtml(md);
  assert.doesNotMatch(h, /<h1>|게시 준비 메모|<script>/);
  assert.match(h, /<h2>요약<\/h2>/);
  assert.match(h, /<td [^>]*><strong>1<\/strong><\/td>/);
  assert.match(h, /☐ 기록 보관/);
  assert.match(h, /<a href="https:\/\/example.com"/);
  assert.match(h, /&lt;script&gt;/);
});

import { parseRss, classify } from "../scripts/blog-watch.mjs";
test("blog-watch: 투자 카테고리(하위 포함) 밖 공개 글·페이지를 표시", () => {
  const xml = `<rss><channel>
<item><title>A</title><link>https://x.tistory.com/1</link><category>공식자료로 읽는 투자/제도·세금</category><pubDate>Tue, 22 Dec 2026 07:00:00 +0900</pubDate></item>
<item><title><![CDATA[B]]></title><link>https://x.tistory.com/2</link><category>일상</category><pubDate>Sat, 5 Sep 2026 10:00:00 +0900</pubDate></item>
<item><title>P</title><link>https://x.tistory.com/pages/about</link><pubDate>Sun, 31 Jul 2022 10:00:00 +0900</pubDate></item>
</channel></rss>`;
  const r = classify(parseRss(xml), "공식자료로 읽는 투자");
  assert.deepEqual(r.map((x) => [x.kind, x.ok]), [["post", true], ["post", false], ["page", false]]);
  assert.equal(r[1].title, "B");
});
