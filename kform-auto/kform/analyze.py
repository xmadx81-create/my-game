"""양식 자동 인식.

입력 위치를 찾는 4가지 방법(신뢰도 순)
1. 누름틀(hp:fieldBegin type=CLICK_HERE)의 이름        — 1.00
2. 셀 이름(hp:tc name="...", 한글 '셀 속성 > 필드 이름')  — 1.00
3. 자리표시자 {{항목}}                                  — 1.00
4. 라벨 셀 휴리스틱: '성명' 셀 오른쪽(또는 아래)의 빈 셀    — 0.60~0.85
   + 품목표(품목/수량/단가/금액 머리행) 자동 인식

자동 인식이 틀리거나 빠진 항목은 사용자가 mapping(덮어쓰기)으로 지정하며,
결과 스키마(JSON)를 저장해 반복 사용한다.
"""

from __future__ import annotations

import hashlib
import re
from collections import Counter

from . import fields as F
from .package import HwpxPackage
from .xmlutil import T_FIELDBEGIN, T_P, T_TC, Grid, paragraph_text, tables_in

SCHEMA_VERSION = "kform.template.v1"
PLACEHOLDER_RE = re.compile(r"\{\{\s*([^{}\n]{1,40}?)\s*\}\}")
FOOTER_LABELS = {"합계", "계", "소계", "총계", "합계금액", "총합계", "총액"}
# 같은 키를 여러 위치에 반복 입력해도 되는 항목(금액·날짜 등 문서 전체 공통값)
SHAREABLE = set(F.MONEY_FIELDS) | {"작성일자", "합계금액_한글", "견적번호", "제목"}


def template_id(data: bytes) -> str:
    return "tpl_" + hashlib.sha256(data).hexdigest()[:16]


def _field_slots(pkg: HwpxPackage, part: str, root) -> list[dict]:
    slots = []
    for fb in root.iter(T_FIELDBEGIN):
        if (fb.get("type") or "").upper() != "CLICK_HERE":
            continue
        name = (fb.get("name") or "").strip()
        if not name:
            continue
        key = F.match_label(name) or name
        slots.append({
            "key": key, "label": name, "type": F.field_type(key), "source": "clickhere",
            "confidence": 1.0, "locator": {"kind": "clickhere", "part": part, "name": name},
        })
    for tc in root.iter(T_TC):
        name = (tc.get("name") or "").strip()
        if name:
            key = F.match_label(name) or name
            slots.append({
                "key": key, "label": name, "type": F.field_type(key), "source": "cellname",
                "confidence": 1.0, "locator": {"kind": "cellname", "part": part, "name": name},
            })
    return slots


def _placeholder_slots(part: str, root) -> list[dict]:
    seen, slots = set(), []
    for p in root.iter(T_P):
        for m in PLACEHOLDER_RE.finditer(paragraph_text(p)):
            name = m.group(1).strip()
            if (part, name) in seen:
                continue
            seen.add((part, name))
            base = name.split(".")[-1]
            key = name if "." in name else (F.match_label(base) or name)
            slots.append({
                "key": key, "label": name, "type": F.field_type(key), "source": "placeholder",
                "confidence": 1.0, "locator": {"kind": "placeholder", "part": part, "name": name},
            })
    return slots


def _detect_items(grid: Grid) -> dict | None:
    for r in range(grid.rows):
        cols: dict[str, int] = {}
        for c in grid.row_cells(r):
            k = F.match_item_column(c.text)
            if k and k not in cols:
                cols[k] = c.col
        if len(cols) >= 3 and "품목" in cols and ("수량" in cols or "금액" in cols):
            hdr_span = max(c.rowspan for c in grid.row_cells(r))
            rows, footer = [], None
            for rr in range(r + hdr_span, grid.rows):
                rc = grid.row_cells(rr)
                texts = [c.text for c in rc]
                if any(F.normalize_label(t) in FOOTER_LABELS or F.match_label(t) in ("공급가액", "세액", "합계금액") for t in texts if t):
                    footer = rr
                    break
                non_empty = [t for t in texts if t and not t.strip().isdigit()]
                if non_empty:
                    break
                rows.append(rr)
            if rows:
                return {"header_row": r, "columns": cols, "rows": rows, "footer_row": footer}
    return None


def _group_of(grid: Grid, cell) -> str | None:
    for col in range(cell.col - 1, -1, -1):
        cov = grid.covering(cell.row, col)
        if cov is not None:
            g = F.match_group(cov.text)
            if g:
                return g
    return None


def _label_slots(part: str, root) -> tuple[list[dict], list[dict]]:
    slots, items = [], []
    for ti, tbl in enumerate(tables_in(root)):
        grid = Grid(tbl)
        it = _detect_items(grid)
        item_rows = set()
        if it:
            item_rows = set(it["rows"]) | {it["header_row"]}
            items.append({
                "locator": {"kind": "items", "part": part, "table": ti, **it},
                "columns": sorted(it["columns"], key=lambda k: it["columns"][k]),
                "capacity": len(it["rows"]),
                "source": "label_cell", "confidence": 0.8,
            })
        for cell in grid.cells:
            if cell.row in item_rows:
                continue
            label = cell.text
            key = F.match_label(label)
            if not key or F.match_group(label):
                continue
            target = None
            # 품목표 바닥행: 금액/세액 열 아래 빈 칸에 합계 입력
            if it and cell.row == it.get("footer_row"):
                norm = F.normalize_label(label)
                if norm in FOOTER_LABELS and "금액" in it["columns"]:
                    for col_key, fk in (("금액", "공급가액"), ("세액", "세액")):
                        if col_key in it["columns"]:
                            tgt = grid.get(cell.row, it["columns"][col_key])
                            if tgt is not None and not tgt.text:
                                slots.append(_cell_slot(part, ti, tgt, fk, label + f"({col_key}열)", 0.75, None))
                    continue
            right = grid.get(cell.row, cell.col + cell.colspan)
            if right is not None and not right.text:
                target, conf = right, 0.85
            elif right is not None and F.match_label(right.text):
                below = grid.get(cell.row + cell.rowspan, cell.col)
                if below is not None and not below.text:
                    target, conf = below, 0.65
            if target is None:
                continue
            group = _group_of(grid, cell)
            slots.append(_cell_slot(part, ti, target, key, label, conf, group))
    return slots, items


