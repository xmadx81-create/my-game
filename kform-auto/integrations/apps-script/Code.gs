/**
 * K-Form Sheets — 구글시트 행 데이터를 한글(HWPX) 문서로 일괄 생성
 * ------------------------------------------------------------------
 * 사용 3단계
 *   1) 메뉴 [K-Form] > 설정 : API 주소·API 키 입력, HWPX/HWP 양식 업로드
 *   2) 시트 1행에 양식 항목명(상호, 작성일자, 품목, 수량, 단가 …)을 머리글로 입력
 *   3) 메뉴 [K-Form] > 문서 생성 (선택 행 / 미생성 전체)
 *
 * 동작
 *   - 같은 '견적번호(또는 문서키)'의 연속 행은 한 문서의 품목으로 묶습니다.
 *   - 결과 HWPX는 Google Drive 'K-Form 결과' 폴더에 저장되고, 시트의 [K-Form 상태] 열에
 *     성공/오류, 파일 링크, 생성 시각이 기록됩니다. 이력은 '_K-Form 이력' 시트에 누적됩니다.
 *   - 한 번 실행에 최대 BATCH_LIMIT 건(실행시간 6분 제한 대비). 남은 건은 다시 실행하면 이어서 생성합니다.
 *   - 공급가액·세액·합계는 비워 두면 서버 엔진이 계산하며, 입력값과 계산이 다르면 오류로 표시합니다.
 *
 * [수정 위치] 아래 CONFIG 블록만 필요에 따라 바꾸면 됩니다.
 */

// ======================= [수정 위치] CONFIG =======================
var CONFIG = {
  BATCH_LIMIT: 50,                 // 1회 실행 최대 문서 수
  STATUS_HEADER: 'K-Form 상태',     // 상태 기록 열 머리글(없으면 자동 추가)
  LINK_HEADER: 'K-Form 파일',       // 파일 링크 열 머리글
  GROUP_KEYS: ['문서키', '견적번호', '문서번호', '발주번호'],
  FOLDER_NAME: 'K-Form 결과',
  HISTORY_SHEET: '_K-Form 이력'
};
// =================================================================

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('K-Form')
    .addItem('설정 / 양식 등록', 'showSidebar')
    .addSeparator()
    .addItem('선택한 행 문서 생성', 'generateSelected')
    .addItem('미생성 행 전체 문서 생성', 'generatePending')
    .addItem('미리보기(첫 문서, 과금 없음)', 'previewFirst')
    .addSeparator()
    .addItem('이번 달 사용량', 'showUsage')
    .addToUi();
}

function onInstall(e) { onOpen(e); }

// ---------------- 설정 ----------------
function props_() { return PropertiesService.getUserProperties(); }

function getSettings() {
  var p = props_();
  return {
    apiUrl: p.getProperty('KFORM_API_URL') || '',
    apiKey: p.getProperty('KFORM_API_KEY') ? '********' : '',
    templateId: p.getProperty('KFORM_TEMPLATE_ID') || '',
    templateName: p.getProperty('KFORM_TEMPLATE_NAME') || '',
    pattern: p.getProperty('KFORM_PATTERN') || '{상호}_{작성일자}',
    fields: JSON.parse(p.getProperty('KFORM_FIELDS') || '[]')
  };
}

function saveSettings(s) {
  var p = props_();
  if (s.apiUrl) p.setProperty('KFORM_API_URL', String(s.apiUrl).replace(/\/+$/, ''));
  if (s.apiKey && s.apiKey !== '********') p.setProperty('KFORM_API_KEY', s.apiKey);
  if (s.pattern !== undefined) p.setProperty('KFORM_PATTERN', s.pattern);
  return getSettings();
}

function showSidebar() {
  var html = HtmlService.createHtmlOutputFromFile('Sidebar').setTitle('K-Form 설정');
  SpreadsheetApp.getUi().showSidebar(html);
}

