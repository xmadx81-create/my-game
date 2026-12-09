"""한국형 문서 항목 사전·값 형식화·검증.

라벨 사전은 실제 양식(견적서·거래명세서·재직증명서·공문 등)의 표 라벨을
정규화(공백·콜론·괄호 제거)한 뒤 대표 항목명으로 매핑한다.
"""

from __future__ import annotations

import datetime as _dt
import re
from decimal import ROUND_HALF_UP, Decimal, InvalidOperation

# 대표 항목명 -> (유형, 동의어 목록)
FIELD_DICTIONARY: dict[str, tuple[str, list[str]]] = {
    "성명": ("text", ["성명", "이름", "성함", "신청인", "신청자"]),
    "대표자": ("text", ["대표자", "대표자명", "대표", "대표이사", "성명(대표자)"]),
    "상호": ("text", ["상호", "상호명", "업체명", "회사명", "법인명", "기관명", "거래처", "거래처명", "귀하", "상호(법인명)"]),
    "사업자등록번호": ("bizno", ["사업자등록번호", "사업자번호", "등록번호", "사업자no"]),
    "법인등록번호": ("text", ["법인등록번호"]),
    "생년월일": ("date", ["생년월일"]),
    "주소": ("text", ["주소", "소재지", "사업장주소", "사업장소재지", "주소지", "현주소"]),
    "연락처": ("phone", ["연락처", "전화", "전화번호", "tel", "휴대폰", "휴대전화", "핸드폰", "연락처(전화)"]),
    "팩스": ("phone", ["팩스", "fax", "팩스번호"]),
    "이메일": ("text", ["이메일", "email", "e-mail", "전자우편"]),
    "업태": ("text", ["업태"]),
    "종목": ("text", ["종목", "업종"]),
    "작성일자": ("date", ["작성일자", "작성일", "일자", "날짜", "발행일", "발행일자", "견적일", "견적일자", "거래일자", "거래일", "신청일", "발급일", "제출일"]),
    "담당자": ("text", ["담당자", "담당", "담당자명", "작성자"]),
    "견적번호": ("text", ["견적번호", "문서번호", "관리번호", "발주번호", "no"]),
    "유효기간": ("text", ["유효기간", "견적유효기간"]),
    "납기": ("text", ["납기", "납기일", "납품일", "납품기한", "인도일"]),
    "결제조건": ("text", ["결제조건", "지불조건", "결제방법"]),
    "공급가액": ("money", ["공급가액", "공급가", "공급가액합계"]),
    "세액": ("money", ["세액", "부가세", "부가가치세", "vat"]),
    "합계금액": ("money", ["합계금액", "합계", "총액", "총금액", "견적금액", "청구금액", "총합계", "합계(vat포함)"]),
    "합계금액_한글": ("text", ["금액(한글)", "일금", "금액한글"]),
    "소속": ("text", ["소속", "부서", "부서명", "근무부서"]),
    "직위": ("text", ["직위", "직급", "직책"]),
    "입사일": ("date", ["입사일", "입사일자", "채용일"]),
    "재직기간": ("text", ["재직기간", "근무기간"]),
    "용도": ("text", ["용도", "제출용도", "제출처"]),
    "제목": ("text", ["제목", "건명"]),
    "수신": ("text", ["수신", "수신자"]),
    "참조": ("text", ["참조", "경유"]),
    "발신": ("text", ["발신", "발신명의"]),
    "비고": ("text", ["비고", "특기사항", "기타"]),
}

# 표 왼쪽에서 하위 라벨을 묶는 그룹 라벨(공급자/공급받는자 구분)
GROUP_LABELS = {
    "공급자": "공급자",
    "공급하는자": "공급자",
    "공급받는자": "공급받는자",
    "수급자": "공급받는자",
    "발주자": "발주자",
    "수주자": "수주자",
    "인적사항": "인적사항",
    "신청인": "신청인",
}

# 품목표 헤더 라벨 -> 품목 열 키
ITEM_COLUMNS: dict[str, list[str]] = {
    "번호": ["번호", "no", "순번", "순위", "연번"],
    "품목": ["품목", "품명", "품목명", "내역", "항목", "적요", "품목및규격", "제품명", "상품명", "내용"],
    "규격": ["규격", "사양", "모델"],
    "단위": ["단위"],
    "수량": ["수량", "qty"],
    "단가": ["단가", "단가(원)"],
    "금액": ["금액", "공급가액", "금액(원)", "가격"],
    "세액": ["세액", "부가세"],
    "비고": ["비고"],
}

MONEY_FIELDS = {k for k, (t, _) in FIELD_DICTIONARY.items() if t == "money"}

_NORMALIZE_RE = re.compile(r"[\s:：·ㆍ\.\-_()（）\[\]]+")


def normalize_label(text: str) -> str:
    return _NORMALIZE_RE.sub("", text or "").lower()


def _build_index(table: dict[str, tuple[str, list[str]]] | dict[str, list[str]]) -> dict[str, str]:
    idx: dict[str, str] = {}
    for key, val in table.items():
        syns = val[1] if isinstance(val, tuple) else val
        for s in syns + [key]:
            idx[normalize_label(s)] = key
    return idx


_LABEL_INDEX = _build_index(FIELD_DICTIONARY)
_ITEM_INDEX = _build_index(ITEM_COLUMNS)
_GROUP_INDEX = {normalize_label(k): v for k, v in GROUP_LABELS.items()}


