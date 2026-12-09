"""문서 형식 자동 판별 (Global Form Lock 공통 엔진).

파일 확장자를 믿지 않고 내용(시그니처·내부 구조)으로 형식을 판별한다.
판별 결과에는 근거(basis)와 이 엔진이 현재 지원하는 처리(supported)를 함께 돌려준다.

추가로 DOCX·HWPX 안에서 '구형 글꼴 인코딩'(유니코드가 아닌 글꼴 꼼수 인코딩)
흔적을 찾는다. 예) 네팔 Preeti, 스리랑카 FM Abhaya, 인도 Kruti Dev, 미얀마 Zawgyi.
이 단계는 '탐지'만 한다. 변환은 국가별 시장조사 결과에 따라 착수 여부를 정한다.
"""

from __future__ import annotations

import io
import json
import re
import zipfile
from collections import Counter

from lxml import etree

from .package import HWPX_MIMETYPE, OLE_SIGNATURE

# ---------------------------------------------------------------------------
# [수정 위치] 구형 글꼴 목록. 글꼴 이름(소문자, 공백 제거)의 앞부분으로 비교한다.
# 근거가 확인된 글꼴만 추가할 것.
# ---------------------------------------------------------------------------
LEGACY_FONTS: dict[str, dict] = {
    "preeti": {"country": "NP", "script": "Devanagari(네팔어)", "note": "네팔 대표 구형 글꼴"},
    "kantipur": {"country": "NP", "script": "Devanagari(네팔어)", "note": ""},
    "sagarmatha": {"country": "NP", "script": "Devanagari(네팔어)", "note": ""},
    "pcsnepali": {"country": "NP", "script": "Devanagari(네팔어)", "note": ""},
    "fmabhaya": {"country": "LK", "script": "Sinhala", "note": "스리랑카 대표 구형 글꼴"},
    "fmmalithi": {"country": "LK", "script": "Sinhala", "note": ""},
    "fmbindumathi": {"country": "LK", "script": "Sinhala", "note": ""},
    "fmganganee": {"country": "LK", "script": "Sinhala", "note": ""},
    "dl-manel": {"country": "LK", "script": "Sinhala", "note": ""},
    "dlmanel": {"country": "LK", "script": "Sinhala", "note": ""},
    "kaputa": {"country": "LK", "script": "Sinhala", "note": ""},
    "bamini": {"country": "LK", "script": "Tamil", "note": "타밀어 구형 글꼴"},
    "krutidev": {"country": "IN", "script": "Devanagari(힌디어)", "note": ""},
    "sutonnymj": {"country": "BD", "script": "Bengali", "note": "Bijoy 계열"},
    "zawgyi": {"country": "MM", "script": "Myanmar", "note": "미얀마 비유니코드 표준"},
    ".vntime": {"country": "VN", "script": "Latin(베트남어, TCVN3)", "note": ""},
    "vni-": {"country": "VN", "script": "Latin(베트남어, VNI)", "note": ""},
    "limon": {"country": "KH", "script": "Khmer", "note": ""},
}

W_NS = "http://schemas.openxmlformats.org/wordprocessingml/2006/main"
W = "{%s}" % W_NS

# 형식별로 현재 엔진이 할 수 있는 일(검증된 것만 적는다)
SUPPORT = {
    "hwpx": ["analyze", "fill", "batch", "verify"],
    "hwp": ["convert(→hwpx, 한글 프로그램 열림 미확인)"],
    "docx": ["detect", "legacy_font_scan"],
    "xlsx": ["data_input"],
    "udf": ["fill", "verify"],
    "csv": ["data_input"],
    "json": ["data_input"],
}


def _parser() -> etree.XMLParser:
    return etree.XMLParser(resolve_entities=False, no_network=True, huge_tree=False)


def _font_key(name: str) -> str:
    return re.sub(r"\s+", "", (name or "").lower())


def match_legacy_font(name: str) -> dict | None:
    key = _font_key(name)
    for prefix, info in LEGACY_FONTS.items():
        if key.startswith(prefix):
            return {"font": name, **info}
    return None


