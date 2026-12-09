"""국가별 날짜·금액 표기 (Global Form Lock 공통 엔진).

원칙: 계산 규칙이 명확해 검증할 수 있는 표기만 지원한다.
근거 데이터가 필요한 것(예: 네팔 비크람 삼바트 달력)은 지원한다고 표시하지 않고
LocaleNotSupported 로 분명히 안내한다.

    >>> format_date("2026-12-09", "KR")
    '2026. 12. 9.'
    >>> format_date("2026-12-09", "JP")
    '令和8年12月9日'
    >>> format_date("2019-05-01", "JP", gannen=True)
    '令和元年5月1日'
    >>> format_money(916300, "JP")
    '916,300円'
    >>> format_money(12345678, "NP")
    'रु. १,२३,४५,६७८'
    >>> format_money(916300, "LK")
    'Rs. 916,300.00'
"""

from __future__ import annotations

import datetime as _dt
from decimal import ROUND_HALF_UP, Decimal

from .fields import korean_amount, parse_date, parse_number


class LocaleNotSupported(ValueError):
    """근거가 확보되지 않아 지원하지 않는 표기."""


# ---------------------------------------------------------------------------
# 일본: 연호(和暦)
# 그레고리력 채택(1873-01-01) 이후만 지원한다.
# ---------------------------------------------------------------------------
JP_ERAS = [
    ("令和", _dt.date(2019, 5, 1)),
    ("平成", _dt.date(1989, 1, 8)),
    ("昭和", _dt.date(1926, 12, 25)),
    ("大正", _dt.date(1912, 7, 30)),
    ("明治", _dt.date(1868, 1, 25)),
]
JP_MIN_DATE = _dt.date(1873, 1, 1)


def to_wareki(d: _dt.date) -> tuple[str, int]:
    """(연호, 연차). 예) 2026-12-09 → ('令和', 8)"""
    if d < JP_MIN_DATE:
        raise LocaleNotSupported("1873년 이전(태음태양력 시기) 날짜는 연호 변환을 지원하지 않습니다.")
    for era, start in JP_ERAS:
        if d >= start:
            return era, d.year - start.year + 1
    raise LocaleNotSupported("연호를 판별할 수 없습니다.")  # pragma: no cover


# ---------------------------------------------------------------------------
# 숫자 묶음·문자
# ---------------------------------------------------------------------------
DEVANAGARI_DIGITS = str.maketrans("0123456789", "०१२३४५६७८९")


def group_western(n: int) -> str:
    return f"{n:,}"


def group_south_asian(n: int) -> str:
    """인도·네팔식 자릿수 묶음: 1,23,45,678"""
    s = str(abs(n))
    if len(s) <= 3:
        out = s
    else:
        head, tail = s[:-3], s[-3:]
        parts = []
        while len(head) > 2:
            parts.insert(0, head[-2:])
            head = head[:-2]
        if head:
            parts.insert(0, head)
        out = ",".join(parts + [tail])
    return ("-" if n < 0 else "") + out


def _to_int(value) -> int:
    n = parse_number(value)
    if n is None:
        raise ValueError(f"금액으로 해석할 수 없는 값: {value!r}")
    return int(n.quantize(Decimal("1"), rounding=ROUND_HALF_UP))


# ---------------------------------------------------------------------------
# 공개 함수
# ---------------------------------------------------------------------------

def format_date(value, country: str, *, style: str = "", gannen: bool = False) -> str:
    d = parse_date(value)
    if d is None:
        raise ValueError(f"날짜로 해석할 수 없는 값: {value!r}")
    c = country.upper()
    if c == "KR":
        if style in ("", "dot"):
            return f"{d.year}. {d.month}. {d.day}."
        if style == "kr":
            return f"{d.year}년 {d.month}월 {d.day}일"
    elif c == "JP":
        if style in ("", "wareki"):
            era, y = to_wareki(d)
            ys = "元" if (gannen and y == 1) else str(y)
            return f"{era}{ys}年{d.month}月{d.day}日"
        if style == "seireki":
            return f"{d.year}年{d.month}月{d.day}日"
    elif c == "LK":
        if style in ("", "iso"):
            return d.isoformat()
        if style == "dmy":
            return f"{d.day:02d}/{d.month:02d}/{d.year}"
    elif c == "NP":
        if style in ("", "bs"):
            raise LocaleNotSupported(
                "네팔 비크람 삼바트(BS) 날짜는 아직 지원하지 않습니다. 월별 일수 표가 해마다 정해지므로 "
                "검증된 데이터와 이용 허락을 확보한 뒤 추가합니다. 서력은 style='ad'를 쓰세요.")
        if style == "ad":
            return f"{d.year}-{d.month:02d}-{d.day:02d}".translate(DEVANAGARI_DIGITS)
    else:
        raise LocaleNotSupported(f"지원하지 않는 국가 코드: {country}")
    raise ValueError(f"{c}에서 지원하지 않는 날짜 형식: {style!r}")


def format_money(value, country: str, *, style: str = "") -> str:
    n = _to_int(value)
    c = country.upper()
    if c == "KR":
        if style in ("", "won"):
            return f"{group_western(n)}원"
        if style == "korean":
            return korean_amount(n)
    elif c == "JP":
        if style in ("", "yen"):
            return f"{group_western(n)}円"
        if style == "symbol":
            return f"¥{group_western(n)}"
    elif c == "LK":
        if style in ("", "rs"):
            return f"Rs. {group_western(n)}.00"
    elif c == "NP":
        if style in ("", "devanagari"):
            return f"रु. {group_south_asian(n).translate(DEVANAGARI_DIGITS)}"
        if style == "latin":
            return f"Rs. {group_south_asian(n)}"
    else:
        raise LocaleNotSupported(f"지원하지 않는 국가 코드: {country}")
    raise ValueError(f"{c}에서 지원하지 않는 금액 형식: {style!r}")


SUPPORT_MATRIX = {
    "KR": {"date": ["dot(공문)", "kr"], "money": ["won", "korean(일금 ○○원정)"]},
    "JP": {"date": ["wareki(令和)", "seireki"], "money": ["yen", "symbol"]},
    "LK": {"date": ["iso", "dmy(관행 확인 필요)"], "money": ["rs"]},
    "NP": {"date": ["ad(데바나가리 숫자)", "bs: 미지원"], "money": ["devanagari(남아시아식 묶음)", "latin"]},
}
