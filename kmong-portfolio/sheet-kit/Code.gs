/**
 * 견적서 자동 발행 시트 — Apps Script
 *
 * 기능
 *  1. 메뉴 [견적서 자동화] 추가
 *  2. 새 견적서: 견적번호 자동 부여(접두어-날짜-순번), 입력 칸 초기화
 *  3. PDF 저장: 입력 검증 → 견적서 시트만 PDF로 내보내 드라이브 폴더에 저장 → 발행 이력 기록
 *  4. 사용자 함수 =KOREAN_AMOUNT(금액) → "일금 ○○원정"
 *
 * 설치: 시트 메뉴 [확장 프로그램] → [Apps Script] → 이 코드 전체 붙여넣기 → 저장 → 시트 새로고침
 */

// ============================================================
// [수정 위치] 고객사 양식에 맞게 이 블록만 수정하세요.
// ============================================================
var CONFIG = {
  QUOTE_SHEET: '견적서',      // 견적서 시트 이름
  SETTING_SHEET: '설정',      // 설정 시트 이름
  HISTORY_SHEET: '발행이력',  // 발행 이력 시트 이름
  CELL_NO: 'B3',              // 견적번호 칸
  CELL_DATE: 'B4',            // 작성일자 칸
  CELL_CLIENT: 'B5',          // 수신(거래처) 칸
  ITEM_FIRST_ROW: 10,         // 품목 첫 행
  ITEM_LAST_ROW: 21,          // 품목 마지막 행
  COL_ITEM: 2,                // 품목 열(B)
  COL_QTY: 4,                 // 수량 열(D)
  COL_AMOUNT: 6,              // 금액 열(F)
  CELL_SUPPLY: 'F22',         // 공급가액 칸
  CELL_TAX: 'F23',            // 세액 칸
  CELL_TOTAL: 'F24',          // 합계금액 칸
  SETTING_PREFIX: 'B8',       // 설정 시트: 견적번호 접두어
  SETTING_FOLDER: 'B9',       // 설정 시트: PDF 저장 폴더 이름
  TIMEZONE: 'Asia/Seoul'
};
// ============================================================

/** 시트를 열 때 메뉴를 추가합니다. */
function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('견적서 자동화')
    .addItem('새 견적서 작성', 'newQuote')
    .addItem('PDF로 저장 + 이력 기록', 'savePdfAndRecord')
    .addSeparator()
    .addItem('발행 이력 보기', 'showHistory')
    .addToUi();
}

/** 견적번호를 새로 부여하고 입력 칸을 비웁니다. */
function newQuote() {
  var ui = SpreadsheetApp.getUi();
  var ans = ui.alert('새 견적서', '현재 입력 내용(수신·품목·수량)을 지우고 새 견적번호를 부여할까요?', ui.ButtonSet.YES_NO);
  if (ans !== ui.Button.YES) return;

  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(CONFIG.QUOTE_SHEET);
  var today = new Date();

  sh.getRange(CONFIG.CELL_NO).setValue(nextQuoteNo_(ss, today));
  sh.getRange(CONFIG.CELL_DATE).setValue(today);
  sh.getRange(CONFIG.CELL_CLIENT).clearContent();
  var n = CONFIG.ITEM_LAST_ROW - CONFIG.ITEM_FIRST_ROW + 1;
  sh.getRange(CONFIG.ITEM_FIRST_ROW, CONFIG.COL_ITEM, n, 1).clearContent();
  sh.getRange(CONFIG.ITEM_FIRST_ROW, CONFIG.COL_QTY, n, 1).clearContent();
  sh.getRange(CONFIG.CELL_CLIENT).activate();
}

/** 입력 검증 → PDF 저장 → 발행 이력 기록 */
function savePdfAndRecord() {
  var ui = SpreadsheetApp.getUi();
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(CONFIG.QUOTE_SHEET);
  SpreadsheetApp.flush();

  var problems = validateQuote_(sh);
  if (problems.length) {
    ui.alert('저장할 수 없습니다', problems.join('\n'), ui.ButtonSet.OK);
    return;
  }

  var no = String(sh.getRange(CONFIG.CELL_NO).getDisplayValue());
  var client = String(sh.getRange(CONFIG.CELL_CLIENT).getDisplayValue());
  var fileName = safeName_(no + '_' + client + '_견적서.pdf');

  var folder = getOrCreateFolder_(ss);
  if (folder.getFilesByName(fileName).hasNext()) {
    var ans = ui.alert('같은 이름의 PDF가 있습니다', fileName + '\n\n그래도 새로 저장할까요? (기존 파일은 지우지 않습니다)', ui.ButtonSet.YES_NO);
    if (ans !== ui.Button.YES) return;
  }

  var blob = exportSheetAsPdf_(ss, sh).setName(fileName);
  var file = folder.createFile(blob);

  ss.getSheetByName(CONFIG.HISTORY_SHEET).appendRow([
    no,
    sh.getRange(CONFIG.CELL_DATE).getValue(),
    client,
    sh.getRange(CONFIG.CELL_SUPPLY).getValue(),
    sh.getRange(CONFIG.CELL_TAX).getValue(),
    sh.getRange(CONFIG.CELL_TOTAL).getValue(),
    file.getUrl(),
    new Date()
  ]);

  ui.alert('저장 완료', '드라이브 폴더 "' + folder.getName() + '"에 저장했습니다.\n' + fileName, ui.ButtonSet.OK);
}

/** 발행 이력 시트로 이동합니다. */
function showHistory() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  ss.setActiveSheet(ss.getSheetByName(CONFIG.HISTORY_SHEET));
}

