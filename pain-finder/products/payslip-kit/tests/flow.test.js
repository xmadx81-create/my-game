// 실행: node pain-finder/products/payslip-kit/tests/flow.test.js
// 구글 서비스(SpreadsheetApp·DriveApp·MailApp·UrlFetchApp)를 메모리 가짜 객체로 바꿔
// 메뉴 동작 전체 흐름을 시험합니다. 실제 구글시트 실행 검증을 대신하지는 않습니다.
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

function makeSheet(name, rows) {
  let data = rows ? rows.map(r => r.slice()) : [];
  const disp = v => (v instanceof Date ? v.toISOString().slice(0, 10) : String(v === undefined || v === null ? '' : v));
  const sh = {
    name, data: () => data,
    getDataRange: () => ({ getValues: () => data.map(r => r.slice()), getDisplayValues: () => data.map(r => r.map(disp)) }),
    clear: () => { data = []; },
    getLastRow: () => data.length,
    getSheetId: () => name.length,
    setColumnWidth: () => {},
    appendRow: r => { data.push(r.map(v => (typeof v === 'string' && v.startsWith("'")) ? v.slice(1) : v)); },
    getRange: (r, c, nr, nc) => {
      const rng = {
        setValues: vals => { vals.forEach((row, i) => { data[r - 1 + i] = data[r - 1 + i] || []; row.forEach((v, j) => { data[r - 1 + i][c - 1 + j] = v; }); }); return rng; },
        getDisplayValues: () => data.slice(r - 1, r - 1 + nr).map(row => row.slice(c - 1, c - 1 + nc).map(disp)),
        setFontSize: () => rng, setFontWeight: () => rng, setNumberFormat: () => rng,
      };
      return rng;
    },
  };
  return sh;
}

function setup(listRows, settingOver) {
  const setting = [['항목', '값'], ['회사명', '가상상사'], ['귀속연월', new Date('2026-12-01T00:00:00Z')], ['지급일', '2026-12-25'],
    ['PDF 폴더', '시험폴더'], ['메일 제목', '[{회사명}] {귀속연월} 임금명세서'], ['메일 본문', '{성명}님 첨부 확인 바랍니다.'],
    ['시험 수신 주소', 'test@example.com']];
  (settingOver || []).forEach(([k, v]) => { setting.find(r => r[0] === k)[1] = v; });
  const sheets = {
    '설정': makeSheet('설정', setting),
    '명단': makeSheet('명단', listRows),
    '항목': makeSheet('항목', [['항목', '구분', '영문', '계산방법', '검산식'],
      ['기본급', '지급', 'Base pay', '', ''], ['연장근로수당', '지급', 'Overtime', '{연장시간}시간 × {통상시급}원 × 1.5', '{연장시간}*{통상시급}*1.5'],
      ['국민연금', '공제', 'Pension', '', '']]),
  };
  const sent = [], files = [], alerts = [];
  const ss = {
    getId: () => 'SSID',
    getSheetByName: n => sheets[n] || null,
    insertSheet: n => (sheets[n] = makeSheet(n)),
  };
  const ctx = {
    SpreadsheetApp: {
      getActiveSpreadsheet: () => ss, flush: () => {},
      getUi: () => ({ alert: (...a) => { alerts.push(a.filter(x => typeof x === 'string').join(' | ')); return 'YES'; },
                      Button: { YES: 'YES' }, ButtonSet: { OK: 'OK', YES_NO: 'YES_NO' } }),
    },
    Utilities: { formatDate: (d, tz, f) => f === 'yyyy-MM' ? d.toISOString().slice(0, 7) : f === 'yyyy-MM-dd' ? d.toISOString().slice(0, 10) : d.toISOString() },
    MailApp: { getRemainingDailyQuota: () => 100, sendEmail: m => sent.push(m) },
    UrlFetchApp: { fetch: () => ({ getResponseCode: () => 200, getBlob: () => ({ setName(n) { this.name = n; return this; } }) }) },
    ScriptApp: { getOAuthToken: () => 'tok' },
    DriveApp: {
      getFoldersByName: () => ({ hasNext: () => false }),
      createFolder: n => ({ getName: () => n, createFile: b => { const f = { getUrl: () => 'https://drive/' + b.name, getBlob: () => b, name: b.name }; files.push(f); return f; } }),
    },
  };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8'), ctx);
  return { ctx, sheets, sent, files, alerts };
}

