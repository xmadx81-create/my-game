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
