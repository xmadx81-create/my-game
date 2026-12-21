import { test } from "node:test";
import assert from "node:assert/strict";
import { runReceiptQa, parseMoney, parseDate, checkTaxId } from "../src/services/receiptqa.js";
import { resolveService, fulfil } from "../src/services/index.js";
import { CATALOG, toOffering } from "../src/growth/catalog.js";
import { globalDescription, MAX_DESCRIPTION } from "../src/growth/global.js";
import { descFeatures } from "../src/growth/radar.js";

const L = { maxInputBytes: 1_000_000, maxRows: 20_000, maxDeliverableBytes: 500_000 };
const run = (documents, rules = {}, extra = {}) => runReceiptQa({ documents, rules: { asOf: "2026-12-21", ...rules }, ...extra }, L);
const coffee = () => ({ id: "A", merchant_name: "Blue Bottle Coffee", date: "2026-12-18", currency: "USD", items: [{ name: "Latte", qty: 2, unit_price: "4.50", amount: "9.00" }, { name: "Bagel", qty: 1, price: 3.25, total: 3.25 }], subtotal: "12.25", tax: "1.09", tip: "2.00", total: "$15.34", sourceText: "BLUE BOTTLE COFFEE\n12/18/2026\nLatte x2 9.00\nBagel 3.25\nSubtotal 12.25\nTax 1.09\nTip 2.00\nTOTAL $15.34" });

test("영수증 QA: 금액·날짜·사업자번호 해석 (여러 나라 표기)", () => {
  assert.equal(parseMoney("1.234,56 €").value, 1234.56);
  assert.equal(parseMoney("$1,234.56").value, 1234.56);
  assert.equal(parseMoney("(12.00)").value, -12);
  assert.equal(parseMoney("₩12,000").value, 12000);
  assert.equal(parseMoney("12.000", "KRW").value, 12000);
  assert.equal(parseMoney("1 234,50").value, 1234.5);
  assert.equal(parseDate("Dec 18, 2026").iso, "2026-12-18");
  assert.equal(parseDate("2026년 12월 21일").iso, "2026-12-21");
  assert.equal(parseDate("03/04/2026", "mdy").iso, "2026-03-04");
  assert.equal(parseDate("03/04/2026", "dmy").iso, "2026-04-03");
  assert.equal(parseDate("31/02/2026"), null);
  assert.equal(checkTaxId("220-81-62517").valid, true);
  assert.equal(checkTaxId("220-81-62518").valid, false);
  assert.equal(checkTaxId("51 824 753 556").valid, true);
  assert.equal(checkTaxId("T7000012050002").valid, true);
  assert.equal(checkTaxId("T7000012050003").valid, false);
  assert.equal(checkTaxId("DE123456789").valid, true);
  assert.equal(checkTaxId("DE12345").valid, false);
});

test("영수증 QA: 정상 영수증은 PASS(필드명 별칭·통화 기호·원문 대조 포함), 한국 영수증도 PASS", () => {
  const kr = { 가맹점명: "스타벅스", 사업자등록번호: "220-81-62517", 거래일시: "2026.12.20 14:03", 결제금액: "₩12,000", 부가세: "1,091", 공급가액: "10,909", sourceText: "스타벅스 2026.12.20 합계 12,000원 부가세 1,091 공급가액 10,909" };
  const r = run([coffee(), kr]);
  assert.deepEqual(r.results.map((x) => x.verdict), ["PASS", "PASS"]);
  assert.equal(r.results[0].computed.expectedTotal, 15.34);
  assert.equal(r.results[1].currency, "KRW");
  assert.equal(r.results[1].computed.impliedTaxRate, 0.1);
  assert.equal(r.summary.groundingChecked, 2);
  assert.equal(r.reviewQueue.length, 0);
});

