// K-공시 데스크 시험: 가상 회사·가상 수치, 가짜 DART 응답 (실제 API 호출 없음)
import { test } from "node:test";
import assert from "node:assert/strict";
import { deflateRawSync } from "node:zlib";
import { reportNameEn, accountEn, unzipFirst, parseCorpCodes, matchCompany, runKdart, _resetCorpMemo } from "../src/services/kdart.js";
import { fulfil, precheck, resolveService } from "../src/services/index.js";
import { CATALOG } from "../src/growth/catalog.js";
import policy from "../config/policy.json" with { type: "json" };

// 최소 zip 작성기 (파일 1개, deflate)
function zip(name, text) {
  const data = Buffer.from(text), comp = deflateRawSync(data), nm = Buffer.from(name);
  const lh = Buffer.alloc(30); lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(20, 4); lh.writeUInt16LE(8, 8); lh.writeUInt32LE(comp.length, 18); lh.writeUInt32LE(data.length, 22); lh.writeUInt16LE(nm.length, 26);
  const cd = Buffer.alloc(46); cd.writeUInt32LE(0x02014b50, 0); cd.writeUInt16LE(20, 6); cd.writeUInt16LE(8, 10); cd.writeUInt32LE(comp.length, 20); cd.writeUInt32LE(data.length, 24); cd.writeUInt16LE(nm.length, 28); cd.writeUInt32LE(0, 42);
  const cdOff = 30 + nm.length + comp.length;
  const eo = Buffer.alloc(22); eo.writeUInt32LE(0x06054b50, 0); eo.writeUInt16LE(1, 8); eo.writeUInt16LE(1, 10); eo.writeUInt32LE(46 + nm.length, 12); eo.writeUInt32LE(cdOff, 16);
  return Buffer.concat([lh, nm, comp, cd, nm, eo]);
}
const CORP_XML = `<?xml version="1.0" encoding="UTF-8"?><result>
<list><corp_code>00999001</corp_code><corp_name>한빛테스트전자</corp_name><corp_eng_name>HANBIT TEST ELECTRONICS CO., LTD.</corp_eng_name><stock_code>999001</stock_code><modify_date>20261201</modify_date></list>
<list><corp_code>00999002</corp_code><corp_name>한빛테스트바이오</corp_name><corp_eng_name>HANBIT TEST BIO</corp_eng_name><stock_code>999002</stock_code><modify_date>20261201</modify_date></list>
<list><corp_code>00999003</corp_code><corp_name>한빛테스트비상장</corp_name><corp_eng_name></corp_eng_name><stock_code> </stock_code><modify_date>20261201</modify_date></list>
</result>`;
const ok = (o) => ({ status: "000", message: "정상", ...o });
const LIST_B = [{ corp_cls: "Y", corp_name: "한빛테스트전자", corp_code: "00999001", stock_code: "999001", report_nm: "주요사항보고서(자기주식취득결정)", rcept_no: "20261210000123", flr_nm: "한빛테스트전자", rcept_dt: "20261210", rm: "유" },
  { corp_cls: "Y", corp_name: "한빛테스트전자", corp_code: "00999001", stock_code: "999001", report_nm: "[기재정정]주요사항보고서(유상증자결정)", rcept_no: "20261201000045", flr_nm: "한빛테스트전자", rcept_dt: "20261201", rm: "" }];
const LIST_I = [{ corp_cls: "Y", corp_name: "한빛테스트전자", corp_code: "00999001", stock_code: "999001", report_nm: "연결재무제표기준영업(잠정)실적(공정공시)", rcept_no: "20261205000777", flr_nm: "한빛테스트전자", rcept_dt: "20261205", rm: "유" },
  { corp_cls: "Y", corp_name: "한빛테스트전자", corp_code: "00999001", stock_code: "999001", report_nm: "신규시설투자등", rcept_no: "20261203000555", flr_nm: "한빛테스트전자", rcept_dt: "20261203", rm: "유" }];
const FIN = (fs) => [
  ["BS", "재무상태표", "ifrs-full_Assets", "자산총계", "1,000,000", "900,000"], ["BS", "재무상태표", "ifrs-full_Liabilities", "부채총계", "400,000", "380,000"], ["BS", "재무상태표", "ifrs-full_Equity", "자본총계", "600,000", "520,000"],
  ["IS", "손익계산서", "ifrs-full_Revenue", "매출액", "500,000", "450,000"], ["IS", "손익계산서", "dart_OperatingIncomeLoss", "영업이익", "60,000", "(5,000)"], ["IS", "손익계산서", "ifrs-full_ProfitLoss", "당기순이익", "40,000", "-"],
  ["IS", "손익계산서", "-표준계정코드 미사용-", "반도체부문매출", "300,000", "250,000"], ["CF", "현금흐름표", "ifrs-full_CashFlowsFromUsedInOperatingActivities", "영업활동현금흐름", "70,000", "65,000"],
  ["SCE", "자본변동표", "ifrs-full_Equity", "기말자본", "600,000", "520,000"],
].map(([sj_div, sj_nm, account_id, account_nm, th, fr], i) => ({ rcept_no: "20260310000999", reprt_code: "11011", bsns_year: "2025", corp_code: "00999001", sj_div, sj_nm, account_id, account_nm, thstrm_amount: th, frmtrm_amount: fr, ord: String(i), currency: "KRW", fs }));

