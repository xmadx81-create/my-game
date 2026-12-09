"""양식 자동 채움.

입력 대상(스키마의 locator)으로 지정된 위치의 '텍스트'만 바꾸고,
나머지 영역(서식·표·이미지·머리말/꼬리말)은 원본 그대로 유지한다.
"""

from __future__ import annotations

import time
from dataclasses import dataclass, field

from lxml import etree

from . import fields as F
from .calc import compute
from .package import HwpxPackage, KFormError
from .xmlutil import (
    T_CTRL,
    T_FIELDBEGIN,
    T_FIELDEND,
    T_P,
    T_RUN,
    T_T,
    T_TC,
    Grid,
    _fill_t,
    drop_lineseg,
    insert_row_after,
    own_runs,
    own_ts,
    set_cell_text,
    tables_in,
)
from .analyze import PLACEHOLDER_RE


@dataclass
class FillReport:
    filled: list[dict] = field(default_factory=list)
    missing: list[str] = field(default_factory=list)
    unused: list[str] = field(default_factory=list)
    warnings: list[str] = field(default_factory=list)
    items_written: int = 0
    rows_added: int = 0
    elapsed_ms: float = 0.0
    modified_parts: list[str] = field(default_factory=list)

    def to_dict(self) -> dict:
        return self.__dict__.copy()


# ---------------- 데이터 정규화 ----------------

def split_data(data: dict) -> tuple[dict, list[dict]]:
    if isinstance(data.get("fields"), dict):
        return dict(data.get("fields", {})), list(data.get("items", []))
    d = dict(data)
    items = d.pop("items", []) or []
    return d, list(items)


def _normalize_item(it: dict) -> dict:
    out = {}
    for k, v in it.items():
        ck = F.match_item_column(str(k)) or str(k)
        out[ck] = v
    return out


class _Resolver:
    """스키마 키 ↔ 데이터 키 매칭(동의어·그룹 접두어 허용)."""

    def __init__(self, data: dict, schema_keys: list[str]):
        self.data = data
        self.used: set[str] = set()
        self.by_canon: dict[str, str] = {}
        for k in data:
            group, _, base = k.rpartition(".")
            canon = F.match_label(base) or base
            self.by_canon.setdefault((group + "." if group else "") + canon, k)
        self.base_count: dict[str, int] = {}
        for sk in schema_keys:
            b = sk.split(".")[-1]
            self.base_count[b] = self.base_count.get(b, 0) + 1

    def get(self, key: str):
        if key in self.data:
            self.used.add(key)
            return self.data[key], True
        if key in self.by_canon:
            dk = self.by_canon[key]
            self.used.add(dk)
            return self.data[dk], True
        base = key.split(".")[-1]
        if "." in key and "#" not in base and self.base_count.get(base, 0) == 1 and base in self.by_canon:
            dk = self.by_canon[base]
            self.used.add(dk)
            return self.data[dk], True
        return None, False


# ---------------- 위치별 쓰기 ----------------

def _write_clickhere(root, name: str, value: str) -> int:
    n = 0
    for p in root.iter(T_P):
        inside, begin_id, begin_run, ts = False, None, None, []
        for run in own_runs(p):
            for ch in run:
                if ch.tag == T_CTRL:
                    fb = ch.find(T_FIELDBEGIN)
                    fe = ch.find(T_FIELDEND)
                    if fb is not None and (fb.get("type") or "").upper() == "CLICK_HERE" and (fb.get("name") or "").strip() == name:
                        inside, begin_id, begin_run, ts = True, fb.get("id"), run, []
                    elif fe is not None and inside and (begin_id is None or fe.get("beginIDRef") in (None, begin_id)):
                        if ts:
                            _fill_t(ts[0], value)
                            for t in ts[1:]:
                                _fill_t(t, "")
                        else:
                            new_run = etree.Element(T_RUN)
                            new_run.set("charPrIDRef", begin_run.get("charPrIDRef", "0"))
                            t = etree.SubElement(new_run, T_T)
                            _fill_t(t, value)
                            if run is begin_run:
                                # 같은 run 안에 begin/end 가 있으면 t 를 end ctrl 앞에 삽입
                                ch.addprevious(t)
                            else:
                                run.addprevious(new_run)
                        drop_lineseg(p)
                        inside = False
                        n += 1
                elif ch.tag == T_T and inside:
                    ts.append(ch)
    return n