/**
 * 금액을 "일금 ○○원정"으로 표기합니다. (공문·견적서 관행: 일십·일백·일천 표기)
 * @param {number} value 금액
 * @return {string} 한글 금액
 * @customfunction
 */
function KOREAN_AMOUNT(value) {
  if (value === '' || value === null || value === undefined) return '';
  var n = Number(String(value).replace(/[^0-9.\-]/g, ''));
  if (isNaN(n)) return '';
  n = Math.floor(n);
  if (n < 0) return '음수 금액은 표기할 수 없습니다';
  if (n === 0) return '일금 영원정';
  var DIGITS = ['', '일', '이', '삼', '사', '오', '육', '칠', '팔', '구'];
  var SMALL = ['', '십', '백', '천'];
  var LARGE = ['', '만', '억', '조', '경'];
  var out = '';
  var group = 0;
  while (n > 0) {
    var chunk = n % 10000;
    n = Math.floor(n / 10000);
    if (chunk) {
      var s = '';
      for (var i = 0; i < 4; i++) {
        var d = chunk % 10;
        chunk = Math.floor(chunk / 10);
        if (d) s = DIGITS[d] + SMALL[i] + s;
      }
      out = s + LARGE[group] + out;
    }
    group++;
  }
  return '일금 ' + out + '원정';
}

// ---------------- 내부 함수 ----------------

/** 견적번호: 접두어-YYYYMMDD-순번(같은 날짜 발행 건수 + 1) */
function nextQuoteNo_(ss, date) {
  var prefix = String(ss.getSheetByName(CONFIG.SETTING_SHEET).getRange(CONFIG.SETTING_PREFIX).getDisplayValue() || 'Q');
  var ymd = Utilities.formatDate(date, CONFIG.TIMEZONE, 'yyyyMMdd');
  var head = prefix + '-' + ymd + '-';
  var hist = ss.getSheetByName(CONFIG.HISTORY_SHEET);
  var last = hist.getLastRow();
  var maxSeq = 0;
  if (last >= 2) {
    var nos = hist.getRange(2, 1, last - 1, 1).getDisplayValues();
    for (var i = 0; i < nos.length; i++) {
      var v = nos[i][0];
      if (v.indexOf(head) === 0) {
        var seq = parseInt(v.substring(head.length), 10);
        if (!isNaN(seq) && seq > maxSeq) maxSeq = seq;
      }
    }
  }
  return head + ('0' + (maxSeq + 1)).slice(-2);
}

/** 저장 전 확인: 수신·품목·수량·단가·합계 */
function validateQuote_(sh) {
  var problems = [];
  if (!sh.getRange(CONFIG.CELL_CLIENT).getDisplayValue()) problems.push('· 수신(거래처)을 입력하세요.');

  var n = CONFIG.ITEM_LAST_ROW - CONFIG.ITEM_FIRST_ROW + 1;
  var rows = sh.getRange(CONFIG.ITEM_FIRST_ROW, 1, n, CONFIG.COL_AMOUNT).getValues();
  var count = 0, sum = 0;
  for (var i = 0; i < rows.length; i++) {
    var item = rows[i][CONFIG.COL_ITEM - 1];
    var qty = rows[i][CONFIG.COL_QTY - 1];
    var amount = rows[i][CONFIG.COL_AMOUNT - 1];
    var r = CONFIG.ITEM_FIRST_ROW + i;
    if (item === '' && qty === '') continue;
    if (item === '') { problems.push('· ' + r + '행: 품목이 비어 있습니다.'); continue; }
    if (typeof qty !== 'number' || qty <= 0) { problems.push('· ' + r + '행: 수량을 숫자로 입력하세요.'); continue; }
    if (typeof amount !== 'number') { problems.push('· ' + r + '행: 품목 목록에 없는 품목이거나 단가가 없습니다.'); continue; }
    count++;
    sum += amount;
  }
  if (count === 0) problems.push('· 품목을 1개 이상 입력하세요.');

  var supply = sh.getRange(CONFIG.CELL_SUPPLY).getValue();
  if (count > 0 && supply !== sum) problems.push('· 공급가액(' + supply + ')이 품목 금액 합계(' + sum + ')와 다릅니다. 수식을 확인하세요.');
  return problems;
}

/** 견적서 시트만 A4 세로 PDF로 내보냅니다. */
function exportSheetAsPdf_(ss, sh) {
  var url = 'https://docs.google.com/spreadsheets/d/' + ss.getId() + '/export'
    + '?format=pdf&gid=' + sh.getSheetId()
    + '&size=A4&portrait=true&fitw=true&gridlines=false'
    + '&printtitle=false&sheetnames=false&pagenum=UNDEFINED'
    + '&top_margin=0.5&bottom_margin=0.5&left_margin=0.5&right_margin=0.5';
  var res = UrlFetchApp.fetch(url, {
    headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() },
    muteHttpExceptions: true
  });
  if (res.getResponseCode() !== 200) {
    throw new Error('PDF 변환 실패(응답 코드 ' + res.getResponseCode() + '). 잠시 후 다시 시도하세요.');
  }
  return res.getBlob();
}

/** 설정 시트의 폴더 이름으로 드라이브 폴더를 찾고, 없으면 만듭니다. */
function getOrCreateFolder_(ss) {
  var name = String(ss.getSheetByName(CONFIG.SETTING_SHEET).getRange(CONFIG.SETTING_FOLDER).getDisplayValue() || '견적서_PDF');
  var it = DriveApp.getFoldersByName(name);
  return it.hasNext() ? it.next() : DriveApp.createFolder(name);
}

/** 파일 이름에 쓸 수 없는 문자를 바꿉니다. */
function safeName_(s) {
  return s.replace(/[\\\/:*?"<>|]/g, '_').replace(/\s+/g, ' ').trim();
}
