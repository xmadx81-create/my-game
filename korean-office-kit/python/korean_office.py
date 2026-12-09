"""한국 사무용 함수 모음 (Korean Office Functions) — Python

Apps Script 판(apps-script/KoreanOffice.gs)과 같은 결과를 내도록 맞춘 파이썬 구현입니다.
표준 라이브러리만 사용합니다. 만든 이: MG13XMADX, 라이선스: MIT

    >>> korean_amount(916300)
    '일금 구십일만육천삼백원정'
    >>> korean_amount(916300, "공문")
    '금916,300원(금구십일만육천삼백원)'
    >>> official_date("2026-12-09", with_weekday=True)
    '2026. 12. 9.(수)'
    >>> vat(833000)
    83300
    >>> supply_from_total(916300)
    833000
    >>> bizno_format("1234567891")
    '123-45-67891'
"""

from __future__ import annotations

import datetime as _dt
import math
import re
from decimal import Decimal, InvalidOperation

__all__ = [
    "korean_amount",
    "official_date",
    "vat",
    "supply_from_total",
    "bizno_check",
    "bizno_format",
]

VAT_RATE = Decimal("0.1")
MAX_AMOUNT = 2**53 - 1  # Apps Script(JavaScript) 정수 정밀도 한계와 맞춤

_DIGITS = ["", "일", "이", "삼", "사", "오", "육", "칠", "팔", "구"]
_SMALL = ["", "십", "백", "천"]
_LARGE = ["", "만", "억", "조", "경"]
_WEEKDAY = "월화수목금토일"  # date.weekday(): 0=월요일


def _to_decimal(value) -> Decimal | None:
    if value is None or value == "":
        return None
    if isinstance(value, bool):
        return None
    if isinstance(value, (int, float, Decimal)):
        return Decimal(str(value))
    s = re.sub(r"[,\s원₩]", "", str(value))
    if not re.fullmatch(r"-?\d+(\.\d+)?", s):
        return None
    try:
        return Decimal(s)
    except InvalidOperation:
        return None


def _korean_number(n: int) -> str:
    out = ""
    group = 0
    while n > 0:
        n, chunk = divmod(n, 10000)
        if chunk:
            s = ""
            for i in range(4):
                chunk, d = divmod(chunk, 10)
                if d:
                    s = _DIGITS[d] + _SMALL[i] + s
            out = s + _LARGE[group] + out
        group += 1
    return out


def korean_amount(value, style: str = "견적서") -> str:
    """금액을 한글로 표기합니다. style: '견적서' | '공문' | '한글'"""
    n = _to_decimal(value)
    if n is None:
        return ""
    n = int(n)  # 소수점 이하 버림(0 방향)
    if n < 0:
        raise ValueError("음수 금액은 표기할 수 없습니다.")
    if n > MAX_AMOUNT:
        raise ValueError("9천조 원 이상은 표기할 수 없습니다.")
    words = "영" if n == 0 else _korean_number(n)
    style = (style or "견적서").strip()
    if style == "공문":
        return f"금{n:,}원(금{words}원)"
    if style == "한글":
        return words
    if style == "견적서":
        return f"일금 {words}원정"
    raise ValueError("style은 '견적서', '공문', '한글' 중 하나여야 합니다.")


def _parse_date(value) -> _dt.date | None:
    if value in (None, ""):
        return None
    if isinstance(value, _dt.datetime):
        return value.date()
    if isinstance(value, _dt.date):
        return value
    s = str(value).strip()
    m = re.fullmatch(r"(\d{4})\s*[-./년]\s*(\d{1,2})\s*[-./월]\s*(\d{1,2})\s*일?\.?", s) or re.fullmatch(
        r"(\d{4})(\d{2})(\d{2})", s
    )
    if not m:
        return None
    try:
        return _dt.date(int(m.group(1)), int(m.group(2)), int(m.group(3)))
    except ValueError:
        return None


def official_date(value, with_weekday: bool = False) -> str:
    """날짜를 공문서 표기로 바꿉니다. 예) 2026. 12. 9.  /  2026. 12. 9.(수)"""
    d = _parse_date(value)
    if d is None:
        return ""
    out = f"{d.year}. {d.month}. {d.day}."
    if with_weekday:
        out += f"({_WEEKDAY[d.weekday()]})"
    return out


def _round_by(x: Decimal, mode: str) -> int:
    mode = (mode or "절사").strip()
    sign = -1 if x < 0 else 1
    a = abs(x)
    if mode == "반올림":
        r = int(a + Decimal("0.5"))  # 0.5는 올림(사사오입)
    elif mode == "올림":
        r = math.ceil(a)
    else:  # 절사
        r = int(a)
    return sign * r


def vat(supply, rounding: str = "절사") -> int | str:
    """공급가액의 부가가치세(10%)를 계산합니다. rounding: '절사' | '반올림' | '올림'"""
    n = _to_decimal(supply)
    if n is None:
        return ""
    return _round_by(n * VAT_RATE, rounding)


def supply_from_total(total, rounding: str = "반올림") -> int | str:
    """부가세 포함 합계에서 공급가액을 역산합니다. 세액 = 합계 - 공급가액"""
    n = _to_decimal(total)
    if n is None:
        return ""
    return _round_by(n / (1 + VAT_RATE), rounding)


def bizno_check(value) -> bool:
    """사업자등록번호 검증번호(마지막 자리)를 확인합니다. 실제 등록 여부는 확인하지 않습니다."""
    d = re.sub(r"\D", "", str(value or ""))
    if len(d) != 10:
        return False
    weights = [1, 3, 7, 1, 3, 7, 1, 3, 5]
    total = sum(int(d[i]) * weights[i] for i in range(9))
    total += int(d[8]) * 5 // 10
    return (10 - total % 10) % 10 == int(d[9])


def bizno_format(value) -> str:
    """사업자등록번호를 000-00-00000 형식으로 정리합니다. 10자리가 아니면 원래 값을 돌려줍니다."""
    if value in (None, ""):
        return ""
    d = re.sub(r"\D", "", str(value))
    if len(d) != 10:
        return str(value)
    return f"{d[:3]}-{d[3:5]}-{d[5:]}"


if __name__ == "__main__":
    import doctest

    doctest.testmod(verbose=False)
    print("doctest OK")