def _ole_streams(data: bytes) -> list[str]:
    try:
        import olefile

        ole = olefile.OleFileIO(io.BytesIO(data))
        try:
            return ["/".join(p) for p in ole.listdir(streams=True, storages=True)]
        finally:
            ole.close()
    except Exception:
        return []


def _detect_ole(data: bytes, filename: str) -> dict:
    streams = _ole_streams(data)
    names = {s.split("/")[0] for s in streams}
    if "FileHeader" in names and "BodyText" in names:
        return {"format": "hwp", "confidence": "high", "basis": "OLE + FileHeader·BodyText 스트림"}
    if "WordDocument" in names:
        return {"format": "doc", "confidence": "high", "basis": "OLE + WordDocument 스트림"}
    if "Workbook" in names or "Book" in names:
        return {"format": "xls", "confidence": "high", "basis": "OLE + Workbook 스트림"}
    ext = filename.lower().rsplit(".", 1)[-1] if "." in filename else ""
    if ext in ("jtd", "jtt", "jtdc"):
        # 이치타로 내부 구조는 공개 명세를 확인하지 못했다. 확장자 + OLE 시그니처로만 추정한다.
        return {"format": "jtd", "confidence": "low", "basis": "OLE 시그니처 + 확장자(내부 구조 미확인)"}
    return {"format": "ole-unknown", "confidence": "low", "basis": f"OLE 복합문서(스트림 {sorted(names)[:8]})"}


def _detect_zip(data: bytes) -> dict:
    try:
        with zipfile.ZipFile(io.BytesIO(data)) as zf:
            names = set(zf.namelist())
            if "mimetype" in names:
                mt = zf.read("mimetype").strip()
                if mt == HWPX_MIMETYPE:
                    return {"format": "hwpx", "confidence": "high", "basis": "mimetype=application/hwp+zip"}
                if mt.startswith(b"application/vnd.oasis.opendocument"):
                    kind = mt.decode(errors="replace").rsplit(".", 1)[-1]
                    return {"format": {"text": "odt", "spreadsheet": "ods"}.get(kind, "odf"), "confidence": "high",
                            "basis": f"mimetype={mt.decode(errors='replace')}"}
            if "content.xml" in names and b"<template" in zf.read("content.xml")[:2048]:
                return {"format": "udf", "confidence": "medium",
                        "basis": "ZIP + content.xml <template> 루트(튀르키예 UYAP UDF, 공식 명세 없음·공개 구현 기준)"}
            if "[Content_Types].xml" in names:
                if "word/document.xml" in names:
                    return {"format": "docx", "confidence": "high", "basis": "OOXML + word/document.xml"}
                if "xl/workbook.xml" in names:
                    return {"format": "xlsx", "confidence": "high", "basis": "OOXML + xl/workbook.xml"}
                if "ppt/presentation.xml" in names:
                    return {"format": "pptx", "confidence": "high", "basis": "OOXML + ppt/presentation.xml"}
            return {"format": "zip", "confidence": "medium", "basis": "ZIP(알려진 문서 구조 아님)"}
    except zipfile.BadZipFile:
        return {"format": "unknown", "confidence": "low", "basis": "ZIP 시그니처이나 손상됨"}


def _detect_text(data: bytes, filename: str) -> dict:
    head = data[:4096]
    try:
        text = head.decode("utf-8-sig")
    except UnicodeDecodeError:
        return {"format": "binary-unknown", "confidence": "low", "basis": "알 수 없는 이진 파일"}
    s = text.lstrip()
    if s.startswith(("{", "[")):
        try:
            json.loads(data.decode("utf-8-sig"))
            return {"format": "json", "confidence": "high", "basis": "JSON 파싱 성공"}
        except ValueError:
            pass
    if s.startswith("<?xml") or s.startswith("<"):
        return {"format": "xml", "confidence": "medium", "basis": "XML 선언/태그"}
    first = text.splitlines()[0] if text else ""
    if first.count(",") >= 1 or filename.lower().endswith(".csv"):
        return {"format": "csv", "confidence": "medium", "basis": "쉼표 구분 텍스트"}
    return {"format": "text", "confidence": "medium", "basis": "UTF-8 텍스트"}


