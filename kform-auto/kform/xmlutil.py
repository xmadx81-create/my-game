"""OWPML(HWPX) XML 조작 도우미.

모든 편집은 '지정된 문단/셀의 텍스트'만 바꾼다. 문단·글자 모양 참조(paraPrIDRef,
charPrIDRef), 테두리, 셀 크기, 이미지 등은 건드리지 않는다.
"""

from __future__ import annotations

import copy
import random
from dataclasses import dataclass

from lxml import etree

from .package import HP

T_P = HP + "p"
T_RUN = HP + "run"
T_T = HP + "t"
T_TBL = HP + "tbl"
T_TR = HP + "tr"
T_TC = HP + "tc"
T_SUBLIST = HP + "subList"
T_LINESEG = HP + "linesegarray"
T_CELLADDR = HP + "cellAddr"
T_CELLSPAN = HP + "cellSpan"
T_CELLSZ = HP + "cellSz"
T_TAB = HP + "tab"
T_LINEBREAK = HP + "lineBreak"
T_CTRL = HP + "ctrl"
T_FIELDBEGIN = HP + "fieldBegin"
T_FIELDEND = HP + "fieldEnd"


# ---------------- 텍스트 ----------------

def t_text(t: etree._Element) -> str:
    parts = [t.text or ""]
    for ch in t:
        if ch.tag == T_TAB:
            parts.append("\t")
        elif ch.tag == T_LINEBREAK:
            parts.append("\n")
        parts.append(ch.tail or "")
    return "".join(parts)


def own_runs(p: etree._Element) -> list[etree._Element]:
    return [r for r in p if r.tag == T_RUN]


def own_ts(p: etree._Element) -> list[etree._Element]:
    """문단에 직접 속한 hp:t (중첩 표·글상자 안의 텍스트 제외)."""
    return [c for r in own_runs(p) for c in r if c.tag == T_T]


def paragraph_text(p: etree._Element) -> str:
    return "".join(t_text(t) for t in own_ts(p))


def cell_paragraphs(tc: etree._Element) -> list[etree._Element]:
    sub = tc.find(T_SUBLIST)
    return [p for p in sub if p.tag == T_P] if sub is not None else []


def cell_text(tc: etree._Element) -> str:
    return "\n".join(paragraph_text(p) for p in cell_paragraphs(tc)).strip()


def body_paragraphs(root: etree._Element):
    """섹션 안의 모든 문단(표 셀 안 문단 포함), 문서 순서."""
    return root.iter(T_P)


# ---------------- 텍스트 쓰기 ----------------

def new_para_id(root: etree._Element, used: set[str] | None = None) -> str:
    """문서 안에서 겹치지 않는 문단 id 생성."""
    if used is None:
        used = {p.get("id", "") for p in root.iter(T_P)}
    while True:
        cand = str(random.randint(10_000_000, 2_000_000_000))
        if cand not in used:
            used.add(cand)
            return cand


def _fill_t(t: etree._Element, value: str) -> None:
    for ch in list(t):
        t.remove(ch)
    lines = value.split("\n")
    t.text = lines[0]
    for line in lines[1:]:
        br = etree.SubElement(t, T_LINEBREAK)
        br.tail = line


def drop_lineseg(p: etree._Element) -> None:
    """수정한 문단의 줄 배치 캐시를 제거 → 한글이 열 때 다시 계산한다."""
    for ls in p.findall(T_LINESEG):
        p.remove(ls)


def set_paragraph_text(p: etree._Element, value: str, char_pr: str | None = None) -> None:
    ts = own_ts(p)
    if ts:
        _fill_t(ts[0], value)
        for extra in ts[1:]:
            _fill_t(extra, "")
    else:
        runs = [r for r in own_runs(p) if not any(c.tag in (T_CTRL, T_TBL) or c.tag.endswith("secPr") for c in r)]
        if runs:
            run = runs[0]
        else:
            run = etree.SubElement(p, T_RUN)
            run.set("charPrIDRef", char_pr or "0")
            # run 은 linesegarray 보다 앞에 와야 한다
            ls = p.find(T_LINESEG)
            if ls is not None:
                ls.addprevious(run)
        t = etree.SubElement(run, T_T)
        _fill_t(t, value)
    drop_lineseg(p)


def first_char_pr(tc: etree._Element) -> str | None:
    for p in cell_paragraphs(tc):
        for r in own_runs(p):
            return r.get("charPrIDRef")
    return None


def set_cell_text(tc: etree._Element, value: str, char_pr: str | None = None) -> None:
    paras = cell_paragraphs(tc)
    if not paras:
        raise ValueError("셀에 문단이 없습니다.")
    set_paragraph_text(paras[0], value, char_pr or first_char_pr(tc))
    tc.set("dirty", "1")


