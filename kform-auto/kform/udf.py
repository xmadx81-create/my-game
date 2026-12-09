"""튀르키예 UYAP UDF 문서 자동 채움·보존 검수 (기술 실증용).

형식 근거
- 공식 기술 명세는 찾지 못했다. 아래 구조는 서로 다른 공개 구현 3종(npm udfpdf[Apache-2.0],
  udf-cli[MIT], js-udf-tools[MIT])이 공통으로 읽고 쓰는 구조를 따랐다.
- UDF = ZIP 안의 content.xml
    <template format_id="1.8" ...>
      <content><![CDATA[문서 전체 텍스트]]></content>
      <properties><pageFormat .../></properties>
      <elements> <paragraph><content startOffset=".." length=".."/>...</paragraph> 표·머리말 등 </elements>
      <styles><style .../></styles>
    </template>
- 서식 조각(content·field·space 등)은 전체 텍스트의 [startOffset, startOffset+length) 구간을 가리킨다.
  위치 단위는 유니코드 코드포인트(파이썬 문자열 인덱스와 같음)로 본다(udfpdf의 rune 단위 처리와 일치).

이 모듈이 하는 일
- 텍스트 안의 {{항목}} 자리표시를 값으로 바꾸고, 모든 위치(startOffset·length)를 다시 계산한다.
- 채운 결과가 원본과 비교해 '자리표시 외에는 바뀐 것이 없는지' 검수한다.

한계(미확인)
- 실제 UYAP Doküman Editörü로 만든 파일로 시험하지 않았다. 결과 파일이 UYAP 편집기에서
  열리는지, 전자서명이 되는지는 확인하지 않았다.
"""

from __future__ import annotations

import io
import re
import zipfile
from dataclasses import dataclass, field

from lxml import etree

from .package import KFormError

PLACEHOLDER = re.compile(r"\{\{\s*([^{}]+?)\s*\}\}")
CONTENT_PART = "content.xml"
MAX_CONTENT_BYTES = 50 * 1024 * 1024


def _parser() -> etree.XMLParser:
    # 외부 엔티티·네트워크 차단(XXE 방지), CDATA 유지
    return etree.XMLParser(resolve_entities=False, no_network=True, huge_tree=False, strip_cdata=False)


def is_udf(data: bytes) -> bool:
    if data[:2] != b"PK":
        return False
    try:
        with zipfile.ZipFile(io.BytesIO(data)) as zf:
            if CONTENT_PART not in zf.namelist():
                return False
            head = zf.read(CONTENT_PART)[:2048]
    except zipfile.BadZipFile:
        return False
    return b"<template" in head


@dataclass
class UdfDocument:
    entries: list[zipfile.ZipInfo]
    raw: dict[str, bytes]
    root: etree._Element

    @classmethod
    def from_bytes(cls, data: bytes) -> "UdfDocument":
        if not is_udf(data):
            raise KFormError("NOT_UDF", "UDF 파일이 아닙니다.", "content.xml에 <template> 루트가 있는 ZIP이어야 합니다.")
        with zipfile.ZipFile(io.BytesIO(data)) as zf:
            entries = zf.infolist()
            if sum(i.file_size for i in entries) > MAX_CONTENT_BYTES:
                raise KFormError("TOO_LARGE", "UDF 파일이 너무 큽니다.", "50MB 이하 파일만 처리합니다.")
            raw = {i.filename: zf.read(i.filename) for i in entries}
        root = etree.fromstring(raw[CONTENT_PART], _parser())
        if root.tag != "template":
            raise KFormError("NOT_UDF", "UDF 루트 요소가 <template>가 아닙니다.", "")
        return cls(entries, raw, root)

    # ---------- 읽기 ----------
    @property
    def content_el(self) -> etree._Element:
        el = self.root.find("content")
        if el is None:
            raise KFormError("BAD_UDF", "UDF에 <content> 요소가 없습니다.", "")
        return el

    @property
    def text(self) -> str:
        return self.content_el.text or ""

    def ranged_elements(self) -> list[etree._Element]:
        """startOffset 속성이 있는 모든 요소(본문·표·머리말 안 포함)."""
        out = []
        for el in self.root.iter():
            if isinstance(el.tag, str) and el.get("startOffset") is not None:
                out.append(el)
        return out

    def placeholders(self) -> list[str]:
        seen: list[str] = []
        for m in PLACEHOLDER.finditer(self.text):
            if m.group(1) not in seen:
                seen.append(m.group(1))
        return seen

    # ---------- 쓰기 ----------
    def to_bytes(self) -> bytes:
        xml = etree.tostring(self.root, xml_declaration=True, encoding="UTF-8")
        buf = io.BytesIO()
        with zipfile.ZipFile(buf, "w") as zf:
            for info in self.entries:
                data = xml if info.filename == CONTENT_PART else self.raw[info.filename]
                zi = zipfile.ZipInfo(info.filename, date_time=info.date_time)
                zi.compress_type = info.compress_type
                zi.external_attr = info.external_attr
                zf.writestr(zi, data)
        return buf.getvalue()


