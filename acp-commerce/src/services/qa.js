// 납품 전 자동 검수 (Self-QA): 결과물이 재파싱되는지, 행 수가 요약과 일치하는지, 크기 한도 이내인지 검증
import { loadTable, sha256 } from "./common.js";
import { residualPii } from "./pii.js";

const IMAGE_QA = new Set(["original-check", "original-lock", "smart-logo-basic", "smart-logo-pro", "selective-edit", "brand-batch"]);

export function qaCheck(service, result, { maxDeliverableBytes }) {
  const checks = [];
  const push = (name, passed, detail) => checks.push({ name, passed, ...(detail ? { detail } : {}) });

  if (service === "pii-mask") {
    // 원본 개인정보 잔존 여부 재검사 (납품물 전체 대상). 하나라도 남으면 납품 금지
    const left = residualPii(JSON.stringify(result));
    push("no_residual_pii", left.length === 0, left.length ? `residual: ${[...new Set(left)].join(",")}` : undefined);
    try {
      const reparsed = loadTable(result.output.data, result.output.format, { maxInputBytes: Infinity, maxRows: Infinity });
      push("row_count_match", reparsed.records.length === result.summary.rowsIn);
    } catch (e) { push("output_reparse", false, e.message); }
  }
  if (service === "data-clean" || service === "data-transform") {
    const out = result.output;
    try {
      const reparsed = loadTable(out.data, out.format, { maxInputBytes: Infinity, maxRows: Infinity });
      push("output_reparse", true);
      push("row_count_match", reparsed.records.length === out.rows && out.rows === result.summary.rowsOut, `${reparsed.records.length}/${out.rows}`);
      const header = reparsed.columns;
      if (out.format === "csv" || out.format === "tsv") push("header_unique", new Set(header).size === header.length);
    } catch (e) {
      push("output_reparse", false, e.message);
    }
    if (service === "data-clean") push("rows_not_increased", result.summary.rowsOut <= result.summary.rowsIn);
  }
  if (service === "data-validate") {
    const s = result.summary;
    const sumByRule = Object.values(result.errorsByRule).reduce((a, b) => a + b, 0);
    push("error_count_consistent", sumByRule === s.errorCount, `${sumByRule}/${s.errorCount}`);
    push("score_in_range", s.qualityScore >= 0 && s.qualityScore <= 100);
    push("valid_flag_consistent", s.valid === (s.errorCount === 0));
  }
  if (service === "schema-infer") {
    const sc = result.jsonSchema;
    push("schema_shape", sc?.type === "array" && sc.items?.type === "object" && typeof sc.items.properties === "object");
    push("required_subset", (sc?.items?.required || []).every((k) => k in sc.items.properties));
    push("validation_schema_columns", Object.keys(result.validationSchema?.columns || {}).length === Object.keys(sc?.items?.properties || {}).length);
  }
  if (service === "json-repair") {
    let ok = true;
    try { ok = JSON.stringify(JSON.parse(result.json)) === JSON.stringify(result.data); } catch { ok = false; }
    push("output_is_valid_json", ok);
    push("schema_flag_consistent", result.summary.schemaValid === null || result.summary.schemaValid === (result.schemaErrors.length === 0));
  }
  if (service === "trade-log-normalize") {
    const sm = result.summary;
    try {
      const reparsed = loadTable(result.output.data, result.output.format, { maxInputBytes: Infinity, maxRows: Infinity });
      push("row_count_match", reparsed.records.length === sm.tradesOut && sm.tradesOut === result.output.rows);
    } catch (e) { push("output_reparse", false, e.message); }
    push("rows_accounted", sm.tradesOut + sm.duplicatesRemoved + sm.invalidRows === sm.rowsIn);
    const posSum = result.positions.reduce((a, p) => a + p.realizedPnl, 0);
    push("pnl_totals_consistent", Math.abs(posSum - sm.realizedPnl) <= 1e-6 * Math.max(1, Math.abs(sm.realizedPnl)));
    if (!result.realizedLotsTruncated) {
      const lotSum = result.realizedLots.reduce((a, l) => a + l.pnl, 0);
      push("lots_match_pnl", Math.abs(lotSum - sm.realizedPnl) <= 1e-6 * Math.max(1, Math.abs(sm.realizedPnl)) + 1e-8 * result.realizedLots.length);
    }
    push("no_negative_open_qty", result.positions.every((p) => p.openQty >= -1e-9));
  }
  if (service === "crypto-trade-receipt" || service === "crypto-gains-schedule" || service === "deemed-cost-snapshot") {
    const sm = result.summary;
    push("rows_accounted", sm.rowsIn === 0 || sm.posted + sm.duplicatesRemoved + sm.invalidRows + sm.backdatedSkipped === sm.rowsIn);
    push("ledger_state_hash", result.ledger?.stateHash === sm.stateHash && result.ledger.seq === sm.ledgerSeq);
    if (!result.receiptsTruncated && result.receipts.length) {
      let ok = true;
      for (let i = 1; i < result.receipts.length; i++) if (result.receipts[i].prevHash !== result.receipts[i - 1].hash) ok = false;
      push("receipt_chain_linked", ok && result.receipts[result.receipts.length - 1].hash === sm.lastHash);
      const g = result.receipts.reduce((a, r) => a + (r.gain || 0), 0);
      push("gain_totals_consistent", Math.abs(g - sm.realizedGain) <= 1e-6 * Math.max(1, Math.abs(sm.realizedGain)));
    }
    push("disclaimer_present", /Not tax, legal or investment advice/.test(result.disclaimer || ""));
    push("no_negative_open_qty", Object.values(result.ledger.positions).every((p) => p.avgQty >= -1e-9 && p.lots.every((l) => l.qty >= -1e-9)));
  }
  if (service === "listen-ready") {
    const sm = result.summary;
    const norm = (x) => x.replace(/\s+/g, " ").trim();
    push("chunks_cover_script", norm(result.chunks.map((c) => c.text).join(" ")) === norm(result.script));
    push("chunk_size_limit", result.chunks.every((c) => c.chars === c.text.length && c.chars <= sm.maxChunkChars));
    push("no_markup_residue", !/(\*\*|```|\]\(|<\/?[a-zA-Z][^>]*>|^#{1,6}\s|https?:\/\/)/m.test(result.script));
    push("stats_consistent", sm.chunks === result.chunks.length && sm.charsSpoken === result.script.length && sm.sections === result.sections.length);
    if (result.chunks.some((c) => c.ssml !== undefined)) push("ssml_well_formed", result.chunks.every((c) => /^<speak[\s>][\s\S]*<\/speak>$/.test(c.ssml) && !/&(?!(amp|lt|gt|quot|apos);)/.test(c.ssml)));
    push("naturalness_scored", Number.isFinite(result.naturalness?.score) && result.summary.naturalnessScore === result.naturalness.score);
    if (result.player) push("player_embeds_script", typeof result.player.data === "string" && result.player.data.startsWith("<!doctype html>") && result.player.data.split("</script>").length === 3);
  }
  if (service === "deliverable-verifier") {
    const req = result.checks.filter((c) => c.severity === "required");
    push("verdict_consistent", result.verdict === (req.every((c) => c.passed) ? "pass" : "fail"));
    push("recommendation_consistent", result.recommendation === (result.verdict === "pass" ? "approve" : "reject"));
  }
  if (service === "receipt-qa") {
    const sm = result.summary, rs = result.results;
    push("documents_accounted", rs.length === sm.documents && sm.pass + sm.review + sm.fail === sm.documents);
    push("verdict_consistent", rs.every((r) => r.verdict === (r.issues.some((i) => i.severity === "error") ? "FAIL" : r.issues.some((i) => i.severity === "warn") ? "REVIEW" : "PASS")));
    push("review_queue_complete", result.reviewQueue.length === sm.review + sm.fail);
    push("csv_rows", result.output.data.split("\n").length === rs.length + 1);
  }
  if (service === "explorer-export") {
    const sm = result.summary, L = result.ledger;
    push("ledger_rows", L.length === sm.ledgerRows && result.output.rows === L.length);
    push("csv_rows", result.output.data.trimEnd().split("\n").length === L.length + 1);
    push("fee_rows", L.filter((l) => l.kind === "fee").length === sm.feeTransactions);
    push("per_asset_net", result.perAsset.every((a) => Math.abs(L.filter((l) => l.asset === a.asset).reduce((s, l) => s + l.amount, 0) - a.net) < 1e-9));
    push("swaps_marked", result.swaps.every((s) => L.some((l) => l.hash === s.txHash && l.kind === "swap_in") && L.some((l) => l.hash === s.txHash && l.kind === "swap_out")));
    push("issue_counts", sm.errors + sm.warnings + sm.info === result.issues.length);
  }
  if (service === "price-feed-check") {
    const sm = result.summary, ss = result.symbols;
    push("symbols_accounted", ss.length === sm.symbols && sm.pass + sm.review + sm.fail === sm.symbols);
    push("verdict_consistent", ss.every((s) => { const m = result.issues.filter((i) => i.symbol === s.symbol); return s.verdict === (m.some((i) => i.severity === "error") ? "FAIL" : m.some((i) => i.severity === "warn") ? "REVIEW" : "PASS"); }));
    push("issue_counts", sm.errors + sm.warnings + sm.info === result.issues.length);
    push("csv_rows", result.output.data.trimEnd().split("\n").length === result.issues.length + 1);
  }
  if (service === "context-pack") {
    const o = result.output;
    try {
      let rows;
      if (o.format === "columnar") { const j = JSON.parse(o.data); rows = j.rows.length; push("columnar_shape", j.rows.every((r) => r.length === j.columns.length)); }
      else if (o.format === "markdown") rows = o.data.trim().split("\n").length - 2;
      else rows = loadTable(o.data, o.format, { maxInputBytes: Infinity, maxRows: Infinity }).records.length;
      push("row_count_match", rows === o.rows && o.rows === result.summary.rowsOut, `${rows}/${o.rows}`);
    } catch (e) { push("output_reparse", false, e.message); }
    push("rows_not_increased", result.summary.rowsOut <= result.summary.rowsIn);
  }
  if (service.startsWith("korea-")) {
    const links = [...(result.recentFilings || []), ...(result.events || []), ...(result.largeShareholdings || []), ...(result.insiderOwnership || [])];
    push("source_links", links.every((x) => /^\d{14}$/.test(x.receiptNo) && x.url.endsWith(x.receiptNo)), `${links.length} items`);
    push("company_identified", /^\d{8}$/.test(result.summary?.corpCode || ""));
    push("disclaimer_present", (result.notes || []).some((n) => /Not investment advice/.test(n)));
    if (service === "korea-financials") push("statements_present", result.lineItems > 0 && Object.keys(result.statements || {}).length > 0, `${result.lineItems} lines`);
  }
  if (service === "listing-audit") {
    const s = result.summary;
    push("score_in_range", s.score >= 0 && s.score <= 100);
    push("issue_count_consistent", s.issues === result.issues.length);
    const ord = { critical: 0, high: 1, medium: 2, low: 3 };
    push("issues_sorted", result.issues.every((x, i, a) => i === 0 || ord[a[i - 1].severity] <= ord[x.severity]));
  }
  if (service === "data-diff") {
    const d = result.summary;
    push("compare_rows_reconcile", d.added + d.changed + d.unchanged === d.rowsCompare, `${d.added}+${d.changed}+${d.unchanged}/${d.rowsCompare}`);
    push("base_rows_reconcile", d.removed + d.changed + d.unchanged === d.rowsBase, `${d.removed}+${d.changed}+${d.unchanged}/${d.rowsBase}`);
  }
  if (IMAGE_QA.has(service)) {
    const imgs = result.images || [];
    push("images_delivered", imgs.length > 0 && imgs.every((i) => (i.url || i.dataUri) && /^[0-9a-f]{64}$/.test(i.sha256)), `${imgs.length} images`);
    const v = result.summary?.verdict;
    if (service === "original-check") push("verdict_valid", v === "PASS" || v === "FAIL");
    else if (service === "brand-batch") push("batch_all_passed", result.summary.passed === result.summary.total, `${result.summary.passed}/${result.summary.total}`);
    else push("engine_verified", v === "PASS" && result.result?.verification?.passed === true);
    if (service === "original-lock") push("protect_pixels_identical", result.summary.pixelMatchRatio === 1 && result.result.verification.protect_sha256_original === result.result.verification.protect_sha256_result);
    push("inputs_not_retained", result.privacy?.inputsDeleted === true && result.privacy?.externalAi === false);
  }
  const size = Buffer.byteLength(JSON.stringify(result));
  push("deliverable_size_limit", size <= maxDeliverableBytes, `${size}B / ${maxDeliverableBytes}B`);
  return { passed: checks.every((c) => c.passed), checks };
}

/** ACP 납품물(문자열) 생성: 결과 + 검수 + 해시. 구매자가 해시로 무결성 확인 가능 */
export function buildDeliverable({ jobId, service, version, result, qa }) {
  const body = { service, version, jobId, generatedAt: new Date().toISOString(), qa, ...result };
  const payload = JSON.stringify(body);
  return { text: JSON.stringify({ ...body, sha256: sha256(payload) }), sha256: sha256(payload) };
}
