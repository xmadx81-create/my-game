import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { runActor, readRows, flatten, unflatten, cleanRows, maskRows, EVENTS } from "../apify/dataset-cleaner/src/lib/runner.js";
import { buildApify, ACTORS } from "../scripts/build-apify.mjs";

const schema = (a) => JSON.parse(readFileSync(new URL(`../apify/${a}/.actor/input_schema.json`, import.meta.url)));

/** Minimal stand-in for the Apify SDK Actor class. */
function fakeActor(input, { datasets = {}, budget = Infinity } = {}) {
  const out = { pushed: [], kv: {}, charges: [] };
  const A = {
    out,
    getInput: async () => input,
    openDataset: async (id) => {
      const items = datasets[id];
      if (!items) throw new Error(`no dataset ${id}`);
      return { getData: async ({ offset = 0, limit = 1000 }) => ({ items: items.slice(offset, offset + limit), total: items.length, offset, limit }) };
    },
    getChargingManager: () => ({ calculateMaxEventChargeCountWithinLimit: () => budget }),
    pushData: async (items) => { out.pushed.push(...items); },
    charge: async ({ eventName, count }) => { out.charges.push({ eventName, count }); return { chargedCount: count, eventChargeLimitReached: false }; },
    setValue: async (k, v) => { out.kv[k] = v; },
  };
  return A;
}

test("cleaner: prefill sample cleans 4 rows into 2 and charges per input row", async () => {
  const A = fakeActor({ data: schema("dataset-cleaner").properties.data.prefill });
  const r = await runActor("clean", A);
  assert.equal(A.out.pushed.length, 2);
  assert.deepEqual(A.out.pushed[0], { title: "Blue Mug", price: 12.5, date: "2026-12-03", email: "sales@shop.com", url: "https://shop.example/mug" });
  assert.deepEqual(A.out.charges, [{ eventName: EVENTS.clean, count: 4 }]);
  assert.equal(r.summary.duplicatesDropped, 1);
  assert.equal(r.summary.emptyRowsDropped, 1);
  assert.ok(A.out.kv.OUTPUT && !("output" in A.out.kv.OUTPUT), "report saved without the data copy");
});

test("cleaner: reads a dataset across pages, keeps nested values, dedupes on key fields", async () => {
  const rows = Array.from({ length: 2500 }, (_, i) => ({ url: `https://x/${i % 1200}`, title: ` T${i} `, meta: { rank: i } }));
  const A = fakeActor({ datasetId: "abc", dedupeKeys: ["url"] }, { datasets: { abc: rows } });
  await runActor("clean", A);
  assert.equal(A.out.pushed.length, 1200);
  assert.equal(A.out.pushed[0].title, "T0");
  assert.deepEqual(A.out.pushed[0].meta, { rank: 0 });
  assert.equal(A.out.charges[0].count, 2500);
});

test("max rows and max cost per run cap the work, with a note", async () => {
  const rows = Array.from({ length: 50 }, (_, i) => ({ id: i }));
  const t = await readRows({ datasetId: "d", maxRows: 10 }, { openDataset: async () => fakeActor({}, { datasets: { d: rows } }).openDataset("d") });
  assert.equal(t.rows.length, 10);
  assert.equal(t.truncated, true);
  const A = fakeActor({ data: rows }, { budget: 7 });
  const r = await runActor("clean", A);
  assert.equal(A.out.charges[0].count, 7);
  assert.ok(r.notes.some((n) => /max cost per run allows 7 rows/.test(n)));
});

test("csvText input and missing input", async () => {
  const A = fakeActor({ csvText: "name,email\n Ann , ANN@X.COM \nAnn,ann@x.com\n" });
  await runActor("clean", A);
  assert.deepEqual(A.out.pushed, [{ name: "Ann", email: "ann@x.com" }]);
  await assert.rejects(runActor("clean", fakeActor({})), /datasetId/);
});

test("flatten / unflatten round-trip keeps arrays and objects", () => {
  const row = { a: 1, b: { c: "x", d: [1, { e: "y" }] }, f: [], g: {}, h: null };
  const flat = flatten(row);
  assert.deepEqual(flat, { a: 1, "b.c": "x", "b.d.0": 1, "b.d.1.e": "y", f: [], g: {}, h: null });
  assert.deepEqual(unflatten(flat, row), row);
});

test("masker: nested fields are scanned; no original PII survives; structure kept", async () => {
  const rows = schema("pii-masker").properties.data.prefill;
  const A = fakeActor({ data: rows });
  const r = await runActor("mask", A);
  const text = JSON.stringify(A.out.pushed);
  for (const raw of ["jane.doe@example.com", "4111 1111 1111 1111", "203.0.113.42", "221B Baker Street", "Jane Doe", "010-1234-5678", "Kim Minsu"]) assert.ok(!text.includes(raw), raw);
  assert.equal(A.out.pushed[0].address.ip, "203.0.*.*");
  assert.equal(A.out.pushed[0].address.street, "221B ***");
  assert.equal(A.out.pushed[0].customer, "J*** ***");
  assert.equal(r.scanNested, true);
  assert.deepEqual(A.out.charges, [{ eventName: EVENTS.mask, count: 2 }]);
  assert.ok(!JSON.stringify(A.out.kv.OUTPUT).includes("jane.doe@example.com"), "report has no original values");
});

test("masker: hash mode is stable with salt; product names are not treated as people", () => {
  const rows = [{ email: "a@b.com", productName: "Blue Mug", contact: { fullName: "Lee Jiwoo" } }, { email: "a@b.com", productName: "Red Cap", contact: { fullName: "Lee Jiwoo" } }];
  const { items } = maskRows(rows, { mode: "hash", salt: "s3cret" });
  assert.equal(items[0].email, items[1].email);
  assert.match(items[0].email, /^h_[0-9a-f]{16}$/);
  assert.equal(items[0].productName, "Blue Mug");
  assert.notEqual(items[0].contact.fullName, "Lee Jiwoo");
  const off = maskRows(rows, { scanNested: false });
  assert.equal(off.report.scanNested, false);
});

test("cleaner options map to the engine", () => {
  const { items } = cleanRows([{ "Created At": "Dec 3, 2026", Active: "yes" }], { normalizeHeaders: "snake", standardizeBooleans: false });
  assert.deepEqual(items, [{ created_at: "2026-12-03", active: "yes" }]);
});

test("actor packages are complete and engine copies are current", () => {
  assert.deepEqual(buildApify({ check: true }), []);
  for (const a of ACTORS) {
    const dir = new URL(`../apify/${a}/`, import.meta.url);
    const actor = JSON.parse(readFileSync(new URL(".actor/actor.json", dir)));
    assert.equal(actor.actorSpecification, 1);
    assert.ok(actor.title && actor.description.length <= 300 && actor.input === "./input_schema.json");
    const s = schema(a);
    assert.equal(s.schemaVersion, 1);
    assert.ok(Array.isArray(s.properties.data.prefill) && s.properties.data.prefill.length, "prefill lets the default run succeed");
    const pkg = JSON.parse(readFileSync(new URL("package.json", dir)));
    assert.match(pkg.dependencies.apify, /^\^4\./);
    for (const f of ["Dockerfile", "README.md", "src/main.js", "src/lib/runner.js"]) assert.ok(existsSync(new URL(f, dir)), `${a}/${f}`);
    assert.match(readFileSync(new URL("src/main.js", dir), "utf8"), a === "pii-masker" ? /runActor\("mask"/ : /runActor\("clean"/);
  }
});
