// K-서식 머지 PoC 엔진 시험 (python-hwpx 필요: KFORM_PYTHON 또는 python3에 설치되어 있어야 실행, 없으면 건너뜀)
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, readFileSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createHash } from "node:crypto";

const PY = process.env.KFORM_PYTHON || "python3";
const HAS = spawnSync(PY, ["-c", "import hwpx, openpyxl"]).status === 0;
const ENGINE = new URL("../docgen/kform.py", import.meta.url).pathname;
const SAMPLES = new URL("../docgen/make_kform_samples.py", import.meta.url).pathname;
const run = (req) => JSON.parse(spawnSync(PY, [ENGINE], { input: JSON.stringify(req), encoding: "utf8" }).stdout);

test("kform: 5 templates x 12 rows (csv/cp949/xlsx/hwp input) all verified, templates untouched", { skip: !HAS, timeout: 120000 }, () => {
  const dir = mkdtempSync(join(tmpdir(), "kform-"));
  try {
    assert.equal(spawnSync(PY, [SAMPLES, join(dir, "s")]).status, 0);
    const hash = () => Object.fromEntries(readdirSync(join(dir, "s")).map((f) => [f, createHash("sha256").update(readFileSync(join(dir, "s", f))).digest("hex")]));
    const before = hash();
    const cases = [
      ["t1_certificate.hwpx", "members.csv", "both", { 수료일: "date-ko" }],
      ["t2_notice.hwpx", "members_cp949.csv", "both", {}],
      ["t3_proof.hwp", "members.xlsx", "files", {}],
      ["t4_quote.hwpx", "members.xlsx", "files", { 금액: "comma" }],
      ["t5_appoint.hwpx", "members.csv", "combined", {}],
    ];
    for (const [t, data, mode, formats] of cases) {
      const d = run({ op: "merge", template: join(dir, "s", t), data: join(dir, "s", data), out_dir: join(dir, "o", t), filename: "{{이름}}", mode, formats });
      assert.equal(d.ok, true, `${t}: ${d.message}`);
      assert.equal(d.rows, 12);
      assert.equal(d.verify.all_passed, true, t);
      assert.equal(d.verify.structure_unchanged_all, true, t);
      assert.equal(d.verify.styles_unchanged_all, true, t);
      if (d.combined) { assert.equal(d.combined.page_breaks, 11); assert.equal(d.combined.placeholders_left, 0); }
      if (t.startsWith("t1")) assert.equal(d.split_placeholders_normalized, 1);
      if (t.endsWith(".hwp")) assert.equal(d.source_format, "hwp");
    }
    assert.deepEqual(hash(), before, "templates must not be modified");
    const q = readdirSync(join(dir, "o", "t4_quote.hwpx"));
    assert.equal(q.length, 12);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test("kform: clean errors and data warnings", { skip: !HAS, timeout: 60000 }, () => {
  const dir = mkdtempSync(join(tmpdir(), "kform-"));
  try {
    spawnSync(PY, [SAMPLES, join(dir, "s")]);
    const t = join(dir, "s", "t5_appoint.hwpx");
    assert.equal(run({ op: "merge", template: t, rows: [{ 이름: "a" }], out_dir: join(dir, "o") }).code, "MISSING_COLUMNS");
    assert.equal(run({ op: "merge", template: join(dir, "s", "members.csv"), rows: [{ a: 1 }], out_dir: join(dir, "o") }).code, "TEMPLATE_FORMAT");
    assert.equal(run({ op: "nope" }).code, "BAD_OP");
    const w = run({ op: "merge", template: t, rows: [{ 이름: "가 900101-1234567", 직위: "", 수료일: "x" }], out_dir: join(dir, "o") });
    assert.equal(w.ok, true);
    assert.ok(w.data_warnings.some((s) => s.includes("resident registration")));
    assert.ok(w.data_warnings.some((s) => s.includes("empty 직위")));
    const i = run({ op: "inspect", template: join(dir, "s", "t1_certificate.hwpx") });
    assert.deepEqual(i.placeholders.map((p) => p.name).sort(), ["과정", "발급번호", "소속", "수료일", "이름"]);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
