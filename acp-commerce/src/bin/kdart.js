#!/usr/bin/env node
// K-공시 데스크 관리자 확인용 CLI (서버에서 실데이터 점검, 판매와 무관)
// 사용: node src/bin/kdart.js <종목코드|회사명> [company|events|ownership|financials] [--year 2025] [--days 30]
import { runKdart } from "../services/kdart.js";
const [company, kind = "company"] = process.argv.slice(2).filter((a, i, a2) => !a.startsWith("--") && !(a2[i - 1] || "").startsWith("--"));
const opt = (k) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? Number(process.argv[i + 1]) : undefined; };
if (!company) { console.error("사용법: node src/bin/kdart.js 005930 [company|events|ownership|financials] [--year 2025] [--days 30]"); process.exit(2); }
try {
  const r = await runKdart(`korea-${kind}`, { company, year: opt("year"), days: opt("days") }, {});
  const show = { summary: r.summary, company: r.company, ...(r.recentFilings ? { recentFilings: r.recentFilings } : {}), ...(r.events ? { events: r.events.slice(0, 10) } : {}),
    ...(r.largeShareholdings ? { largeShareholdings: r.largeShareholdings.slice(0, 5), insiderOwnership: r.insiderOwnership.slice(0, 5) } : {}), ...(r.keyMetrics ? { fiscalYear: r.fiscalYear, basis: r.basis, keyMetrics: r.keyMetrics, untranslatedLines: r.untranslatedLines } : {}) };
  console.log(JSON.stringify(show, null, 2));
} catch (e) { console.error(`오류 ${e.code || ""}: ${e.message}`); process.exit(1); }
