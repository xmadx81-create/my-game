"""공급가액·세액·합계 계산과 검증.

원칙: 사용자가 준 숫자를 임의로 고치지 않는다.
- 비어 있는 값만 계산해서 채운다.
- 사용자가 준 값과 계산값이 다르면 오류로 중단한다(allow_mismatch=True 일 때만 경고).
"""

from __future__ import annotations

from decimal import ROUND_CEILING, ROUND_DOWN, ROUND_HALF_UP, Decimal

from .fields import korean_amount, parse_number
from .package import KFormError

ROUNDING = {"floor": ROUND_DOWN, "round": ROUND_HALF_UP, "ceil": ROUND_CEILING}


def _tax(amount: Decimal, rate: Decimal, rounding: str) -> Decimal:
    return (amount * rate).quantize(Decimal("1"), rounding=ROUNDING.get(rounding, ROUND_DOWN))


def compute(fields: dict, items: list[dict], options: dict, *, allow_mismatch: bool = False) -> tuple[dict, list[dict], list[str]]:
    rate = Decimal(str(options.get("vat_rate", 0.1)))
    mode = options.get("vat_mode", "exclusive")  # exclusive | inclusive | exempt
    rounding = options.get("vat_rounding", "floor")
    warnings: list[str] = []
    fields = dict(fields)
    out_items = []

    def check(label, given, calc):
        if given is None:
            return calc
        if given != calc:
            msg = f"{label} 불일치: 입력값 {given:,} / 계산값 {calc:,}"
            if not allow_mismatch:
                raise KFormError("E_AMOUNT_MISMATCH", msg, "입력 데이터를 확인하거나 계산 대상 값을 비워 두세요.")
            warnings.append(msg + " → 입력값을 그대로 사용")
            return given
        return given

    for i, it in enumerate(items, 1):
        it = dict(it)
        qty, price = parse_number(it.get("수량")), parse_number(it.get("단가"))
        amt = parse_number(it.get("금액"))
        if qty is not None and price is not None:
            amt = check(f"{i}번 품목 금액", amt, qty * price)
        if amt is not None:
            it["금액"] = amt
            if "세액" in it or options.get("_item_tax_column"):
                given = parse_number(it.get("세액"))
                calc = Decimal(0) if mode == "exempt" else _tax(amt, rate, rounding)
                it["세액"] = check(f"{i}번 품목 세액", given, calc)
        if it.get("번호") in (None, ""):
            it["번호"] = i
        out_items.append(it)

    supply_given = parse_number(fields.get("공급가액"))
    tax_given = parse_number(fields.get("세액"))
    total_given = parse_number(fields.get("합계금액"))

    supply = None
    if out_items and all(it.get("금액") is not None for it in out_items):
        supply = sum((it["금액"] for it in out_items), Decimal(0))
        if mode == "inclusive":
            # 품목 금액이 부가세 포함가인 경우: 합계=품목합, 공급가액=합계-세액
            total_calc = supply
            tax_calc = total_calc - (total_calc / (1 + rate)).quantize(Decimal("1"), rounding=ROUND_HALF_UP)
            supply = total_calc - tax_calc
        supply = check("공급가액", supply_given, supply)
    else:
        supply = supply_given

    if supply is not None:
        if out_items and all("세액" in it for it in out_items):
            tax_calc = sum((parse_number(it["세액"]) or Decimal(0) for it in out_items), Decimal(0))
        else:
            tax_calc = Decimal(0) if mode == "exempt" else _tax(supply, rate, rounding)
        tax = check("세액", tax_given, tax_calc)
        total = check("합계금액", total_given, supply + tax)
        fields["공급가액"], fields["세액"], fields["합계금액"] = supply, tax, total
    elif total_given is not None:
        fields["합계금액"] = total_given

    if fields.get("합계금액") not in (None, "") and not fields.get("합계금액_한글"):
        fields["합계금액_한글"] = korean_amount(fields["합계금액"])
    return fields, out_items, warnings