def match_label(text: str) -> str | None:
    n = normalize_label(text)
    if not n or len(n) > 20:
        return None
    return _LABEL_INDEX.get(n)


def match_item_column(text: str) -> str | None:
    return _ITEM_INDEX.get(normalize_label(text))


def match_group(text: str) -> str | None:
    return _GROUP_INDEX.get(normalize_label(text))


def field_type(key: str) -> str:
    base = key.split(".")[-1].split("#")[0]
    return FIELD_DICTIONARY.get(base, ("text", []))[0]


# ---------------- 값 파싱·형식화 ----------------

def parse_number(value) -> Decimal | None:
    if value is None or value == "":
        return None
    if isinstance(value, (int, float, Decimal)):
        return Decimal(str(value))
    s = str(value).strip().replace(",", "").replace("원", "").replace("₩", "").replace(" ", "")
    if s in ("", "-"):
        return None
    try:
        return Decimal(s)
    except InvalidOperation:
        raise ValueError(f"숫자로 해석할 수 없는 값: {value!r}")


def format_money(value) -> str:
    n = parse_number(value)
    if n is None:
        return ""
    q = n.quantize(Decimal("1"), rounding=ROUND_HALF_UP) if n == n.to_integral_value() else n
    if q == q.to_integral_value():
        return f"{int(q):,}"
    return f"{q:,}"


_DIGITS = "영일이삼사오육칠팔구"
_SMALL = ["", "십", "백", "천"]
_LARGE = ["", "만", "억", "조", "경"]


def korean_amount(value) -> str:
    """1234000 -> '일금 일백이십삼만사천원정' (공문·견적서 관행 표기)."""
    n = parse_number(value)
    if n is None:
        return ""
    n = int(n)
    if n == 0:
        return "일금 영원정"
    if n < 0:
        raise ValueError("음수 금액은 한글 표기할 수 없습니다.")
    parts = []
    group = 0
    while n > 0:
        chunk = n % 10000
        n //= 10000
        if chunk:
            s = ""
            for i in range(4):
                d = chunk % 10
                chunk //= 10
                if d:
                    s = _DIGITS[d] + _SMALL[i] + s
            parts.insert(0, s + _LARGE[group])
        group += 1
    return "일금 " + "".join(parts) + "원정"


def parse_date(value) -> _dt.date | None:
    if value in (None, ""):
        return None
    if isinstance(value, _dt.datetime):
        return value.date()
    if isinstance(value, _dt.date):
        return value
    s = str(value).strip()
    m = re.match(r"^(\d{4})\s*[-./년]\s*(\d{1,2})\s*[-./월]\s*(\d{1,2})\s*일?\.?$", s)
    if m:
        return _dt.date(int(m.group(1)), int(m.group(2)), int(m.group(3)))
    m = re.match(r"^(\d{4})(\d{2})(\d{2})$", s)
    if m:
        return _dt.date(int(m.group(1)), int(m.group(2)), int(m.group(3)))
    return None


DATE_FORMATS = {
    "kr": lambda d: f"{d.year}년 {d.month}월 {d.day}일",
    "dot": lambda d: f"{d.year}. {d.month}. {d.day}.",  # 공문서 표기(행정업무운영편람)
    "iso": lambda d: d.isoformat(),
}


def format_date(value, style: str = "kr") -> str:
    d = parse_date(value)
    if d is None:
        return str(value) if value is not None else ""
    return DATE_FORMATS.get(style, DATE_FORMATS["kr"])(d)


def bizno_digits(value) -> str:
    return re.sub(r"\D", "", str(value or ""))


def validate_bizno(value) -> bool:
    """국세청 사업자등록번호 검증식(가중치 1,3,7,1,3,7,1,3,5)."""
    d = bizno_digits(value)
    if len(d) != 10:
        return False
    w = [1, 3, 7, 1, 3, 7, 1, 3, 5]
    s = sum(int(d[i]) * w[i] for i in range(9))
    s += (int(d[8]) * 5) // 10
    return (10 - s % 10) % 10 == int(d[9])


def format_bizno(value) -> str:
    d = bizno_digits(value)
    return f"{d[:3]}-{d[3:5]}-{d[5:]}" if len(d) == 10 else str(value)


def format_phone(value) -> str:
    d = re.sub(r"\D", "", str(value or ""))
    if d.startswith("02") and len(d) in (9, 10):
        return f"02-{d[2:-4]}-{d[-4:]}"
    if len(d) in (10, 11):
        return f"{d[:3]}-{d[3:-4]}-{d[-4:]}"
    return str(value or "")


def format_value(key: str, value, *, date_style: str = "kr") -> tuple[str, list[str]]:
    """값을 양식 표기로 변환하고 경고 목록을 함께 돌려준다. 값을 '고치지' 않는다(형식만 바꿈)."""
    warnings: list[str] = []
    if value is None:
        return "", warnings
    t = field_type(key)
    if t == "money":
        return format_money(value), warnings
    if t == "date":
        if parse_date(value) is None:
            warnings.append(f"'{key}' 날짜 형식을 인식하지 못해 원문 그대로 입력: {value!r}")
        return format_date(value, date_style), warnings
    if t == "bizno":
        if not validate_bizno(value):
            warnings.append(f"'{key}' 사업자등록번호 검증식 불일치: {value!r} (원문 그대로 입력)")
            return str(value), warnings
        return format_bizno(value), warnings
    if t == "phone":
        return format_phone(value), warnings
    return str(value), warnings
