#!/usr/bin/env node
// 운영자·Claude 수동 조회용 안전 실행기: 허용 목록 명령만 공식 acp CLI로 전달
//   node src/bin/acp-safe.js job list
//   node src/bin/acp-safe.js browse "data cleaning" --top-k 5
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { ROOT } from "../config.js";
import { assertSafeAcpArgs } from "../core/acpSafety.js";
import { cliEnv } from "../adapters/cli.js";

const args = process.argv.slice(2);
try {
  assertSafeAcpArgs(args);
} catch (e) {
  console.error(e.message);
  process.exit(2);
}
const bin = existsSync(join(ROOT, "node_modules/.bin/acp")) ? join(ROOT, "node_modules/.bin/acp") : "acp";
const r = spawnSync(bin, [...args.filter((a) => a !== "--json"), "--json"], { stdio: "inherit", env: cliEnv() });
process.exit(r.status ?? 1);
