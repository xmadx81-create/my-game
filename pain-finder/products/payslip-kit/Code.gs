/**
 * 임금명세서 일괄 작성·개인별 PDF·개별 발송 키트 — Google Apps Script
 * (MG13XMADX, v0.1.0, MIT)
 *
 * 흐름: [명단] 한 행 = 근로자 1명
 *   1. 검수(발송 없음)   : 필수값·이메일·중복·검산식·법정 기재사항 점검 → [검수결과] 시트
 *   2. PDF 일괄 생성     : 1명씩 [명세서] 시트를 그려 PDF로 저장 → [발송이력]
 *   3. 시험 발송         : 첫 번째 근로자 명세서를 [설정]의 시험 주소로만 1통 발송
 *   4. 실제 발송         : 같은 지급월에 이미 발송한 사람은 건너뜀(중복 발송 방지)
 *
 * 설치: 시트 [확장 프로그램] → [Apps Script] → 이 코드 전체 붙여넣기 → 저장 → 시트 새로고침
 *
 * 주의
 *  - 이 키트는 서식 작성·정리 도구입니다. 수당·4대보험·세액을 계산해 주지 않으며 노무·세무 자문을 대신하지 않습니다.
 *    금액은 사용자가 입력하고, 키트는 합계·검산·기재 형식만 점검합니다.
 *  - 임금명세서 기재사항(근로기준법 제48조 제2항, 같은 법 시행령 제27조의2)은 최신 법령으로 확인하십시오.
 *  - Apps Script만으로는 PDF 암호를 걸 수 없습니다. 개인정보가 담긴 메일이므로 수신 주소를 반드시 검수하십시오.
 */

// ============================================================
// [수정 위치] 시트 이름·고정 문구. 보통은 바꿀 필요가 없습니다.
// ============================================================
var CONFIG = {
  SHEET_SETTING: '설정',
  SHEET_LIST: '명단',
  SHEET_ITEMS: '항목',
  SHEET_SLIP: '명세서',
  SHEET_CHECK: '검수결과',
  SHEET_LOG: '발송이력',
  TIMEZONE: 'Asia/Seoul',
  // 명단 시트의 필수 열 이름(머리글과 정확히 같아야 합니다)
  COL_ID: '사번',
  COL_NAME: '성명',
  COL_BIRTH: '생년월일',
  COL_EMAIL: '이메일',
  COL_LANG: '언어',          // KO 또는 KO+EN (비우면 KO)
  CHECK_TOLERANCE: 10        // 검산식과 입력 금액 차이 허용(원)
};
// 설정 시트: A열 = 항목 이름, B열 = 값
var SETTING_KEYS = {
  company: '회사명',
  payMonth: '귀속연월',     // 예: 2026-12
  payDate: '지급일',
  folder: 'PDF 폴더',
  subject: '메일 제목',     // {성명} {귀속연월} {회사명} 사용 가능
  body: '메일 본문',
  testEmail: '시험 수신 주소'
};
var LABELS = {
  KO: { title: '임금명세서', company: '회사명', name: '성명', id: '사번', birth: '생년월일', month: '귀속연월',
        payDate: '지급일', pay: '지급 내역', ded: '공제 내역', item: '항목', amount: '금액(원)', method: '계산방법',
        payTotal: '임금 총액', dedTotal: '공제 총액', net: '실지급액' },
  EN: { title: 'Pay Statement', company: 'Company', name: 'Name', id: 'Employee ID', birth: 'Date of birth', month: 'Pay period',
        payDate: 'Pay date', pay: 'Earnings', ded: 'Deductions', item: 'Item', amount: 'Amount (KRW)', method: 'Calculation',
        payTotal: 'Gross pay', dedTotal: 'Total deductions', net: 'Net pay' }
};
// ============================================================

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('임금명세서')
    .addItem('1. 검수(발송 없음)', 'runCheck')
    .addItem('2. PDF 일괄 생성(발송 없음)', 'runMakePdfs')
    .addSeparator()
    .addItem('3. 시험 발송(시험 주소로 1통)', 'runTestSend')
    .addItem('4. 실제 발송', 'runSend')
    .addToUi();
}