def detect_format(data: bytes, filename: str = "") -> dict:
    """내용 기반 형식 판별. {'format','confidence','basis','supported'}"""
    if data[:8] == OLE_SIGNATURE:
        out = _detect_ole(data, filename)
    elif data[:2] == b"PK":
        out = _detect_zip(data)
    elif data[:5] == b"%PDF-":
        out = {"format": "pdf", "confidence": "high", "basis": "%PDF- 시그니처"}
    elif not data:
        out = {"format": "empty", "confidence": "high", "basis": "빈 파일"}
    else:
        out = _detect_text(data, filename)
    out["supported"] = SUPPORT.get(out["format"], [])
    return out


# ---------------------------------------------------------------------------
# 구형 글꼴 인코딩 흔적 탐지
# ---------------------------------------------------------------------------

def _scan_docx(data: bytes) -> Counter:
    """DOCX 본문·머리말·꼬리말에서 글꼴별 글자 수를 센다."""
    counts: Counter = Counter()
    with zipfile.ZipFile(io.BytesIO(data)) as zf:
        parts = [n for n in zf.namelist() if re.match(r"word/(document|header\d*|footer\d*|footnotes|endnotes)\.xml$", n)]
        default_font = ""
        if "word/styles.xml" in zf.namelist():
            st = etree.fromstring(zf.read("word/styles.xml"), _parser())
            rf = st.find(f"{W}docDefaults/{W}rPrDefault/{W}rPr/{W}rFonts")
            if rf is not None:
                default_font = rf.get(f"{W}ascii") or rf.get(f"{W}hAnsi") or ""
        for part in parts:
            root = etree.fromstring(zf.read(part), _parser())
            for r in root.iter(f"{W}r"):
                text = "".join(t.text or "" for t in r.iter(f"{W}t"))
                if not text.strip():
                    continue
                rf = r.find(f"{W}rPr/{W}rFonts")
                font = ""
                if rf is not None:
                    font = rf.get(f"{W}ascii") or rf.get(f"{W}hAnsi") or rf.get(f"{W}cs") or ""
                counts[font or default_font or "(기본 글꼴)"] += len(text)
    return counts


def _scan_hwpx(data: bytes) -> Counter:
    """HWPX에 등록된 글꼴 목록(글자 수는 세지 않고 등록 여부만 1로 기록)."""
    counts: Counter = Counter()
    with zipfile.ZipFile(io.BytesIO(data)) as zf:
        for n in zf.namelist():
            if n.lower().endswith("header.xml"):
                root = etree.fromstring(zf.read(n), _parser())
                for el in root.iter():
                    if isinstance(el.tag, str) and el.tag.endswith("}font") and el.get("face"):
                        counts[el.get("face")] = max(counts[el.get("face")], 1)
    return counts


def scan_legacy_fonts(data: bytes, filename: str = "") -> dict:
    """구형 글꼴 인코딩 흔적을 찾는다. 변환은 하지 않는다."""
    fmt = detect_format(data, filename)["format"]
    if fmt == "docx":
        counts, unit = _scan_docx(data), "글자 수"
    elif fmt == "hwpx":
        counts, unit = _scan_hwpx(data), "등록 여부"
    else:
        return {"format": fmt, "scanned": False, "reason": "DOCX·HWPX만 검사합니다", "legacy": [], "fonts": {}}
    legacy = []
    for font, n in counts.most_common():
        hit = match_legacy_font(font)
        if hit:
            legacy.append({**hit, "amount": n})
    total = sum(counts.values()) if fmt == "docx" else None
    legacy_total = sum(x["amount"] for x in legacy) if fmt == "docx" else None
    return {
        "format": fmt,
        "scanned": True,
        "unit": unit,
        "fonts": dict(counts.most_common()),
        "legacy": legacy,
        "legacy_ratio": round(legacy_total / total, 4) if total else None,
        "countries": sorted({x["country"] for x in legacy}),
    }