function fakeDart({ status = {}, cfs = true } = {}) {
  const calls = [];
  const fetch = async (u) => {
    const url = new URL(u); const path = url.pathname.replace("/api/", ""); const p = Object.fromEntries(url.searchParams);
    calls.push({ path, p });
    const json = (o) => ({ ok: true, status: 200, json: async () => o });
    if (status[path]) return json({ status: status[path], message: "x" });
    if (path === "corpCode.xml") { const z = zip("CORPCODE.xml", CORP_XML); return { ok: true, status: 200, arrayBuffer: async () => z.buffer.slice(z.byteOffset, z.byteOffset + z.length) }; }
    if (path === "company.json") return json(ok({ corp_code: p.corp_code, corp_name: "한빛테스트전자", corp_name_eng: "HANBIT TEST ELECTRONICS CO., LTD.", stock_name: "한빛테스트전자", stock_code: "999001", ceo_nm: "홍길동", corp_cls: "Y", jurir_no: "", bizr_no: "1234567890", adres: "서울특별시 중구 가상로 1", hm_url: "www.example.com", ir_url: "", phn_no: "02-555-0100", fax_no: "", induty_code: "264", est_dt: "19690113", acc_mt: "12" }));
    if (path === "list.json") return json(ok({ list: p.pblntf_ty === "B" ? LIST_B : p.pblntf_ty === "I" ? LIST_I : [...LIST_B, ...LIST_I] }));
    if (path === "majorstock.json") return json(ok({ list: [
      { rcept_no: "20261215000321", rcept_dt: "2026-12-15", corp_code: "00999001", corp_name: "한빛테스트전자", report_tp: "일반", repror: "가상자산운용", stkqy: "12,345,678", stkqy_irds: "1,000,000", stkrt: "5.12", stkrt_irds: "0.41", report_resn: "보유주식등의 수 변동" },
      { rcept_no: "20250101000001", rcept_dt: "2025-01-01", corp_code: "00999001", corp_name: "한빛테스트전자", report_tp: "약식", repror: "옛보고자", stkqy: "1", stkqy_irds: "0", stkrt: "5.00", stkrt_irds: "0.00", report_resn: "" }] }));
    if (path === "elestock.json") return json(ok({ list: [{ rcept_no: "20261211000222", rcept_dt: "2026-12-11", corp_code: "00999001", corp_name: "한빛테스트전자", repror: "김가상", isu_exctv_rgist_at: "등기임원", isu_exctv_ofcps: "사내이사", isu_main_shrholdr: "-", sp_stock_lmp_cnt: "10,000", sp_stock_lmp_irds_cnt: "-2,000", sp_stock_lmp_rate: "0.01", sp_stock_lmp_irds_rate: "-0.00" }] }));
    if (path === "fnlttSinglAcntAll.json") return json(p.fs_div === "CFS" && !cfs ? { status: "013", message: "조회된 데이타가 없습니다." } : ok({ list: FIN(p.fs_div) }));
    return { ok: false, status: 404 };
  };
  return { fetch, calls };
}
const L = (f, extra = {}) => ({ maxInputBytes: 1e6, maxRows: 2e4, maxDeliverableBytes: 500_000, dartKey: "TEST", fetch: f.fetch, cacheDir: null, now: "2026-12-20T00:00:00Z", ...extra });

test("kdart: 공시 제목·계정 영문 변환(결정론적)", () => {
  assert.equal(reportNameEn("주요사항보고서(자기주식취득결정)").en, "Treasury stock acquisition decision");
  assert.equal(reportNameEn("[기재정정]주요사항보고서(유상증자결정)").en, "[Amended] Rights offering / paid-in capital increase decision");
  assert.equal(reportNameEn("분기보고서 (2026.09)").en, "Quarterly report (2026-09)");
  assert.equal(reportNameEn("신규시설투자등").translated, false);
  assert.equal(accountEn("ifrs-full_Revenue").en, "Revenue");
  assert.equal(accountEn("ifrs-full_TradeAndOtherCurrentReceivables").en, "Trade and other current receivables");
  assert.equal(accountEn("-표준계정코드 미사용-", "반도체부문매출").translated, false);
});