# ---------------- 표 격자 ----------------

@dataclass
class Cell:
    tc: etree._Element
    row: int
    col: int
    rowspan: int
    colspan: int

    @property
    def text(self) -> str:
        return cell_text(self.tc)


def cell_info(tc: etree._Element) -> Cell:
    addr = tc.find(T_CELLADDR)
    span = tc.find(T_CELLSPAN)
    return Cell(
        tc=tc,
        row=int(addr.get("rowAddr", 0)),
        col=int(addr.get("colAddr", 0)),
        rowspan=int(span.get("rowSpan", 1)) if span is not None else 1,
        colspan=int(span.get("colSpan", 1)) if span is not None else 1,
    )


class Grid:
    def __init__(self, tbl: etree._Element):
        self.tbl = tbl
        self.cells: list[Cell] = [cell_info(tc) for tr in tbl if tr.tag == T_TR for tc in tr if tc.tag == T_TC]
        self.at: dict[tuple[int, int], Cell] = {}
        for c in self.cells:
            for r in range(c.row, c.row + c.rowspan):
                for k in range(c.col, c.col + c.colspan):
                    self.at[(r, k)] = c
        self.rows = int(tbl.get("rowCnt", 0)) or (max((c.row + c.rowspan for c in self.cells), default=0))
        self.cols = int(tbl.get("colCnt", 0)) or (max((c.col + c.colspan for c in self.cells), default=0))

    def get(self, row: int, col: int) -> Cell | None:
        c = self.at.get((row, col))
        return c if c is not None and c.row == row and c.col == col else None

    def covering(self, row: int, col: int) -> Cell | None:
        return self.at.get((row, col))

    def row_cells(self, row: int) -> list[Cell]:
        return sorted([c for c in self.cells if c.row == row], key=lambda c: c.col)

    def tr_of_row(self, row: int) -> etree._Element | None:
        for c in self.cells:
            if c.row == row:
                return c.tc.getparent()
        return None


def tables_in(root: etree._Element) -> list[etree._Element]:
    return list(root.iter(T_TBL))


# ---------------- 표 행 복제(품목행 자동 확장) ----------------

def insert_row_after(grid: Grid, src_row: int, count: int) -> list[int]:
    """src_row 를 count 번 복제해 바로 아래에 삽입. 새 행 번호 목록 반환.

    - src_row 자체에 세로 병합 셀이 있으면 거부(안전하게 실패).
    - 위에서 내려와 src_row 를 덮는 병합 셀은 rowSpan 을 늘린다.
    """
    tbl = grid.tbl
    src_tr = grid.tr_of_row(src_row)
    if src_tr is None:
        raise ValueError("복제할 행을 찾을 수 없습니다.")
    for c in grid.row_cells(src_row):
        if c.rowspan > 1:
            raise ValueError("세로 병합 셀이 있는 행은 자동 확장할 수 없습니다.")
    root = tbl.getroottree().getroot()
    row_h = max((int(c.tc.find(T_CELLSZ).get("height", 0)) for c in grid.row_cells(src_row) if c.tc.find(T_CELLSZ) is not None), default=0)

    # 이후 행 주소 밀기
    for c in grid.cells:
        if c.row > src_row:
            c.tc.find(T_CELLADDR).set("rowAddr", str(c.row + count))
        elif c.row < src_row <= c.row + c.rowspan - 1:
            span = c.tc.find(T_CELLSPAN)
            span.set("rowSpan", str(c.rowspan + count))
            sz = c.tc.find(T_CELLSZ)
            if sz is not None:
                sz.set("height", str(int(sz.get("height", 0)) + row_h * count))

    used_ids = {p.get("id", "") for p in root.iter(T_P)}
    new_rows = []
    anchor = src_tr
    for i in range(1, count + 1):
        clone = copy.deepcopy(src_tr)
        for tc in clone.findall(T_TC):
            tc.find(T_CELLADDR).set("rowAddr", str(src_row + i))
            for p in cell_paragraphs(tc):
                p.set("id", new_para_id(root, used_ids))
                for t in own_ts(p):
                    _fill_t(t, "")
                drop_lineseg(p)
        anchor.addnext(clone)
        anchor = clone
        new_rows.append(src_row + i)

    tbl.set("rowCnt", str(int(tbl.get("rowCnt", grid.rows)) + count))
    sz = tbl.find(HP + "sz")
    if sz is not None and sz.get("height"):
        sz.set("height", str(int(sz.get("height")) + row_h * count))
    for z in tbl.iter(HP + "cellzone"):
        for attr in ("startRowAddr", "endRowAddr"):
            if z.get(attr) and int(z.get(attr)) > src_row:
                z.set(attr, str(int(z.get(attr)) + count))
    return new_rows