@dataclass
class UdfFillReport:
    filled: dict[str, str] = field(default_factory=dict)
    missing: list[str] = field(default_factory=list)
    unused: list[str] = field(default_factory=list)
    replacements: int = 0

    def to_dict(self) -> dict:
        return {"filled": self.filled, "missing": self.missing, "unused": self.unused, "replacements": self.replacements}


def _plan(text: str, values: dict[str, str]) -> tuple[str, list[tuple[int, int, int]]]:
    """(새 텍스트, [(원래 시작, 원래 끝, 새 길이)])"""
    spans: list[tuple[int, int, int]] = []
    out: list[str] = []
    last = 0
    for m in PLACEHOLDER.finditer(text):
        key = m.group(1)
        if key not in values:
            continue
        out.append(text[last:m.start()])
        out.append(values[key])
        spans.append((m.start(), m.end(), len(values[key])))
        last = m.end()
    out.append(text[last:])
    return "".join(out), spans


def _map_pos(p: int, spans: list[tuple[int, int, int]], *, is_end: bool) -> int:
    """원래 위치 p → 새 위치. 자리표시 내부를 가리키면 오류."""
    shift = 0
    for s, e, n in spans:
        if e <= p:
            shift += n - (e - s)
        elif s < p < e:
            raise KFormError("SPLIT_PLACEHOLDER", "자리표시가 서식 조각 경계에 걸쳐 있습니다.",
                             "UDF 편집기에서 {{항목}} 전체에 같은 서식을 적용한 뒤 다시 저장하세요.")
        elif p == s and is_end:
            break
        else:
            break
    return p + shift


def fill_udf(data: bytes, values: dict, *, strict: bool = False) -> tuple[bytes, UdfFillReport]:
    doc = UdfDocument.from_bytes(data)
    text = doc.text
    keys = doc.placeholders()
    vals = {k: ("" if values[k] is None else str(values[k])) for k in keys if k in values}
    rep = UdfFillReport(filled=vals, missing=[k for k in keys if k not in values],
                        unused=[k for k in values if k not in keys])
    if strict and rep.missing:
        raise KFormError("MISSING", f"값이 없는 항목: {', '.join(rep.missing)}", "데이터에 해당 열을 추가하세요.")
    for k, v in vals.items():
        if PLACEHOLDER.search(v):
            raise KFormError("BAD_VALUE", f"값에 자리표시 형식이 들어 있습니다: {k}", "")

    new_text, spans = _plan(text, vals)
    rep.replacements = len(spans)
    for el in doc.ranged_elements():
        s = int(el.get("startOffset"))
        n = int(el.get("length") or 0)
        ns = _map_pos(s, spans, is_end=False)
        ne = _map_pos(s + n, spans, is_end=True)
        el.set("startOffset", str(ns))
        if el.get("length") is not None:
            el.set("length", str(ne - ns))
    doc.content_el.text = etree.CDATA(new_text)
    return doc.to_bytes(), rep