// ---------------- API 호출 ----------------
function api_(method, path, payload, opts) {
  var p = props_();
  var base = p.getProperty('KFORM_API_URL');
  var key = p.getProperty('KFORM_API_KEY');
  if (!base || !key) throw new Error('설정에서 API 주소와 키를 먼저 입력하세요.');
  var params = {
    method: method,
    headers: { 'X-API-Key': key },
    muteHttpExceptions: true
  };
  if (opts && opts.multipart) {
    params.payload = payload;               // { file: Blob }
  } else if (payload !== undefined) {
    params.contentType = 'application/json';
    params.payload = JSON.stringify(payload);
  }
  var res = UrlFetchApp.fetch(base + path, params);
  var code = res.getResponseCode();
  var ctype = (res.getHeaders()['Content-Type'] || '');
  if (code >= 400) {
    var msg = res.getContentText();
    try {
      var j = JSON.parse(msg);
      var e = j.error || j.detail || j;
      msg = (e.message || JSON.stringify(e)) + (e.hint ? ' → ' + e.hint : '');
    } catch (ignore) {}
    throw new Error('[' + code + '] ' + msg);
  }
  return ctype.indexOf('application/json') >= 0 ? JSON.parse(res.getContentText()) : res.getBlob();
}

/** 사이드바에서 업로드한 양식(base64)을 서버에 등록 */
function uploadTemplate(base64, filename) {
  var blob = Utilities.newBlob(Utilities.base64Decode(base64), 'application/octet-stream', filename);
  var r = api_('post', '/v1/templates', { file: blob }, { multipart: true });
  var p = props_();
  p.setProperty('KFORM_TEMPLATE_ID', r.template_id);
  p.setProperty('KFORM_TEMPLATE_NAME', filename);
  var keys = r.schema.fields.map(function (f) { return f.key; });
  if (r.schema.items && r.schema.items.length) keys = keys.concat(r.schema.items[0].columns.map(function (c) { return c; }));
  p.setProperty('KFORM_FIELDS', JSON.stringify(keys));
  return { templateId: r.template_id, fields: keys, warnings: r.schema.warnings, conversion: r.conversion };
}

/** 인식된 항목명으로 현재 시트 1행 머리글을 만들어 줌(빈 시트일 때) */
function writeHeaders() {
  var sh = SpreadsheetApp.getActiveSheet();
  var keys = getSettings().fields;
  if (!keys.length) throw new Error('먼저 양식을 등록하세요.');
  if (sh.getLastColumn() > 0 && sh.getRange(1, 1).getValue() !== '') throw new Error('1행이 비어 있지 않습니다. 빈 시트에서 실행하세요.');
  var hdr = ['견적번호'].concat(keys.filter(function (k) { return ['합계금액_한글', '공급가액', '세액', '합계금액', '번호', '금액'].indexOf(k) < 0; }));
  sh.getRange(1, 1, 1, hdr.length).setValues([hdr]).setFontWeight('bold');
  sh.setFrozenRows(1);
  return hdr;
}

// ---------------- 시트 읽기·묶기 ----------------
function ensureCol_(sh, header) {
  var lastCol = Math.max(sh.getLastColumn(), 1);
  var headers = sh.getRange(1, 1, 1, lastCol).getValues()[0];
  var idx = headers.indexOf(header);
  if (idx >= 0) return idx + 1;
  sh.getRange(1, lastCol + 1).setValue(header).setFontWeight('bold');
  return lastCol + 1;
}

