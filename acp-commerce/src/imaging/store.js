// 결과 이미지 보관소: 추측 불가능한 토큰 폴더 + 보관기간 경과 시 자동 삭제
// 정책: 고객 입력 원본은 작업 직후 삭제(보관 안 함), 결과물만 retentionHours(기본 24시간) 보관 후 삭제
import { randomBytes, createHash } from "node:crypto";
import { mkdirSync, copyFileSync, readdirSync, statSync, rmSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { join, basename } from "node:path";

export function createImageStore({ dir = process.env.IMAGE_STORE_DIR || "data/images", retentionHours = Number(process.env.IMAGE_RETENTION_HOURS || 24), publicBase = process.env.IMAGE_PUBLIC_BASE || "" } = {}) {
  mkdirSync(dir, { recursive: true });
  const ttlMs = Math.min(Math.max(retentionHours, 1), 72) * 3600_000;

  return {
    dir,
    publicBase: publicBase.replace(/\/+$/, ""),
    ttlMs,
    /** files: {name: localPath} → [{name, file, bytes, sha256, url?}] */
    put(jobId, files) {
      const token = randomBytes(16).toString("hex");
      const folder = join(dir, token);
      mkdirSync(folder, { recursive: true });
      const expiresAt = new Date(Date.now() + ttlMs).toISOString();
      const out = [];
      for (const [name, src] of Object.entries(files)) {
        const file = `${name}${src.endsWith(".webp") ? ".webp" : ".png"}`;
        copyFileSync(src, join(folder, file));
        const data = readFileSync(join(folder, file));
        out.push({
          name,
          file,
          bytes: data.length,
          sha256: createHash("sha256").update(data).digest("hex"),
          url: this.publicBase ? `${this.publicBase}/i/${token}/${file}` : null,
          path: join(folder, file),
        });
      }
      writeFileSync(join(folder, ".meta.json"), JSON.stringify({ jobId: String(jobId), createdAt: new Date().toISOString(), expiresAt }));
      return { token, expiresAt, files: out };
    },
    /** 보관기간이 지난 폴더 삭제 → 삭제 수 반환 */
    purge(now = Date.now()) {
      let n = 0;
      for (const t of readdirSync(dir)) {
        const folder = join(dir, t);
        try {
          const metaPath = join(folder, ".meta.json");
          const exp = existsSync(metaPath) ? Date.parse(JSON.parse(readFileSync(metaPath, "utf8")).expiresAt) : statSync(folder).mtimeMs + ttlMs;
          if (exp <= now) {
            rmSync(folder, { recursive: true, force: true });
            n++;
          }
        } catch {
          /* 손상된 폴더는 다음 주기에 재시도 */
        }
      }
      return n;
    },
    /** 공개 서버용 경로 해석 (경로 이탈 방지) */
    resolve(token, file) {
      if (!/^[0-9a-f]{32}$/.test(token) || basename(file) !== file || file.startsWith(".")) return null;
      const p = join(dir, token, file);
      return existsSync(p) ? p : null;
    },
  };
}
