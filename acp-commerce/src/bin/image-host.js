#!/usr/bin/env node
// OriginalLock 결과 이미지 전달 서버 (읽기 전용 정적 서버 + 보관기간 경과 자동 삭제)
// GET /i/<32hex token>/<file>  → 이미지. 목록 조회·업로드·경로 이탈 불가
// 실행: IMAGE_STORE_DIR=data/images IMAGE_PUBLIC_BASE=https://<host> node src/bin/image-host.js 8090
// 공개 포트 개방(방화벽)·도메인 연결은 관리자 승인 사항
import { createServer } from "node:http";
import { createReadStream, statSync } from "node:fs";
import { createImageStore } from "../imaging/store.js";

const port = Number(process.argv[2] || process.env.IMAGE_HOST_PORT || 8090);
const store = createImageStore();
const TYPES = { png: "image/png", webp: "image/webp" };

const server = createServer((req, res) => {
  const m = /^\/i\/([0-9a-f]{32})\/([A-Za-z0-9_]+\.(png|webp))$/.exec(req.url.split("?")[0]);
  if (req.method !== "GET" && req.method !== "HEAD") return res.writeHead(405).end();
  if (req.url === "/healthz") return res.writeHead(200, { "content-type": "text/plain" }).end("ok");
  const file = m && store.resolve(m[1], m[2]);
  if (!file) return res.writeHead(404, { "content-type": "text/plain" }).end("not found or expired");
  res.writeHead(200, {
    "content-type": TYPES[m[3]],
    "content-length": statSync(file).size,
    "cache-control": "private, max-age=3600",
    "x-content-type-options": "nosniff",
    "content-disposition": `inline; filename="${m[2]}"`,
  });
  if (req.method === "HEAD") return res.end();
  createReadStream(file).pipe(res);
});

const sweep = () => {
  const n = store.purge();
  if (n) console.log(`[image-host] purged ${n} expired result folders`);
};
sweep();
setInterval(sweep, 15 * 60_000).unref();
server.listen(port, () => console.log(`[image-host] serving ${store.dir} on :${port} (retention ${store.ttlMs / 3600000}h)`));