function readSheet_(sh) {
  var statusCol = ensureCol_(sh, CONFIG.STATUS_HEADER);
  var linkCol = ensureCol_(sh, CONFIG.LINK_HEADER);
  var values = sh.getDataRange().getValues();
  var headers = values[0].map(String);
  var tz = Session.getScriptTimeZone();
  var rows = [];
  for (var r = 1; r < values.length; r++) {
    var obj = {}, empty = true;
    for (var c = 0; c < headers.length; c++) {
      var h = headers[c];
      if (!h || h === CONFIG.STATUS_HEADER || h === CONFIG.LINK_HEADER) continue;
      var v = values[r][c];
      if (v instanceof Date) v = Utilities.formatDate(v, tz, 'yyyy-MM-dd');
      if (v !== '' && v !== null) { obj[h] = v; empty = false; }
    }
    if (!empty) rows.push({ rowNum: r + 1, data: obj, status: String(values[r][statusCol - 1] || '') });
  }
  return { headers: headers, rows: rows, statusCol: statusCol, linkCol: linkCol };
}

/** 연속 행을 문서 단위로 묶음 → [{rowNums:[...], rows:[...]}] */
function groupRows_(rows, headers) {
  var gk = null;
  for (var i = 0; i < CONFIG.GROUP_KEYS.length; i++) if (headers.indexOf(CONFIG.GROUP_KEYS[i]) >= 0) { gk = CONFIG.GROUP_KEYS[i]; break; }
  var docs = [];
  rows.forEach(function (r) {
    var last = docs[docs.length - 1];
    var key = gk ? r.data[gk] : null;
    if (last && gk && key !== undefined && key !== '' && last.key === key && last.rowNums[last.rowNums.length - 1] === r.rowNum - 1) {
      last.rowNums.push(r.rowNum); last.rows.push(r.data);
    } else {
      docs.push({ key: key, rowNums: [r.rowNum], rows: [r.data] });
    }
  });
  return docs;
}

// ---------------- 생성 ----------------
function generateSelected() {
  var sh = SpreadsheetApp.getActiveSheet();
  var sel = sh.getActiveRange();
  var from = sel.getRow(), to = sel.getLastRow();
  run_(sh, function (r) { return r.rowNum >= from && r.rowNum <= to; });
}

function generatePending() {
  var sh = SpreadsheetApp.getActiveSheet();
  run_(sh, function (r) { return r.status.indexOf('성공') !== 0; });
}

function previewFirst() {
  var sh = SpreadsheetApp.getActiveSheet();
  var s = readSheet_(sh);
  var docs = groupRows_(s.rows, s.headers);
  if (!docs.length) throw new Error('데이터 행이 없습니다.');
  var tid = props_().getProperty('KFORM_TEMPLATE_ID');
  var r = api_('post', '/v1/templates/' + tid + '/preview', { data: rowsToDoc_(docs[0].rows) });
  var lines = r.report.filled.map(function (f) { return '• ' + f.key + ' = ' + f.value; });
  if (r.report.missing.length) lines.push('', '누락: ' + r.report.missing.join(', '));
  if (r.report.unused.length) lines.push('양식에 없는 열: ' + r.report.unused.join(', '));
  if (r.report.warnings.length) lines.push('', '경고: ' + r.report.warnings.join(' / '));
  lines.push('', '서식 보존 검증: ' + (r.verify.ok ? '통과' : '확인 필요 ' + r.verify.issues.join(', ')));
  SpreadsheetApp.getUi().alert('미리보기 (' + docs[0].rowNums.join(',') + '행)', lines.join('\n'), SpreadsheetApp.getUi().ButtonSet.OK);
}

/** 여러 행 → 서버 문서 데이터({필드..., items:[...]}) — 품목 열 판별은 서버 규칙과 동일 */
var ITEM_COLS = ['품목', '품명', '품목명', '규격', '단위', '수량', '단가', '금액', '번호'];
function rowsToDoc_(rows) {
  var doc = { items: [] };
  rows.forEach(function (row, i) {
    var item = {};
    Object.keys(row).forEach(function (k) {
      var isItem = ITEM_COLS.indexOf(k) >= 0 || k.indexOf('품목.') === 0;
      if (isItem) item[k.replace(/^품목\./, '')] = row[k];
      else if (i === 0 && k !== '문서키') doc[k] = row[k];
    });
    if (Object.keys(item).length) doc.items.push(item);
  });
  return doc;
}