const H = ['사번', '성명', '생년월일', '이메일', '언어', '기본급', '연장근로수당', '연장시간', '통상시급', '국민연금'];
const good = [H,
  ['E001', '홍가상', '1990-01-01', 'e1@example.com', 'KO', 2500000, 179430, 10, 11962, 112500],
  ['E002', '김가상', '1992-02-02', 'e2@example.com', 'KO+EN', 2300000, 0, 0, 11000, 103500]];

let n = 0;
function t(name, fn) { fn(); n++; console.log('  ok', name); }

t('검수: 날짜로 바뀐 귀속연월도 2026-12로 읽고 오류 0건', () => {
  const e = setup(good);
  e.ctx.runCheck();
  const rows = e.sheets['검수결과'].data();
  assert.strictEqual(rows[1][0], '정상', JSON.stringify(rows));
});

t('PDF 일괄 생성: 2건, 발송 0건, 파일명 규칙', () => {
  const e = setup(good);
  e.ctx.runMakePdfs();
  assert.strictEqual(e.files.length, 2);
  assert.strictEqual(e.sent.length, 0);
  assert.strictEqual(e.files[0].name, '2026-12_E001_홍가상_임금명세서.pdf');
});

t('시험 발송: 시험 주소로 1통만', () => {
  const e = setup(good);
  e.ctx.runTestSend();
  assert.strictEqual(e.sent.length, 1);
  assert.strictEqual(e.sent[0].to, 'test@example.com');
  assert.strictEqual(e.sent[0].subject, '[가상상사] 2026-12 임금명세서');
});

t('실제 발송 후 재실행: 중복 발송 없음', () => {
  const e = setup(good);
  e.ctx.runSend();
  assert.deepStrictEqual(e.sent.map(m => m.to), ['e1@example.com', 'e2@example.com']);
  assert.ok(e.sent.every(m => m.attachments.length === 1));
  e.ctx.runSend();
  assert.strictEqual(e.sent.length, 2, '두 번째 실행에서 다시 보냄');
  assert.ok(e.alerts.some(a => a.includes('보낼 대상이 없습니다')));
  const log = e.sheets['발송이력'].data();
  assert.strictEqual(log.filter(r => r[7] === '발송').length, 2);
  assert.strictEqual(log[1][1], '2026-12');
});

t('명단 추가 후 발송: 새 사람만', () => {
  const e = setup(good);
  e.ctx.runSend();
  e.sheets['명단'].data().push(['E003', '이가상', '1993-03-03', 'e3@example.com', 'KO', 2400000, 0, 0, 11500, 108000]);
  e.ctx.runSend();
  assert.deepStrictEqual(e.sent.map(m => m.to), ['e1@example.com', 'e2@example.com', 'e3@example.com']);
});

t('검수 오류가 있으면 PDF·발송 중단', () => {
  const bad = good.map(r => r.slice()); bad[2][3] = 'not-an-email';
  const e = setup(bad);
  e.ctx.runSend();
  assert.strictEqual(e.sent.length, 0);
  assert.strictEqual(e.files.length, 0);
  assert.ok(e.alerts.some(a => a.includes('검수 오류')));
});

t('시험 주소 미입력이면 시험 발송 안 함', () => {
  const e = setup(good, [['시험 수신 주소', '']]);
  e.ctx.runTestSend();
  assert.strictEqual(e.sent.length, 0);
});

console.log(`\n${n}개 흐름 시험 통과`);
