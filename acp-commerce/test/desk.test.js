import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, writeFile, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import ExcelJS from "exceljs";
import { runDesk, parseArgs, readXlsx } from "../src/bin/desk.js";

async function xlsx(path, rows) {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet("명단");
  rows.forEach((r) => ws.addRow(r));
  await wb.xlsx.writeFile(path);
}
async function readOut(path, sheet) {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(path);
  const ws = wb.getWorksheet(sheet);
  const out = [];
  ws.eachRow((row) => out.push(row.values.slice(1)));
  return out;
}

test("desk: two Excel files merged, deduped on phone, Korean report written", async () => {
  const dir = await mkdtemp(join(tmpdir(), "desk-"));
  await xlsx(join(dir, "1월.xlsx"), [
    ["이름", "전화", "이메일", "주문일", "금액"],
    [" 홍길동 ", "010 1234 5678", "Hong@X.com ", new Date(Date.UTC(2026, 11, 3)), { formula: "10000+2000", result: 12000 }],
    ["김영희", "010-2222-3333", "kim@x.com", "2026.12.04", "₩5,000"],
    ["", "", "", "", ""],
  ]);
  await writeFile(join(dir, "2월.csv"), "이름,전화,이메일,주문일,금액\n홍길동,010-1234-5678,hong@x.com,2026-12-03,12000\n박철수,01099998888,bad-email,12/05/2026,N/A\n");
  const r = await runDesk([join(dir, "1월.xlsx"), join(dir, "2월.csv"), "--keys", "전화", "--out", join(dir, "out")]);
  assert.equal(r.summary.rowsIn, 5);
  assert.equal(r.summary.rowsOut, 3);
  assert.equal(r.summary.duplicatesDropped, 1);
  const data = await readOut(r.xlsx, "정리결과");
  assert.deepEqual(data[0], ["이름", "전화", "이메일", "주문일", "금액", "원본파일"]);
  assert.deepEqual(data[1], ["홍길동", "010-1234-5678", "hong@x.com", "2026-12-03", 12000, "1월.xlsx"]);
  assert.equal(data[3][1], "010-9999-8888");
  const rep = (await readOut(r.xlsx, "검수보고서")).map((x) => x.join(" "));
  assert.ok(rep.some((l) => l.includes("중복 제거") && l.includes("1행") && l.includes("전화")));
  assert.ok(rep.some((l) => l.includes("형식이 잘못된 이메일") && l.includes("1칸")));
  assert.ok(rep.some((l) => l.includes("이메일 열") && l.includes("이메일 형식 오류")));
  assert.ok(!rep.some((l) => l.includes("bad-email")), "issue values are not written");
  const md = await readFile(r.mdPath, "utf8");
  assert.match(md, /# 검수 보고서/);
});

test("desk: --mask hides personal data and keeps numbers; examples carry no originals", async () => {
  const dir = await mkdtemp(join(tmpdir(), "desk-"));
  await xlsx(join(dir, "명단.xlsx"), [["고객명", "연락처", "이메일", "금액"], ["홍길동", "010-1234-5678", "hong@x.com", 12000]]);
  const r = await runDesk([join(dir, "명단.xlsx"), "--mask", "--out", join(dir, "o")]);
  const data = await readOut(r.xlsx, "정리결과");
  assert.deepEqual(data[1], ["홍**", "010-****-5678", "h***@x.com", 12000]);
  const all = JSON.stringify([await readOut(r.xlsx, "검수보고서"), await readOut(r.xlsx, "변경예시"), await readFile(r.mdPath, "utf8")]);
  for (const raw of ["홍길동", "1234", "hong@x.com"]) assert.ok(!all.includes(raw), `no ${raw} in report`);
  assert.equal(r.masked, 3);
});

test("desk: header detection, duplicate header names, options and errors", async () => {
  const dir = await mkdtemp(join(tmpdir(), "desk-"));
  const p = join(dir, "a.xlsx");
  await xlsx(p, [["이름", "이름", ""], ["a", "b", "c"]]);
  const { rows } = await readXlsx(await readFile(p));
  assert.deepEqual(rows, [{ 이름: "a", 이름_2: "b", 열3: "c" }]);
  assert.equal(parseArgs(["x.xlsx"]).sourceColumn, false);
  assert.equal(parseArgs(["x.xlsx", "y.csv"]).sourceColumn, true);
  assert.throws(() => parseArgs(["x", "--mask-mode", "zzz"]), /mask-mode/);
  assert.throws(() => parseArgs(["x", "--what"]), /알 수 없는 옵션/);
  await writeFile(join(dir, "old.xls"), "x");
  await assert.rejects(runDesk([join(dir, "old.xls")]), /xlsx로 다시 저장/);
  assert.deepEqual(await runDesk([]), { help: true });
});

test("desk: --order 크몽 패키지 한도 점검과 납품 안내문(값 미기재)", async () => {
  const { packageWarnings, PACKAGES } = await import("../src/bin/desk.js");
  assert.deepEqual([PACKAGES.basic.price, PACKAGES.standard.price, PACKAGES.premium.price], [15000, 39000, 79000]);
  const dir = await mkdtemp(join(tmpdir(), "desk-order-"));
  await writeFile(join(dir, "a.csv"), "이름,전화\n홍길동,010-1234-5678\n홍길동,010-1234-5678\n김영희,bad\n");
  await writeFile(join(dir, "b.csv"), "이름,전화\n박철수,01099998888\n");
  // 기본 패키지에 파일 2개 + 기준 열 + 가림 → 경고 3개, 작업은 완료
  const r = await runDesk([join(dir, "a.csv"), join(dir, "b.csv"), "--keys", "전화", "--mask", "--order", "기본", "--out", join(dir, "out")]);
  assert.equal(r.order.package, "basic");
  assert.equal(r.order.warnings.length, 3);
  const note = await readFile(r.order.notePath, "utf8");
  assert.match(note, /\[기본\] 엑셀 데이터 정리/);
  assert.match(note, /중복 제거: 1행 \(기준: 전화\)/);
  assert.match(note, /수정은 1회까지/);
  assert.match(note, /관리자 확인용/);
  assert.doesNotMatch(note, /홍길동|010-1234|박철수/, "no customer values in the note");
  // 표준 패키지 한도 안이면 경고 없음
  assert.deepEqual(packageWarnings("standard", { files: 2, rowsIn: 4, keys: ["전화"], mask: true }), []);
  assert.throws(() => parseArgs(["a.csv", "--order", "vip"]), /기본\|표준\|정기/);
});