function folder_() {
  var p = props_();
  var id = p.getProperty('KFORM_FOLDER_ID');
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) {} }
  var f = DriveApp.createFolder(CONFIG.FOLDER_NAME);
  p.setProperty('KFORM_FOLDER_ID', f.getId());
  return f;
}

function fileName_(pattern, doc, idx) {
  var name = String(pattern || '문서_{번호}').replace(/\{([^{}]+)\}/g, function (_, k) {
    return k === '번호' ? ('000' + idx).slice(-4) : (doc[k] !== undefined ? String(doc[k]) : '');
  });
  name = name.replace(/[\\\/:*?"<>|\r\n\t]+/g, '_').replace(/^[ ._]+|[ ._]+$/g, '') || ('문서_' + idx);
  return name.substring(0, 120) + '.hwpx';
}

function run_(sh, filter) {
  var started = Date.now();
  var p = props_();
  var tid = p.getProperty('KFORM_TEMPLATE_ID');
  if (!tid) throw new Error('먼저 [설정]에서 양식을 등록하세요.');
  var s = readSheet_(sh);
  var docs = groupRows_(s.rows.filter(filter), s.headers).slice(0, CONFIG.BATCH_LIMIT);
  if (!docs.length) { SpreadsheetApp.getUi().alert('생성할 행이 없습니다.'); return; }
  var folder = folder_();
  var pattern = p.getProperty('KFORM_PATTERN') || '{상호}_{작성일자}';
  var ss = SpreadsheetApp.getActive();
  var hist = ss.getSheetByName(CONFIG.HISTORY_SHEET);
  if (!hist) {
    hist = ss.insertSheet(CONFIG.HISTORY_SHEET);
    hist.appendRow(['시각', '시트', '행', '파일', '결과', '누락 항목', '경고']);
    ss.setActiveSheet(sh);
  }
  var ok = 0, fail = 0;
  for (var i = 0; i < docs.length; i++) {
    if (Date.now() - started > 5 * 60 * 1000) break; // 6분 제한 대비
    var d = docs[i];
    var data = rowsToDoc_(d.rows);
    var now = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd HH:mm');
    try {
      var r = api_('post', '/v1/templates/' + tid + '/documents?response=json', { data: data });
      var name = fileName_(pattern, data, i + 1);
      var file = folder.createFile(Utilities.newBlob(Utilities.base64Decode(r.content_base64), 'application/hwp+zip', name));
      var status = '성공 ' + now + (r.report.missing.length ? ' (누락 ' + r.report.missing.length + ')' : '') + (r.verify.ok ? '' : ' [검증 확인 필요]');
      d.rowNums.forEach(function (rn) {
        sh.getRange(rn, s.statusCol).setValue(status);
        sh.getRange(rn, s.linkCol).setFormula('=HYPERLINK("' + file.getUrl() + '","' + name.replace(/"/g, '') + '")');
      });
      hist.appendRow([now, sh.getName(), d.rowNums.join(','), name, r.verify.ok ? '성공' : '검증확인', r.report.missing.join(', '), r.report.warnings.join(' / ')]);
      ok++;
    } catch (e) {
      d.rowNums.forEach(function (rn) { sh.getRange(rn, s.statusCol).setValue('오류 ' + now + ': ' + e.message); });
      hist.appendRow([now, sh.getName(), d.rowNums.join(','), '', '오류', '', e.message]);
      fail++;
    }
  }
  SpreadsheetApp.getActive().toast('성공 ' + ok + '건, 오류 ' + fail + '건' + (docs.length > ok + fail ? ' — 남은 건은 다시 실행하세요.' : ''), 'K-Form', 8);
}

function showUsage() {
  var u = api_('get', '/v1/usage');
  SpreadsheetApp.getUi().alert('이번 달 사용량: ' + u.month_used + ' / ' + u.month_limit + '건 (요금제: ' + u.plan + ')');
}
