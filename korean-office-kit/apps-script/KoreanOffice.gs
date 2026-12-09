/**
 * 한국 사무용 함수 모음 (Korean Office Functions) — Google Apps Script
 *
 * 구글시트 셀에서 바로 쓰는 함수 6종
 *   =KOREAN_AMOUNT(금액, [형식])     금액을 한글로: 일금 구십일만육천삼백원정
 *   =OFFICIAL_DATE(날짜, [요일])      공문서 날짜: 2026. 12. 9.  /  2026. 12. 9.(수)
 *   =VAT(공급가액, [처리])            부가가치세(10%) 계산
 *   =SUPPLY_FROM_TOTAL(합계, [처리])  부가세 포함 합계에서 공급가액 역산
 *   =BIZNO_CHECK(사업자등록번호)      사업자등록번호 형식·검증번호 확인(TRUE/FALSE)
 *   =BIZNO_FORMAT(사업자등록번호)     000-00-00000 형식으로 정리
 *
 * 모든 함수는 범위도 받습니다. 예) =KOREAN_AMOUNT(F2:F100)
 *
 * 설치: 시트 메뉴 [확장 프로그램] → [Apps Script] → 이 파일 내용 전체 붙여넣기 → 저장
 * 만든 이: MG13XMADX
 * 라이선스: MIT
 */

// ============================================================
// [수정 위치] 기본값을 바꾸려면 이 블록만 수정하세요.
// ============================================================
var KO_CONFIG = {
  AMOUNT_STYLE: '견적서',   // KOREAN_AMOUNT 기본 형식: '견적서' | '공문' | '한글'
  VAT_RATE: 0.1,            // 부가가치세율
  VAT_ROUNDING: '절사',     // VAT 기본 처리: '절사' | '반올림' | '올림'
  SUPPLY_ROUNDING: '반올림' // SUPPLY_FROM_TOTAL 기본 처리: '절사' | '반올림' | '올림'
};
// ============================================================

/**
 * 금액을 한글로 표기합니다.
 * 형식 '견적서'(기본): 일금 구십일만육천삼백원정
 * 형식 '공문': 금916,300원(금구십일만육천삼백원)
 * 형식 '한글': 구십일만육천삼백
 *
 * @param {number|Array<Array<number>>} value 금액 또는 범위
 * @param {string} style 형식: "견적서", "공문", "한글" (생략 시 견적서)
 * @return 한글 금액
 * @customfunction
 */
function KOREAN_AMOUNT(value, style) {
  return map2d_(value, function (v) {
    var n = toInteger_(v);
    if (n === null) return '';
    if (n < 0) return '음수 금액은 표기할 수 없습니다';
    if (n > 9007199254740991) return '9천조 원 이상은 표기할 수 없습니다';
    var s = String(style || KO_CONFIG.AMOUNT_STYLE).trim();
    var words = n === 0 ? '영' : koreanNumber_(n);
    if (s === '공문') return '금' + withComma_(n) + '원(금' + words + '원)';
    if (s === '한글') return words;
    if (s === '견적서') return '일금 ' + words + '원정';
    return '형식은 견적서, 공문, 한글 중 하나로 입력하세요';
  });
}

/**
 * 날짜를 공문서 표기로 바꿉니다. 예) 2026. 12. 9.
 *
 * @param {Date|string|Array<Array<Date>>} value 날짜, "2026-12-09", "20261209" 또는 범위
 * @param {boolean} withWeekday TRUE면 요일을 붙입니다. 예) 2026. 12. 9.(수)
 * @return 공문서 날짜
 * @customfunction
 */
function OFFICIAL_DATE(value, withWeekday) {
  return map2d_(value, function (v) {
    var p = dateParts_(v);
    if (!p) return '';
    var out = p.y + '. ' + p.m + '. ' + p.d + '.';
    if (withWeekday === true || String(withWeekday).toUpperCase() === 'TRUE') {
      out += '(' + '일월화수목금토'.charAt(p.w) + ')';
    }
    return out;
  });
}

/**
 * 공급가액의 부가가치세(기본 10%)를 계산합니다.
 *
 * @param {number|Array<Array<number>>} supply 공급가액 또는 범위
 * @param {string} rounding 처리: "절사", "반올림", "올림" (생략 시 절사)
 * @return 세액
 * @customfunction
 */
function VAT(supply, rounding) {
  return map2d_(supply, function (v) {
    var n = toNumber_(v);
    if (n === null) return '';
    return roundBy_(n * KO_CONFIG.VAT_RATE, rounding || KO_CONFIG.VAT_ROUNDING);
  });
}

/**
 * 부가세 포함 합계에서 공급가액을 역산합니다. 세액 = 합계 - 공급가액
 *
 * @param {number|Array<Array<number>>} total 합계금액 또는 범위
 * @param {string} rounding 처리: "절사", "반올림", "올림" (생략 시 반올림)
 * @return 공급가액
 * @customfunction
 */
function SUPPLY_FROM_TOTAL(total, rounding) {
  return map2d_(total, function (v) {
    var n = toNumber_(v);
    if (n === null) return '';
    return roundBy_(n / (1 + KO_CONFIG.VAT_RATE), rounding || KO_CONFIG.SUPPLY_ROUNDING);
  });
}