def _cell_slot(part, ti, target, key, label, conf, group):
    full = f"{group}.{key}" if group else key
    return {
        "key": full, "label": label.strip(), "type": F.field_type(key), "source": "label_cell",
        "confidence": conf,
        "locator": {"kind": "cell", "part": part, "table": ti, "row": target.row, "col": target.col},
    }


def analyze(pkg: HwpxPackage, source_bytes: bytes | None = None, name: str = "") -> dict:
    fields: list[dict] = []
    items: list[dict] = []
    warnings: list[str] = []
    for part in pkg.section_parts():
        root = pkg.xml(part).getroot()
        fields += _field_slots(pkg, part, root)
        fields += _placeholder_slots(part, root)
        ls, it = _label_slots(part, root)
        fields += ls
        items += it

    # 동일 위치 중복 제거(명시적 지정이 휴리스틱보다 우선)
    taken = set()
    uniq = []
    for f in sorted(fields, key=lambda f: -f["confidence"]):
        loc = f["locator"]
        sig = (loc["kind"], loc.get("part"), loc.get("name"), loc.get("table"), loc.get("row"), loc.get("col"))
        if sig in taken:
            continue
        taken.add(sig)
        uniq.append(f)

    # 같은 키가 여러 번 나오면: 공통값은 공유, 개체 정보는 #2, #3 으로 분리
    counts = Counter()
    for f in uniq:
        base = f["key"]
        counts[base] += 1
        if counts[base] > 1 and base.split(".")[-1] not in SHAREABLE and f["source"] == "label_cell":
            f["key"] = f"{base}#{counts[base]}"
            warnings.append(f"'{base}' 항목이 여러 번 인식되어 '{f['key']}'로 구분했습니다. 필요하면 이름을 바꾸세요.")

    if len(items) > 1:
        warnings.append("품목표가 2개 이상 인식되었습니다. 첫 번째 표만 기본 품목표로 사용합니다.")
    low = [f["key"] for f in uniq if f["confidence"] < 0.8]
    if low:
        warnings.append("신뢰도가 낮은 자동 인식 항목이 있습니다. 확인 후 사용하세요: " + ", ".join(low))
    if not uniq and not items:
        warnings.append("입력 위치를 찾지 못했습니다. 양식에 {{항목명}}을 넣거나 누름틀/셀 이름을 지정하세요.")

    return {
        "schema_version": SCHEMA_VERSION,
        "template_id": template_id(source_bytes) if source_bytes else None,
        "name": name,
        "fields": sorted(uniq, key=lambda f: (f["locator"].get("part", ""), f["locator"].get("table", -1), f["locator"].get("row", -1), f["locator"].get("col", -1))),
        "items": items[:1],
        "warnings": warnings,
        "options": {"date_style": "kr", "vat_rate": 0.1, "vat_rounding": "floor", "vat_mode": "exclusive"},
    }


def apply_mapping(schema: dict, mapping: dict) -> dict:
    """사용자 수동 지정 반영.

    mapping 예시:
      {"rename": {"상호#2": "공급자.상호"},
       "remove": ["비고"],
       "add": [{"key": "현장명", "locator": {"kind": "cell", "part": "Contents/section0.xml", "table": 0, "row": 3, "col": 1}}],
       "options": {"date_style": "dot"}}
    """
    out = {**schema, "fields": [dict(f) for f in schema["fields"]]}
    ren = mapping.get("rename", {})
    rm = set(mapping.get("remove", []))
    out["fields"] = [f for f in out["fields"] if f["key"] not in rm]
    for f in out["fields"]:
        if f["key"] in ren:
            f["key"] = ren[f["key"]]
            f["source"] = f["source"] + "+user"
            f["confidence"] = 1.0
    for a in mapping.get("add", []):
        out["fields"].append({
            "key": a["key"], "label": a.get("label", a["key"]), "type": F.field_type(a["key"]),
            "source": "user", "confidence": 1.0, "locator": a["locator"],
        })
    out["options"] = {**schema.get("options", {}), **mapping.get("options", {})}
    return out


def describe(schema: dict) -> str:
    lines = [f"양식: {schema.get('name') or schema.get('template_id')}", "", "[인식된 입력 항목]"]
    for f in schema["fields"]:
        loc = f["locator"]
        where = loc["kind"] if loc["kind"] != "cell" else f"표{loc['table']+1} {loc['row']+1}행 {loc['col']+1}열"
        lines.append(f"  - {f['key']:<16} ({f['type']}, {f['source']}, 신뢰도 {f['confidence']:.2f}, 위치: {where})")
    for it in schema.get("items", []):
        lines.append(f"[품목표] 열: {', '.join(it['columns'])} / 빈 행 {it['capacity']}개 (초과 시 행 자동 확장)")
    if schema.get("warnings"):
        lines.append("")
        lines += ["[확인 필요] " + w for w in schema["warnings"]]
    return "\n".join(lines)