// ---------------- 메뉴 동작 ----------------

function runCheck() {
  var ctx = loadContext_();
  var res = checkAll_(ctx);
  writeCheckSheet_(ctx.ss, res);
  SpreadsheetApp.getUi().alert('검수 완료',
    '대상 ' + res.count + '명 · 오류 ' + res.errors + '건 · 경고 ' + res.warnings + '건\n[' + CONFIG.SHEET_CHECK + '] 시트를 확인하세요.',
    SpreadsheetApp.getUi().ButtonSet.OK);
}

function runMakePdfs() {
  var ctx = loadContext_();
  if (!guardChecked_(ctx)) return;
  var folder = getOrCreateFolder_(ctx.setting.folder || '임금명세서_PDF');
  var made = 0;
  for (var i = 0; i < ctx.rows.length; i++) {
    var slip = computeSlip_(ctx.rows[i], ctx.items);
    var file = makePdf_(ctx, slip, folder);
    appendLog_(ctx.ss, slip, ctx.setting, '', file, 'PDF 생성', '');
    made++;
  }
  SpreadsheetApp.getUi().alert('PDF ' + made + '건을 "' + folder.getName() + '" 폴더에 저장했습니다. 발송은 하지 않았습니다.');
}

function runTestSend() {
  var ctx = loadContext_();
  if (!guardChecked_(ctx)) return;
  var to = String(ctx.setting.testEmail || '').trim();
  if (!isEmail_(to)) { SpreadsheetApp.getUi().alert('[설정] 시트의 "시험 수신 주소"를 입력하세요.'); return; }
  var slip = computeSlip_(ctx.rows[0], ctx.items);
  var folder = getOrCreateFolder_(ctx.setting.folder || '임금명세서_PDF');
  var file = makePdf_(ctx, slip, folder);
  sendMail_(to, ctx.setting, slip, file);
  appendLog_(ctx.ss, slip, ctx.setting, to, file, '시험 발송', '실제 수신자에게는 보내지 않음');
  SpreadsheetApp.getUi().alert('시험 발송 완료: ' + to + '\n(첫 번째 근로자 명세서, 실제 수신자에게는 보내지 않았습니다)');
}

function runSend() {
  var ui = SpreadsheetApp.getUi();
  var ctx = loadContext_();
  if (!guardChecked_(ctx)) return;
  var sent = sentKeys_(ctx.ss, ctx.setting.payMonth);
  var todo = [];
  for (var i = 0; i < ctx.rows.length; i++) {
    var key = sendKey_(ctx.setting.payMonth, ctx.rows[i][CONFIG.COL_ID]);
    if (!sent[key]) todo.push(ctx.rows[i]);
  }
  if (!todo.length) { ui.alert('이 귀속연월(' + ctx.setting.payMonth + ')에 보낼 대상이 없습니다. 모두 발송 이력이 있습니다.'); return; }
  var quota = MailApp.getRemainingDailyQuota();
  if (quota < todo.length) { ui.alert('오늘 남은 메일 발송 한도(' + quota + '통)가 대상(' + todo.length + '명)보다 적습니다. 내일 이어서 발송하세요.'); return; }
  var ans = ui.alert('실제 발송', ctx.setting.payMonth + ' 임금명세서를 ' + todo.length + '명에게 발송합니다.\n'
    + '(이미 발송한 ' + (ctx.rows.length - todo.length) + '명은 건너뜀)\n계속할까요?', ui.ButtonSet.YES_NO);
  if (ans !== ui.Button.YES) return;
  var folder = getOrCreateFolder_(ctx.setting.folder || '임금명세서_PDF');
  var ok = 0, fail = 0;
  for (var j = 0; j < todo.length; j++) {
    var slip = computeSlip_(todo[j], ctx.items);
    var to = String(todo[j][CONFIG.COL_EMAIL]).trim();
    try {
      var file = makePdf_(ctx, slip, folder);
      sendMail_(to, ctx.setting, slip, file);
      appendLog_(ctx.ss, slip, ctx.setting, to, file, '발송', '');
      ok++;
    } catch (e) {
      appendLog_(ctx.ss, slip, ctx.setting, to, null, '오류', String(e && e.message || e));
      fail++;
    }
  }
  ui.alert('발송 완료 ' + ok + '건, 오류 ' + fail + '건. [' + CONFIG.SHEET_LOG + '] 시트를 확인하세요.');
}