test("kdart: corpCode zip 해제·회사 찾기(코드·이름·영문명·모호·없음)", () => {
  const list = parseCorpCodes(unzipFirst(zip("CORPCODE.xml", CORP_XML)).toString("utf8"));
  assert.equal(list.length, 3);
  assert.equal(matchCompany(list, "999001").corp_code, "00999001");
  assert.equal(matchCompany(list, "한빛테스트바이오").stock_code, "999002");
  assert.equal(matchCompany(list, "Hanbit Test Electronics Co., Ltd.").corp_code, "00999001");
  assert.throws(() => matchCompany(list, "한빛테스트"), (e) => e.code === "AMBIGUOUS_COMPANY" && /999001/.test(e.message));
  assert.throws(() => matchCompany(list, "없는회사"), (e) => e.code === "COMPANY_NOT_FOUND");
  assert.throws(() => matchCompany(list, "123456"), (e) => e.code === "COMPANY_NOT_FOUND");
});

test("kdart: 회사 조회 → QA 통과·출처 링크·면책 문구", async () => {
  _resetCorpMemo(); const f = fakeDart();
  const r = await fulfil("j1", "korea-company", { company: "999001" }, L(f));
  assert.equal(r.ok, true, JSON.stringify(r.qa || r));
  const d = await runKdart("korea-company", { company: "999001" }, L(f));
  assert.equal(d.company.nameEn, "HANBIT TEST ELECTRONICS CO., LTD."); assert.equal(d.company.market, "KOSPI"); assert.equal(d.company.established, "1969-01-13");
  assert.equal(d.recentFilings.length, 4); assert.match(d.recentFilings[0].url, /rcpNo=\d{14}$/);
  assert.ok(f.calls.every((c) => c.p.crtfc_key === "TEST"));
});

test("kdart: 주요 공시(B+I) 최신순·미번역 표시", async () => {
  _resetCorpMemo();
  const d = await runKdart("korea-events", { company: "00999001", days: 30 }, L(fakeDart()));
  assert.deepEqual(d.events.map((e) => e.date), ["2026-12-10", "2026-12-05", "2026-12-03", "2026-12-01"]);
  assert.equal(d.events[0].category, "material_event"); assert.equal(d.events[1].category, "exchange_disclosure");
  assert.ok(d.notes.some((n) => /no mapped English type/.test(n)));
});

test("kdart: 지분 변동 숫자 변환·기간 필터", async () => {
  _resetCorpMemo();
  const d = await runKdart("korea-ownership", { company: "999001", days: 30 }, L(fakeDart()));
  assert.equal(d.largeShareholdings.length, 1);
  assert.deepEqual([d.largeShareholdings[0].shares, d.largeShareholdings[0].pct, d.largeShareholdings[0].date], [12345678, 5.12, "2026-12-15"]);
  assert.equal(d.insiderOwnership[0].sharesChange, -2000);
});

test("kdart: 재무제표 핵심 지표·괄호 음수·연결 없으면 별도", async () => {
  _resetCorpMemo();
  const d = await runKdart("korea-financials", { company: "999001", year: 2025 }, L(fakeDart()));
  assert.deepEqual(d.keyMetrics.revenue, { current: 500000, prior: 450000 });
  assert.deepEqual(d.keyMetrics.operatingIncome, { current: 60000, prior: -5000 });
  assert.equal(d.keyMetrics.netIncome.prior, null);
  assert.equal(d.untranslatedLines, 1); assert.equal(d.statements.equity_changes, undefined);
  const s = await runKdart("korea-financials", { company: "999001", year: 2025, full: true }, L(fakeDart({ cfs: false })));
  assert.equal(s.basis, "separate"); assert.ok(s.notes.some((n) => /separate statements returned/.test(n))); assert.ok(s.statements.equity_changes);
  assert.equal((await fulfil("j2", "korea-financials", { company: "999001", year: 2025 }, L(fakeDart()))).ok, true);
});

test("kdart: 입력 검증은 네트워크 없이, 키 없음·한도 초과 오류 코드", async () => {
  assert.equal(precheck("korea-events", { company: "999001", days: 400 }, {}).code, "BAD_DAYS");
  assert.equal(precheck("korea-financials", { company: "x", period: "q2" }, {}).code, "BAD_PERIOD");
  assert.equal(precheck("korea-company", {}, {}).code, "MISSING_COMPANY");
  assert.equal(precheck("korea-company", { company: "999001" }, {}).ok, true);
  await assert.rejects(runKdart("korea-company", { company: "00999001" }, { fetch: fakeDart().fetch, dartKey: "" }), (e) => e.code === "DART_NOT_CONFIGURED");
  await assert.rejects(runKdart("korea-company", { company: "00999001" }, L(fakeDart({ status: { "company.json": "020" } }))), (e) => e.code === "DART_LIMIT");
  assert.equal(resolveService({ company: "005930", year: 2025 }), "korea-financials");
});

test("kdart: 출시 잠금(약관·키 확인 전 자동 출시 금지)", () => {
  const k = CATALOG.filter((c) => c.service.startsWith("korea-"));
  assert.equal(k.length, 4);
  assert.ok(k.every((c) => c.status === "needs-terms"));
  assert.ok(!(policy.growth.launchQueue || []).some((s) => s.startsWith("korea-")));
});