/**
 * 사업자등록번호의 형식과 검증번호(마지막 자리)를 확인합니다.
 * ※ 실제로 등록된 사업자인지는 확인하지 않습니다(국세청 조회 필요).
 *
 * @param {string|Array<Array<string>>} value 사업자등록번호 또는 범위
 * @return TRUE / FALSE
 * @customfunction
 */
function BIZNO_CHECK(value) {
  return map2d_(value, function (v) {
    if (v === '' || v === null || v === undefined) return '';
    return isValidBizNo_(v);
  });
}

/**
 * 사업자등록번호를 000-00-00000 형식으로 정리합니다. 10자리가 아니면 원래 값을 돌려줍니다.
 *
 * @param {string|Array<Array<string>>} value 사업자등록번호 또는 범위
 * @return 000-00-00000
 * @customfunction
 */
function BIZNO_FORMAT(value) {
  return map2d_(value, function (v) {
    if (v === '' || v === null || v === undefined) return '';
    var d = digitsOnly_(v);
    if (d.length !== 10) return v;
    return d.substring(0, 3) + '-' + d.substring(3, 5) + '-' + d.substring(5);
  });
}

// ---------------- 내부 함수 ----------------

/** 단일 값이면 그대로, 범위(2차원 배열)면 칸마다 fn을 적용합니다. */
function map2d_(value, fn) {
  if (Array.isArray(value)) {
    return value.map(function (row) {
      return Array.isArray(row) ? row.map(fn) : fn(row);
    });
  }
  return fn(value);
}

/** 숫자로 바꿉니다. 쉼표·원·₩·공백은 무시합니다. 숫자가 아니면 null */
function toNumber_(v) {
  if (v === '' || v === null || v === undefined) return null;
  if (typeof v === 'number') return isFinite(v) ? v : null;
  var s = String(v).replace(/[,\s원₩]/g, '');
  if (s === '' || !/^-?\d+(\.\d+)?$/.test(s)) return null;
  return Number(s);
}

/** 정수로 바꿉니다(소수점 이하 버림). */
function toInteger_(v) {
  var n = toNumber_(v);
  return n === null ? null : (n < 0 ? -Math.floor(-n) : Math.floor(n));
}

/** 1234000 → 일백이십삼만사천 (일십·일백·일천 표기) */
function koreanNumber_(n) {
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
  return out;
}

/** 916300 → 916,300 */
function withComma_(n) {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

/** 처리 방식에 따라 원 단위 정수로 맞춥니다. 부동소수점 오차를 줄이려고 소수 6자리에서 먼저 정리합니다. */
function roundBy_(x, mode) {
  var y = Math.round(x * 1e6) / 1e6;
  var m = String(mode).trim();
  if (m === '반올림') return y < 0 ? -Math.round(-y) : Math.round(y);
  if (m === '올림') return y < 0 ? -Math.floor(-y) : Math.ceil(y);
  return y < 0 ? -Math.floor(-y) : Math.floor(y); // 절사(기본)
}

/** 날짜 값 → {y, m, d, w}. w는 0=일요일 */
function dateParts_(v) {
  if (v === '' || v === null || v === undefined) return null;
  if (Object.prototype.toString.call(v) === '[object Date]') {
    if (isNaN(v.getTime())) return null;
    if (typeof Utilities !== 'undefined' && typeof Session !== 'undefined') {
      // 시트의 날짜는 스크립트 시간대 기준으로 읽어야 하루 밀림이 없습니다.
      var tz = Session.getScriptTimeZone();
      var f = Utilities.formatDate(v, tz, 'yyyy|M|d|u').split('|');
      return { y: +f[0], m: +f[1], d: +f[2], w: (+f[3]) % 7 };
    }
    return { y: v.getFullYear(), m: v.getMonth() + 1, d: v.getDate(), w: v.getDay() };
  }
  var s = String(v).trim();
  var mt = s.match(/^(\d{4})\s*[-.\/년]\s*(\d{1,2})\s*[-.\/월]\s*(\d{1,2})\s*일?\.?$/) || s.match(/^(\d{4})(\d{2})(\d{2})$/);
  if (!mt) return null;
  var y = +mt[1], m = +mt[2], d = +mt[3];
  var dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return null;
  return { y: y, m: m, d: d, w: dt.getUTCDay() };
}

function digitsOnly_(v) {
  return String(v).replace(/\D/g, '');
}

/** 사업자등록번호 검증번호 확인(가중치 1,3,7,1,3,7,1,3,5) */
function isValidBizNo_(v) {
  var d = digitsOnly_(v);
  if (d.length !== 10) return false;
  var W = [1, 3, 7, 1, 3, 7, 1, 3, 5];
  var sum = 0;
  for (var i = 0; i < 9; i++) sum += Number(d.charAt(i)) * W[i];
  sum += Math.floor(Number(d.charAt(8)) * 5 / 10);
  return (10 - (sum % 10)) % 10 === Number(d.charAt(9));
}