// ---------------- 순수 로직(시트에 의존하지 않음, 테스트 대상) ----------------

/** "1,234,000원" 같은 값을 숫자로. 빈칸은 null, 숫자가 아니면 NaN */
function parseNumber_(v) {
  if (v === '' || v === null || v === undefined) return null;
  if (typeof v === 'number') return v;
  var s = String(v).replace(/[,\s원₩]/g, '');
  if (s === '') return null;
  return /^-?\d+(\.\d+)?$/.test(s) ? Number(s) : NaN;
}

function isDate_(v) { return Object.prototype.toString.call(v) === '[object Date]' && !isNaN(v.getTime()); }

function isEmail_(s) {
  return /^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(String(s || '').trim());
}

/** "{연장시간}시간 × {통상시급}원 × 1.5" → 값 치환. 숫자는 천 단위 쉼표 */
function renderTemplate_(tpl, row) {
  return String(tpl || '').replace(/\{([^{}]+)\}/g, function (_, key) {
    var k = key.trim();
    if (!(k in row)) return '{' + k + '?}';
    var v = row[k];
    var n = parseNumber_(v);
    return (typeof n === 'number' && !isNaN(n)) ? formatNumber_(n) : String(v);
  });
}

function formatNumber_(n) {
  var neg = n < 0, s = String(Math.abs(n)).split('.');
  s[0] = s[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return (neg ? '-' : '') + s.join('.');
}

/**
 * 검산식 계산: 숫자, + - * / ( ), {열이름}만 허용. eval 사용 안 함.
 * 반환: {value} 또는 {error}
 */
function evalFormula_(expr, row) {
  var src = String(expr || '').trim();
  if (!src) return { error: '식 없음' };
  var tokens = [], m, re = /\s*(?:(\d+(?:\.\d+)?)|\{([^{}]+)\}|([+\-*/()×÷]))/y, pos = 0;
  while (pos < src.length) {
    re.lastIndex = pos;
    m = re.exec(src);
    if (!m) return { error: '허용되지 않는 문자: ' + src.slice(pos).trim().charAt(0) };
    pos = re.lastIndex;
    if (m[1] !== undefined) tokens.push({ t: 'n', v: Number(m[1]) });
    else if (m[2] !== undefined) {
      var key = m[2].trim();
      if (!(key in row)) return { error: '열 없음: ' + key };
      var n = parseNumber_(row[key]);
      if (n === null) n = 0;
      if (isNaN(n)) return { error: '숫자가 아님: ' + key };
      tokens.push({ t: 'n', v: n });
    } else tokens.push({ t: 'o', v: m[3] === '×' ? '*' : m[3] === '÷' ? '/' : m[3] });
    while (pos < src.length && /\s/.test(src.charAt(pos))) pos++;
  }
  var i = 0;
  function peek() { return tokens[i]; }
  function expr_() {
    var v = term_();
    while (peek() && peek().t === 'o' && (peek().v === '+' || peek().v === '-')) {
      var op = tokens[i++].v, r = term_();
      v = op === '+' ? v + r : v - r;
    }
    return v;
  }
  function term_() {
    var v = factor_();
    while (peek() && peek().t === 'o' && (peek().v === '*' || peek().v === '/')) {
      var op = tokens[i++].v, r = factor_();
      if (op === '/' && r === 0) throw new Error('0으로 나눔');
      v = op === '*' ? v * r : v / r;
    }
    return v;
  }
  function factor_() {
    var tk = tokens[i++];
    if (!tk) throw new Error('식이 끝남');
    if (tk.t === 'n') return tk.v;
    if (tk.v === '-') return -factor_();
    if (tk.v === '(') { var v = expr_(); var c = tokens[i++]; if (!c || c.v !== ')') throw new Error('괄호 불일치'); return v; }
    throw new Error('잘못된 위치의 기호 ' + tk.v);
  }
  try {
    var v = expr_();
    if (i !== tokens.length) return { error: '식 해석 실패' };
    return { value: v };
  } catch (e) { return { error: e.message }; }
}

/**
 * 항목 시트 행: {name, kind:'지급'|'공제', en, method, check}
 * 반환: 명세서 1장 데이터
 */
function computeSlip_(row, items) {
  var pays = [], deds = [], payTotal = 0, dedTotal = 0;
  for (var i = 0; i < items.length; i++) {
    var it = items[i];
    var amt = parseNumber_(row[it.name]);
    if (amt === null || isNaN(amt) || amt === 0) continue;
    var line = { name: it.name, en: it.en || '', amount: amt, method: it.method ? renderTemplate_(it.method, row) : '' };
    if (it.kind === '지급') { pays.push(line); payTotal += amt; }
    else if (it.kind === '공제') { deds.push(line); dedTotal += amt; }
  }
  return {
    id: String(row[CONFIG.COL_ID] || ''), name: String(row[CONFIG.COL_NAME] || ''),
    birth: row[CONFIG.COL_BIRTH], email: String(row[CONFIG.COL_EMAIL] || '').trim(),
    lang: String(row[CONFIG.COL_LANG] || 'KO').toUpperCase().replace(/\s/g, ''),
    pays: pays, deds: deds, payTotal: payTotal, dedTotal: dedTotal, net: payTotal - dedTotal
  };
}

/**
 * 전체 검수. 반환 {count, errors, warnings, lines:[[수준, 행, 사번, 성명, 내용]]}
 * 법정 기재사항(최신 기준 확인 필요): 성명, 생년월일 또는 사번, 지급일, 임금 총액,
 * 구성항목별 금액, 출근일수·시간에 따라 달라지는 항목의 계산방법, 공제 항목별 금액·총액
 */
function checkAll_(ctx) {
  var lines = [], errors = 0, warnings = 0;
  function add(level, r, row, msg) {
    lines.push([level, r, row ? String(row[CONFIG.COL_ID] || '') : '', row ? String(row[CONFIG.COL_NAME] || '') : '', msg]);
    if (level === '오류') errors++; else warnings++;
  }
  var s = ctx.setting;
  if (!s.company) add('오류', '설정', null, '회사명이 비어 있습니다.');
  if (!/^\d{4}-\d{2}$/.test(String(s.payMonth || ''))) add('오류', '설정', null, '귀속연월을 2026-12 형식으로 입력하세요.');
  if (!s.payDate) add('오류', '설정', null, '지급일이 비어 있습니다(법정 기재사항).');
  var headers = ctx.headers;
  [CONFIG.COL_ID, CONFIG.COL_NAME, CONFIG.COL_EMAIL].forEach(function (h) {
    if (headers.indexOf(h) < 0) add('오류', '명단', null, '필수 열이 없습니다: ' + h);
  });
  var itemNames = {};
  for (var k = 0; k < ctx.items.length; k++) {
    var it = ctx.items[k];
    if (it.kind !== '지급' && it.kind !== '공제') add('오류', '항목', null, '"' + it.name + '"의 구분은 지급 또는 공제여야 합니다.');
    if (headers.indexOf(it.name) < 0) add('경고', '항목', null, '"' + it.name + '" 열이 명단에 없습니다(0원으로 처리).');
    if (itemNames[it.name]) add('오류', '항목', null, '항목 이름 중복: ' + it.name);
    itemNames[it.name] = true;
  }
  var seenId = {}, seenEmail = {};
  for (var i = 0; i < ctx.rows.length; i++) {
    var row = ctx.rows[i], r = i + 2;
    var id = String(row[CONFIG.COL_ID] || '').trim();
    if (!String(row[CONFIG.COL_NAME] || '').trim()) add('오류', r, row, '성명이 비어 있습니다.');
    if (!id) add('오류', r, row, '사번이 비어 있습니다(중복 발송 방지에 사용).');
    else if (seenId[id]) add('오류', r, row, '사번 중복(' + seenId[id] + '행과 같음).');
    else seenId[id] = r;
    var em = String(row[CONFIG.COL_EMAIL] || '').trim().toLowerCase();
    if (!isEmail_(em)) add('오류', r, row, '이메일 형식이 아닙니다.');
    else if (seenEmail[em]) add('경고', r, row, '이메일이 ' + seenEmail[em] + '행과 같습니다. 다른 사람에게 명세서가 갈 수 있습니다.');
    else seenEmail[em] = r;
    if (headers.indexOf(CONFIG.COL_BIRTH) < 0 && !id) add('오류', r, row, '생년월일 또는 사번 중 하나는 있어야 합니다.');
    var lang = String(row[CONFIG.COL_LANG] || 'KO').toUpperCase().replace(/\s/g, '');
    if (lang !== 'KO' && lang !== 'KO+EN') add('경고', r, row, '언어는 KO 또는 KO+EN만 지원합니다(KO로 작성).');
    var slip = computeSlip_(row, ctx.items);
    for (var j = 0; j < ctx.items.length; j++) {
      var it2 = ctx.items[j];
      var raw = row[it2.name];
      var amt = parseNumber_(raw);
      if (amt !== null && isNaN(amt)) { add('오류', r, row, it2.name + ': 숫자가 아닙니다(' + raw + ').'); continue; }
      if (amt !== null && amt < 0) add('오류', r, row, it2.name + ': 음수 금액입니다.');
      if (amt && amt % 1 !== 0) add('경고', r, row, it2.name + ': 원 단위 미만 금액이 있습니다.');
      if (amt && it2.method && /\{[^{}]+\?\}/.test(renderTemplate_(it2.method, row))) {
        add('오류', r, row, it2.name + ': 계산방법에 필요한 열이 없습니다(' + it2.method + ').');
      }
      if (amt && it2.check) {
        var ev = evalFormula_(it2.check, row);
        if (ev.error) add('경고', r, row, it2.name + ': 검산식 계산 불가(' + ev.error + ').');
        else if (Math.abs(Math.round(ev.value) - amt) > CONFIG.CHECK_TOLERANCE) {
          add('경고', r, row, it2.name + ': 입력 ' + formatNumber_(amt) + '원 ≠ 검산 ' + formatNumber_(Math.round(ev.value)) + '원.');
        }
      }
    }
    if (slip.payTotal <= 0) add('오류', r, row, '지급 항목 금액이 없습니다.');
    if (slip.net < 0) add('오류', r, row, '공제 총액이 임금 총액보다 큽니다.');
  }
  if (!ctx.rows.length) add('오류', '명단', null, '대상자가 없습니다.');
  return { count: ctx.rows.length, errors: errors, warnings: warnings, lines: lines };
}

/** 발송 중복 판단 키 */
function sendKey_(payMonth, id) { return String(payMonth).trim() + '|' + String(id).trim(); }

/** 메일 제목·본문 치환 */
function fillMail_(tpl, setting, slip) {
  var map = { '성명': slip.name, '귀속연월': setting.payMonth, '회사명': setting.company, '사번': slip.id };
  return String(tpl || '').replace(/\{(성명|귀속연월|회사명|사번)\}/g, function (_, k) { return map[k] === undefined ? '' : String(map[k]); });
}

/** 파일 이름: 귀속연월_사번_성명_임금명세서.pdf (금지 문자 치환) */
function fileName_(setting, slip) {
  return (setting.payMonth + '_' + slip.id + '_' + slip.name + '_임금명세서.pdf')
    .replace(/[\\\/:*?"<>|]/g, '_').replace(/\s+/g, ' ').trim();
}

/** 명세서 화면 데이터(2차원 배열). 시트에 그대로 씁니다. */
function slipGrid_(setting, slip) {
  var ko = LABELS.KO, en = LABELS.EN, both = slip.lang === 'KO+EN';
  function L(k) { return both ? ko[k] + ' / ' + en[k] : ko[k]; }
  function N(line) { return both && line.en ? line.name + ' / ' + line.en : line.name; }
  var g = [];
  g.push([L('title') + ' (' + setting.payMonth + ')', '', '']);
  g.push([L('company'), setting.company, '']);
  g.push([L('name'), slip.name, '']);
  g.push([L('id'), slip.id, '']);
  if (slip.birth) g.push([L('birth'), slip.birth, '']);
  g.push([L('payDate'), setting.payDate, '']);
  g.push(['', '', '']);
  g.push([L('pay'), '', '']);
  g.push([L('item'), L('amount'), L('method')]);
  slip.pays.forEach(function (p) { g.push([N(p), p.amount, p.method]); });
  g.push([L('payTotal'), slip.payTotal, '']);
  g.push(['', '', '']);
  g.push([L('ded'), '', '']);
  g.push([L('item'), L('amount'), '']);
  slip.deds.forEach(function (d) { g.push([N(d), d.amount, d.method]); });
  g.push([L('dedTotal'), slip.dedTotal, '']);
  g.push(['', '', '']);
  g.push([L('net'), slip.net, '']);
  return g;
}

// ---------------- 시트·드라이브·메일 연동 ----------------

function loadContext_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var setting = {};
  var sv = ss.getSheetByName(CONFIG.SHEET_SETTING).getDataRange().getValues();
  var byLabel = {};
  sv.forEach(function (r) { byLabel[String(r[0]).trim()] = r[1]; });
  Object.keys(SETTING_KEYS).forEach(function (k) {
    var v = byLabel[SETTING_KEYS[k]];
    // 시트가 "2026-12"를 날짜로 자동 변환해도 원래 형식으로 되돌립니다.
    if (isDate_(v)) v = Utilities.formatDate(v, CONFIG.TIMEZONE, k === 'payMonth' ? 'yyyy-MM' : 'yyyy-MM-dd');
    setting[k] = String(v === undefined || v === null ? '' : v).trim();
  });

  var lv = ss.getSheetByName(CONFIG.SHEET_LIST).getDataRange().getValues();
  var headers = lv.length ? lv[0].map(function (h) { return String(h).trim(); }) : [];
  var tz = CONFIG.TIMEZONE, rows = [];
  for (var i = 1; i < lv.length; i++) {
    if (lv[i].join('') === '') continue;
    var o = {};
    headers.forEach(function (h, c) {
      var v = lv[i][c];
      o[h] = isDate_(v) ? Utilities.formatDate(v, tz, 'yyyy-MM-dd') : v;
    });
    rows.push(o);
  }
  var iv = ss.getSheetByName(CONFIG.SHEET_ITEMS).getDataRange().getDisplayValues();
  var items = [];
  for (var j = 1; j < iv.length; j++) {
    if (!String(iv[j][0]).trim()) continue;
    items.push({ name: String(iv[j][0]).trim(), kind: String(iv[j][1]).trim(), en: String(iv[j][2] || '').trim(),
                 method: String(iv[j][3] || '').trim(), check: String(iv[j][4] || '').trim() });
  }
  return { ss: ss, setting: setting, headers: headers, rows: rows, items: items };
}

/** 오류가 있으면 진행하지 않음 */
function guardChecked_(ctx) {
  var res = checkAll_(ctx);
  writeCheckSheet_(ctx.ss, res);
  if (res.errors > 0) {
    SpreadsheetApp.getUi().alert('검수 오류 ' + res.errors + '건이 있어 중단합니다. [' + CONFIG.SHEET_CHECK + '] 시트를 확인하세요.');
    return false;
  }
  return true;
}

function writeCheckSheet_(ss, res) {
  var sh = ss.getSheetByName(CONFIG.SHEET_CHECK) || ss.insertSheet(CONFIG.SHEET_CHECK);
  sh.clear();
  var out = [['수준', '행', '사번', '성명', '내용']].concat(res.lines.length ? res.lines : [['정상', '', '', '', '오류·경고 없음']]);
  sh.getRange(1, 1, out.length, 5).setValues(out);
  sh.getRange(1, 1, 1, 5).setFontWeight('bold');
  sh.appendRow(['검수 시각', Utilities.formatDate(new Date(), CONFIG.TIMEZONE, 'yyyy-MM-dd HH:mm'), '', '', '']);
}

function makePdf_(ctx, slip, folder) {
  var sh = ctx.ss.getSheetByName(CONFIG.SHEET_SLIP) || ctx.ss.insertSheet(CONFIG.SHEET_SLIP);
  sh.clear();
  var g = slipGrid_(ctx.setting, slip);
  sh.getRange(1, 1, g.length, 3).setValues(g);
  sh.getRange(1, 1).setFontSize(15).setFontWeight('bold');
  sh.getRange(1, 2, g.length, 1).setNumberFormat('#,##0');
  sh.setColumnWidth(1, 220); sh.setColumnWidth(2, 140); sh.setColumnWidth(3, 300);
  SpreadsheetApp.flush();
  var blob = exportSheetAsPdf_(ctx.ss, sh).setName(fileName_(ctx.setting, slip));
  return folder.createFile(blob);
}

function sendMail_(to, setting, slip, file) {
  MailApp.sendEmail({
    to: to,
    subject: fillMail_(setting.subject || '[{회사명}] {귀속연월} 임금명세서', setting, slip),
    body: fillMail_(setting.body || '{성명}님, {귀속연월} 임금명세서를 첨부합니다.', setting, slip),
    attachments: [file.getBlob()]
  });
}

function appendLog_(ss, slip, setting, to, file, status, note) {
  var sh = ss.getSheetByName(CONFIG.SHEET_LOG) || ss.insertSheet(CONFIG.SHEET_LOG);
  if (sh.getLastRow() === 0) sh.appendRow(['일시', '귀속연월', '사번', '성명', '수신 주소', '실지급액', '파일', '상태', '비고']);
  sh.appendRow([new Date(), "'" + setting.payMonth, "'" + slip.id, slip.name, to, slip.net, file ? file.getUrl() : '', status, note || '']);
}

/** 발송이력에서 '발송' 상태인 (귀속연월|사번) 모음 */
function sentKeys_(ss, payMonth) {
  var sh = ss.getSheetByName(CONFIG.SHEET_LOG);
  var keys = {};
  if (!sh || sh.getLastRow() < 2) return keys;
  var v = sh.getRange(2, 1, sh.getLastRow() - 1, 8).getDisplayValues();
  v.forEach(function (r) { if (r[7] === '발송' && r[1] === String(payMonth)) keys[sendKey_(r[1], r[2])] = true; });
  return keys;
}

/** 견적서 키트와 같은 방식: 시트 1장만 A4 세로 PDF */
function exportSheetAsPdf_(ss, sh) {
  var url = 'https://docs.google.com/spreadsheets/d/' + ss.getId() + '/export'
    + '?format=pdf&gid=' + sh.getSheetId()
    + '&size=A4&portrait=true&fitw=true&gridlines=false'
    + '&printtitle=false&sheetnames=false&pagenum=UNDEFINED'
    + '&top_margin=0.6&bottom_margin=0.6&left_margin=0.6&right_margin=0.6';
  var res = UrlFetchApp.fetch(url, { headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }, muteHttpExceptions: true });
  if (res.getResponseCode() !== 200) throw new Error('PDF 변환 실패(응답 코드 ' + res.getResponseCode() + ')');
  return res.getBlob();
}

function getOrCreateFolder_(name) {
  var it = DriveApp.getFoldersByName(name);
  return it.hasNext() ? it.next() : DriveApp.createFolder(name);
}

// node 테스트용(Apps Script에서는 무시됨)
if (typeof module !== 'undefined') {
  module.exports = { parseNumber_: parseNumber_, isEmail_: isEmail_, renderTemplate_: renderTemplate_, evalFormula_: evalFormula_,
    computeSlip_: computeSlip_, checkAll_: checkAll_, sendKey_: sendKey_, fillMail_: fillMail_, fileName_: fileName_,
    slipGrid_: slipGrid_, formatNumber_: formatNumber_, CONFIG: CONFIG };
}
