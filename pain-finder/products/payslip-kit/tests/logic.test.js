// 실행: node pain-finder/products/payslip-kit/tests/logic.test.js
// 시트·드라이브·메일에 의존하지 않는 순수 로직만 시험합니다. (가상 인물·가상 금액)
const assert = require('assert');
const K = require('../Code.gs');

let n = 0;
function t(name, fn) { fn(); n++; console.log('  ok', name); }

const items = [
  { name: '기본급', kind: '지급', en: 'Base pay', method: '', check: '' },
  { name: '연장근로수당', kind: '지급', en: 'Overtime', method: '{연장시간}시간 × {통상시급}원 × 1.5', check: '{연장시간}*{통상시급}*1.5' },
  { name: '식대', kind: '지급', en: 'Meal allowance', method: '', check: '' },
  { name: '국민연금', kind: '공제', en: 'National pension', method: '', check: '' },
  { name: '소득세', kind: '공제', en: 'Income tax', method: '', check: '' },
];
const row = { '사번': 'E001', '성명': '홍길동', '생년월일': '1990-01-01', '이메일': 'a@example.com', '언어': 'KO+EN',
  '기본급': '2,500,000', '연장근로수당': 179424, '식대': 200000, '연장시간': 10, '통상시급': 11962.0,
  '국민연금': 112500, '소득세': '45,000원' };

t('parseNumber_', () => {
  assert.strictEqual(K.parseNumber_('2,500,000'), 2500000);
  assert.strictEqual(K.parseNumber_('45,000원'), 45000);
  assert.strictEqual(K.parseNumber_(''), null);
  assert.ok(Number.isNaN(K.parseNumber_('약 3만')));
  assert.strictEqual(K.parseNumber_(-5), -5);
});

t('isEmail_', () => {
  assert.ok(K.isEmail_('a@example.com'));
  assert.ok(!K.isEmail_('a@example'));
  assert.ok(!K.isEmail_('a@b.com, c@d.com'));
  assert.ok(!K.isEmail_(''));
});

t('renderTemplate_ 숫자 쉼표·누락 표시', () => {
  assert.strictEqual(K.renderTemplate_('{연장시간}시간 × {통상시급}원 × 1.5', row), '10시간 × 11,962원 × 1.5');
  assert.strictEqual(K.renderTemplate_('{야간시간}시간', row), '{야간시간?}시간');
});

t('evalFormula_ 우선순위·괄호·기호', () => {
  assert.strictEqual(K.evalFormula_('{연장시간}*{통상시급}*1.5', row).value, 179430);
  assert.strictEqual(K.evalFormula_('(1+2)*3', {}).value, 9);
  assert.strictEqual(K.evalFormula_('10 × 2 ÷ 4', {}).value, 5);
  assert.strictEqual(K.evalFormula_('-3+5', {}).value, 2);
  assert.ok(K.evalFormula_('1/0', {}).error);
  assert.ok(K.evalFormula_('alert(1)', {}).error);           // 코드 실행 불가
  assert.ok(K.evalFormula_('{없는열}*2', row).error);
  assert.ok(K.evalFormula_('(1+2', {}).error);
});

t('computeSlip_ 합계·실지급액·0원 항목 생략', () => {
  const s = K.computeSlip_(row, items);
  assert.strictEqual(s.payTotal, 2500000 + 179424 + 200000);
  assert.strictEqual(s.dedTotal, 112500 + 45000);
  assert.strictEqual(s.net, s.payTotal - s.dedTotal);
  assert.strictEqual(s.pays.length, 3);
  assert.strictEqual(s.pays[1].method, '10시간 × 11,962원 × 1.5');
  const s2 = K.computeSlip_(Object.assign({}, row, { '식대': 0 }), items);
  assert.strictEqual(s2.pays.length, 2);
});

function ctxOf(rows, over) {
  const headers = Object.keys(rows[0] || row);
  return Object.assign({ setting: { company: '가상상사', payMonth: '2026-12', payDate: '2026-12-25' },
    headers, rows, items }, over || {});
}

t('checkAll_ 정상 데이터: 오류 0, 검산 차이 6원은 허용', () => {
  const r = K.checkAll_(ctxOf([row]));
  assert.strictEqual(r.errors, 0, JSON.stringify(r.lines));
  assert.strictEqual(r.warnings, 0, JSON.stringify(r.lines));
});

t('checkAll_ 오류 탐지: 이메일·사번 중복·음수·공제 초과·검산 불일치·설정 누락', () => {
  const bad = [
    Object.assign({}, row),
    Object.assign({}, row, { '성명': '김가상', '이메일': 'wrong-mail' }),                // 사번 중복 + 이메일
    Object.assign({}, row, { '사번': 'E003', '성명': '이가상', '이메일': 'a@example.com', '연장근로수당': 300000 }), // 이메일 같음 + 검산 불일치
    Object.assign({}, row, { '사번': 'E004', '성명': '박가상', '이메일': 'p@example.com', '소득세': -1 }),
    Object.assign({}, row, { '사번': 'E005', '성명': '최가상', '이메일': 'c@example.com', '국민연금': 9999999 }),
  ];
  const r = K.checkAll_(ctxOf(bad, { setting: { company: '', payMonth: '2026/12', payDate: '' } }));
  const text = r.lines.map(l => l.join(' ')).join('\n');
  for (const must of ['회사명', '귀속연월', '지급일', '사번 중복', '이메일 형식', '이메일이', '검산', '음수', '공제 총액이']) {
    assert.ok(text.includes(must), '누락: ' + must + '\n' + text);
  }
});

t('checkAll_ 계산방법에 필요한 열 누락은 오류', () => {
  const r = { ...row }; delete r['연장시간'];
  const res = K.checkAll_(ctxOf([r]));
  assert.ok(res.lines.some(l => l[0] === '오류' && l[4].includes('계산방법')), JSON.stringify(res.lines));
});

t('sendKey_·fillMail_·fileName_', () => {
  const s = K.computeSlip_(row, items);
  const st = { company: '가상상사', payMonth: '2026-12' };
  assert.strictEqual(K.sendKey_(' 2026-12', 'E001 '), '2026-12|E001');
  assert.strictEqual(K.fillMail_('[{회사명}] {귀속연월} {성명}님 {모름}', st, s), '[가상상사] 2026-12 홍길동님 {모름}');
  assert.strictEqual(K.fileName_({ payMonth: '2026-12' }, Object.assign({}, s, { name: '홍/길동' })), '2026-12_E001_홍_길동_임금명세서.pdf');
});

t('slipGrid_ 이중언어 머리글·법정 기재 항목 포함', () => {
  const g = K.slipGrid_({ company: '가상상사', payMonth: '2026-12', payDate: '2026-12-25' }, K.computeSlip_(row, items));
  const flat = g.map(r => r.join('|')).join('\n');
  for (const must of ['임금명세서 / Pay Statement', '성명 / Name', '지급일 / Pay date', '임금 총액 / Gross pay',
                      '공제 총액 / Total deductions', '실지급액 / Net pay', '연장근로수당 / Overtime', '10시간 × 11,962원 × 1.5']) {
    assert.ok(flat.includes(must), '누락: ' + must);
  }
  assert.ok(g.every(r => r.length === 3));
  const koOnly = K.slipGrid_({ company: 'x', payMonth: '2026-12', payDate: 'y' }, K.computeSlip_({ ...row, '언어': '' }, items));
  assert.ok(!koOnly.map(r => r.join('|')).join('\n').includes('Pay Statement'));
});

console.log(`\n${n}개 시험 통과`);