def _write_cellname(root, name: str, value: str) -> int:
    n = 0
    for tc in root.iter(T_TC):
        if (tc.get("name") or "").strip() == name:
            set_cell_text(tc, value)
            n += 1
    return n


def _replace_placeholders(root, values: dict[str, str]) -> tuple[int, set[str]]:
    """문단 안의 {{이름}} 을 값으로 치환. run 경계로 쪼개진 자리표시자도 처리."""
    count, seen = 0, set()
    for p in root.iter(T_P):
        segs = []  # (element, attr, text)
        for t in own_ts(p):
            segs.append([t, "text", t.text or ""])
            for ch in t:
                segs.append([ch, "tail", ch.tail or ""])
        full = "".join(s[2] for s in segs)
        matches = [m for m in PLACEHOLDER_RE.finditer(full) if m.group(1).strip() in values]
        if not matches:
            continue
        for m in reversed(matches):
            name = m.group(1).strip()
            seen.add(name)
            val = values[name].replace("\n", " ")
            start, end, pos, first = m.start(), m.end(), 0, True
            for s in segs:
                s_start, s_end = pos, pos + len(s[2])
                pos = s_end
                if s_end <= start or s_start >= end:
                    continue
                a, b = max(start, s_start) - s_start, min(end, s_end) - s_start
                s[2] = s[2][:a] + (val if first else "") + s[2][b:]
                first = False
            # 다음 매치를 위해 위치 재계산 불필요(뒤에서부터 처리)
            count += 1
        for el, attr, text in segs:
            setattr(el, attr, text)
        drop_lineseg(p)
    return count, seen


# ---------------- 메인 ----------------