def _strip_offsets(root: etree._Element) -> bytes:
    r = etree.fromstring(etree.tostring(root), _parser())
    for el in r.iter():
        if isinstance(el.tag, str) and el.get("startOffset") is not None:
            for a in ("startOffset", "length"):
                el.attrib.pop(a, None)
    c = r.find("content")
    if c is not None:
        c.text = ""
    return etree.tostring(r, method="c14n")


def verify_udf(original: bytes, result: bytes, values: dict) -> dict:
    """채움 결과가 '자리표시 외에는 그대로'인지 검수한다."""
    a, b = UdfDocument.from_bytes(original), UdfDocument.from_bytes(result)
    issues: list[str] = []

    # 1) content.xml 외 파트(이미지 등) 바이트 동일
    if sorted(a.raw) != sorted(b.raw):
        issues.append(f"파트 구성 변경: {sorted(set(a.raw) ^ set(b.raw))}")
    for name in a.raw:
        if name != CONTENT_PART and a.raw.get(name) != b.raw.get(name):
            issues.append(f"파트 변경: {name}")

    # 2) 요소·속성 구조 동일(위치 값과 본문 텍스트만 제외)
    if _strip_offsets(a.root) != _strip_offsets(b.root):
        issues.append("문서 구조(요소·서식 속성)가 바뀌었습니다.")

    # 3) 본문 텍스트 = 원본에서 자리표시만 값으로 바꾼 것
    keys = a.placeholders()
    vals = {k: ("" if values[k] is None else str(values[k])) for k in keys if k in values}
    expected, _ = _plan(a.text, vals)
    if b.text != expected:
        issues.append("자리표시 외 본문 텍스트가 바뀌었습니다.")

    # 4) 서식 조각마다 가리키는 텍스트 = 원본 조각 텍스트에서 자리표시만 바꾼 것
    ra, rb = a.ranged_elements(), b.ranged_elements()
    if len(ra) != len(rb):
        issues.append(f"서식 조각 수 변경: {len(ra)} → {len(rb)}")
    else:
        for i, (x, y) in enumerate(zip(ra, rb)):
            xs, xn = int(x.get("startOffset")), int(x.get("length") or 0)
            ys, yn = int(y.get("startOffset")), int(y.get("length") or 0)
            want, _ = _plan(a.text[xs:xs + xn], vals)
            got = b.text[ys:ys + yn]
            if want != got:
                issues.append(f"{i}번 서식 조각 내용 불일치: {want!r} → {got!r}")
                break
            if ys + yn > len(b.text):
                issues.append(f"{i}번 서식 조각이 본문 범위를 벗어났습니다.")
                break

    # 5) 남은 자리표시·값 반영
    left = [k for k in PLACEHOLDER.findall(b.text) if k in vals]
    if left:
        issues.append(f"채워지지 않은 자리표시: {left}")
    return {"ok": not issues, "issues": issues, "placeholders": keys, "filled": list(vals)}


def batch_udf(template: bytes, rows: list[dict], *, filename_pattern: str = "", strict: bool = True) -> tuple[bytes, list[dict]]:
    """행마다 UDF 1건을 만들어 ZIP으로 묶는다. 검수에 실패한 건은 넣지 않고 기록만 한다."""
    from .batch import make_filename

    log: list[dict] = []
    buf = io.BytesIO()
    used: set[str] = set()
    with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as zf:
        for i, row in enumerate(rows, start=1):
            try:
                out, rep = fill_udf(template, row, strict=strict)
                v = verify_udf(template, out, row)
                if not v["ok"]:
                    log.append({"index": i, "status": "verify_failed", "issues": v["issues"]})
                    continue
                name = make_filename(filename_pattern, row, i, ext="udf")
                while name in used:
                    name = name[:-4] + f"_{i}.udf"
                used.add(name)
                zf.writestr(name, out)
                log.append({"index": i, "status": "ok", "file": name, "missing": rep.missing})
            except KFormError as e:
                log.append({"index": i, "status": "error", "error": e.message})
    return buf.getvalue(), log