test("영수증 QA: 계산 오류·미래 날짜·원문에 없는 합계(환각)·중복 번호·체크섬 오류는 FAIL, 근거 제시", () => {
  const bad = coffee(); bad.items[0].amount = "9.50"; bad.subtotal = "12.75";
  const ghost = { id: "G", vendor: "Ghost LLC", date: "2027-05-01", total: 50, currency: "USD", sourceText: "Ghost LLC total 40.00 2027-05-01" };
  const inv1 = { id: "I1", vendor: "ACME GmbH", invoice_number: "INV-0042", invoice_date: "01.12.2026", currency: "EUR", net: "100,00", vat: "19,00", grand_total: "119,00 €" };
  const inv2 = { id: "I2", vendor: "Acme GmbH.", invoice_number: "INV-42", invoice_date: "2026-12-02", currency: "EUR", subtotal: 100, tax: 19, total: 119 };
  const kr = { vendor: "가게", vendorTaxId: "220-81-62518", country: "KR", date: "2026-12-20", currency: "KRW", total: 1000 };
  const r = run([bad, ghost, inv1, inv2, kr]);
  const by = Object.fromEntries(r.results.map((x) => [x.id, x]));
  assert.equal(by.A.verdict, "FAIL");
  assert.ok(by.A.issues.some((i) => i.check === "line_math" && i.expected === 9 && i.actual === 9.5));
  assert.ok(by.A.issues.some((i) => i.check === "total_math"));
  assert.equal(by.G.verdict, "FAIL");
  assert.ok(by.G.issues.some((i) => i.check === "date" && /future/.test(i.message)));
  assert.ok(by.G.issues.some((i) => i.check === "grounding" && i.field === "total"));
  assert.equal(by.I1.verdict, "PASS");
  assert.equal(by.I2.verdict, "FAIL");
  assert.ok(by.I2.issues.some((i) => i.check === "duplicate" && /I1/.test(i.message)));
  assert.ok(r.results[4].issues.some((i) => i.check === "tax_id" && i.severity === "error"));
  assert.equal(r.summary.fail, 4);
  assert.equal(r.reviewQueue.length, 4);
});

test("영수증 QA: 세금 포함 가격·허용 세율·승인 한도·이전 이력 중복·필수 항목 규칙", () => {
  const incl = { id: "T", vendor: "Shop", date: "2026-12-10", currency: "GBP", lineItems: [{ description: "Book", amount: "12.00" }], tax: "2.00", total: "12.00" };
  const r1 = run([incl], { taxRates: [0.2] });
  assert.equal(r1.results[0].verdict, "PASS");
  assert.equal(r1.results[0].computed.taxMode, "inclusive");
  const r2 = run([{ ...incl, id: "T2" }], { taxRates: [0.05] });
  assert.equal(r2.results[0].verdict, "REVIEW");
  assert.ok(r2.results[0].issues.some((i) => i.check === "tax_rate"));
  const big = { vendor: "Big", date: "2026-12-10", currency: "USD", total: 5000 };
  assert.equal(run([big], { maxTotal: 1000 }).results[0].verdict, "REVIEW");
  const hist = run([{ ...big, invoiceNumber: "77" }], {}, { history: [{ vendor: "BIG", invoiceNumber: "0077", date: "2026-11-01", total: 10 }] });
  assert.ok(hist.results[0].issues.some((i) => i.check === "duplicate" && /history\[0\]/.test(i.message)));
  const miss = run([{ vendor: "X", total: 5, currency: "USD", type: "invoice" }]);
  assert.match(miss.results[0].issues.find((i) => i.check === "required_fields").message, /date, invoiceNumber/);
  assert.throws(() => run([]), /documents/);
  assert.throws(() => run(Array.from({ length: 201 }, () => ({ total: 1 }))), /Up to 200/);
});

test("영수증 QA: 서비스 추론·자체 검수 통과·납품물 생성, 카탈로그 설명은 수익 판매자 패턴", async () => {
  const req = { documents: [coffee()], rules: { asOf: "2026-12-21" } };
  assert.equal(resolveService(req, null, []), "receipt-qa");
  const out = await fulfil("job-1", "receipt-qa", req, L);
  assert.equal(out.ok, true, JSON.stringify(out.qa));
  assert.ok(out.qa.checks.every((c) => c.passed));
  const c = CATALOG.find((x) => x.service === "receipt-qa");
  assert.equal(c.status, "ready");
  const d = globalDescription(toOffering(c));
  assert.ok(d.length <= MAX_DESCRIPTION);
  const f = descFeatures(d);
  for (const k of ["use_case", "io_spec", "speed"]) assert.ok(f[k], `설명에 ${k} 없음`);
});