def fill(template: bytes, schema: dict, data: dict, *, allow_mismatch: bool = False, strict: bool = False) -> tuple[bytes, FillReport]:
    t0 = time.perf_counter()
    pkg = HwpxPackage.from_bytes(template)
    rep = FillReport()
    options = dict(schema.get("options", {}))
    date_style = options.get("date_style", "kr")

    raw_fields, raw_items = split_data(data)
    items = [_normalize_item(it) for it in raw_items]
    item_spec = schema["items"][0] if schema.get("items") else None
    if item_spec and "세액" in item_spec["columns"]:
        options["_item_tax_column"] = True
    if items and not item_spec:
        rep.warnings.append("데이터에 품목이 있으나 양식에서 품목표를 찾지 못했습니다. 품목은 입력되지 않았습니다.")

    # 계산 필드: 데이터에 동의어로 들어온 금액 키를 대표 키로 맞춘 뒤 계산
    canon_fields = {}
    for k, v in raw_fields.items():
        group, _, base = k.rpartition(".")
        c = F.match_label(base) or base
        canon_fields[(group + "." if group else "") + c if c in F.MONEY_FIELDS else k] = v
    computed, items, cw = compute(canon_fields, items, options, allow_mismatch=allow_mismatch)
    rep.warnings += cw

    resolver = _Resolver(computed, [f["key"] for f in schema["fields"]])

    # 1) 셀 위치를 먼저 요소로 고정(품목행 확장 시 행 번호가 바뀌므로)
    resolved = []
    for f in schema["fields"]:
        loc = f["locator"]
        val, ok = resolver.get(f["key"])
        if not ok or val in (None, ""):
            rep.missing.append(f["key"])
            if loc["kind"] == "placeholder" and options.get("clear_missing_placeholders", True):
                # 값이 없는 {{항목}} 은 빈칸으로 지운다(누락 목록에는 남김)
                resolved.append((f, "", None))
            continue
        text, w = F.format_value(f["key"], val, date_style=date_style)
        rep.warnings += w
        target = None
        if loc["kind"] == "cell":
            root = pkg.xml(loc["part"]).getroot()
            tbls = tables_in(root)
            if loc["table"] >= len(tbls):
                raise KFormError("E_LOCATOR", f"'{f['key']}' 위치(표 {loc['table']+1})를 찾을 수 없습니다.", "양식이 바뀌었으면 다시 분석하세요.")
            cell = Grid(tbls[loc["table"]]).get(loc["row"], loc["col"])
            if cell is None:
                raise KFormError("E_LOCATOR", f"'{f['key']}' 위치(셀 {loc['row']+1},{loc['col']+1})를 찾을 수 없습니다.")
            target = cell.tc
        resolved.append((f, text, target))

    # 2) 품목표
    if item_spec and items:
        loc = item_spec["locator"]
        root = pkg.xml(loc["part"]).getroot()
        tbl = tables_in(root)[loc["table"]]
        rows = list(loc["rows"])
        if len(items) > len(rows):
            need = len(items) - len(rows)
            try:
                new_rows = insert_row_after(Grid(tbl), rows[-1], need)
            except ValueError as e:
                raise KFormError("E_ROW_EXPAND", f"품목 {len(items)}개가 빈 행 {len(rows)}개를 초과하고 자동 확장에 실패했습니다: {e}", "양식의 품목 행을 늘리거나 품목을 나눠 생성하세요.")
            rows += new_rows
            rep.rows_added = need
        grid = Grid(tbl)
        for it, r in zip(items, rows):
            for col_key, col in loc["columns"].items():
                if col_key not in it or it[col_key] in (None, ""):
                    continue
                cell = grid.get(r, col)
                if cell is None:
                    continue
                v = it[col_key]
                if col_key in ("단가", "금액", "세액") or (col_key == "수량" and isinstance(v, (int, float))):
                    text = F.format_money(v)
                else:
                    text = str(v)
                set_cell_text(cell.tc, text)
        rep.items_written = len(items)
        pkg.mark_dirty(loc["part"])

    # 3) 값 쓰기
    placeholder_vals: dict[str, dict[str, str]] = {}
    for f, text, target in resolved:
        loc = f["locator"]
        root = pkg.xml(loc["part"]).getroot()
        kind = loc["kind"]
        if kind == "cell":
            set_cell_text(target, text)
            n = 1
        elif kind == "cellname":
            n = _write_cellname(root, loc["name"], text)
        elif kind == "clickhere":
            n = _write_clickhere(root, loc["name"], text)
        elif kind == "placeholder":
            placeholder_vals.setdefault(loc["part"], {})[loc["name"]] = text
            n = 1
        else:
            rep.warnings.append(f"알 수 없는 위치 유형: {kind}")
            continue
        if n == 0:
            rep.warnings.append(f"'{f['key']}' 입력 위치를 문서에서 찾지 못했습니다.")
            continue
        pkg.mark_dirty(loc["part"])
        if text:
            rep.filled.append({"key": f["key"], "value": text, "kind": kind})
    for part, vals in placeholder_vals.items():
        _replace_placeholders(pkg.xml(part).getroot(), vals)

    rep.unused = sorted(k for k in raw_fields if k not in resolver.used and k not in ("공급가액", "세액", "합계금액"))
    if strict and rep.missing:
        raise KFormError("E_MISSING_FIELDS", "필수 항목 누락: " + ", ".join(rep.missing), "데이터를 보완하거나 strict 옵션을 끄세요.")
    out = pkg.to_bytes()
    rep.modified_parts = sorted(pkg.dirty_parts)
    rep.elapsed_ms = round((time.perf_counter() - t0) * 1000, 2)
    return out, rep
