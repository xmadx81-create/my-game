"""HWPX 패키지(ZIP) 입출력.

원칙
- 수정하지 않은 파트는 원본 바이트를 그대로 다시 기록한다(서식·이미지·로고 보존).
- mimetype 은 첫 번째 엔트리, 비압축(STORED)으로 기록한다(OCF 규칙).
- 업로드 파일 방어: 엔트리 수·압축해제 크기·압축률 제한(zip bomb), 경로 검사.
"""

from __future__ import annotations

import io
import zipfile
from dataclasses import dataclass, field

from lxml import etree

HWPX_MIMETYPE = b"application/hwp+zip"
OLE_SIGNATURE = b"\xd0\xcf\x11\xe0\xa1\xb1\x1a\xe1"

MAX_ENTRIES = 2000
MAX_TOTAL_UNCOMPRESSED = 300 * 1024 * 1024  # 300 MB
MAX_RATIO = 200  # 압축률 상한

NS = {
    "hp": "http://www.hancom.co.kr/hwpml/2011/paragraph",
    "hs": "http://www.hancom.co.kr/hwpml/2011/section",
    "hh": "http://www.hancom.co.kr/hwpml/2011/head",
    "hc": "http://www.hancom.co.kr/hwpml/2011/core",
    "opf": "http://www.idpf.org/2007/opf/",
}
HP = "{%s}" % NS["hp"]


class KFormError(Exception):
    """사용자에게 그대로 안내할 수 있는 오류."""

    def __init__(self, code: str, message: str, hint: str = ""):
        super().__init__(f"[{code}] {message}")
        self.code = code
        self.message = message
        self.hint = hint

    def to_dict(self) -> dict:
        return {"code": self.code, "message": self.message, "hint": self.hint}


def sniff_format(data: bytes) -> str:
    """'hwpx' | 'hwp' | 'unknown'"""
    if data[:8] == OLE_SIGNATURE:
        return "hwp"
    if data[:2] == b"PK":
        try:
            with zipfile.ZipFile(io.BytesIO(data)) as zf:
                if "mimetype" in zf.namelist() and zf.read("mimetype").strip() == HWPX_MIMETYPE:
                    return "hwpx"
        except zipfile.BadZipFile:
            return "unknown"
    return "unknown"


def _safe_parser() -> etree.XMLParser:
    # 외부 엔티티·네트워크 접근 차단(XXE 방지)
    return etree.XMLParser(resolve_entities=False, no_network=True, huge_tree=False, remove_blank_text=False)


@dataclass
class HwpxPackage:
    """원본 엔트리 순서·압축 방식을 기억하는 HWPX 컨테이너."""

    entries: list[zipfile.ZipInfo]
    raw: dict[str, bytes]
    _trees: dict[str, etree._ElementTree] = field(default_factory=dict)
    _dirty: set[str] = field(default_factory=set)

    # ---------- 읽기 ----------
    @classmethod
    def from_bytes(cls, data: bytes) -> "HwpxPackage":
        fmt = sniff_format(data)
        if fmt == "hwp":
            raise KFormError(
                "E_HWP_BINARY",
                "HWP(바이너리) 파일입니다. 먼저 HWPX로 변환해야 합니다.",
                "kform convert 명령 또는 /v1/convert API를 사용하세요.",
            )
        if fmt != "hwpx":
            raise KFormError("E_NOT_HWPX", "HWPX 문서가 아니거나 손상된 파일입니다.", "한글에서 'HWPX'로 다시 저장해 주세요.")
        zf = zipfile.ZipFile(io.BytesIO(data))
        infos = zf.infolist()
        if len(infos) > MAX_ENTRIES:
            raise KFormError("E_TOO_MANY_ENTRIES", "패키지 엔트리 수가 비정상적으로 많습니다.")
        total = 0
        for info in infos:
            name = info.filename
            if name.startswith("/") or ".." in name.split("/"):
                raise KFormError("E_BAD_PATH", f"비정상 경로가 포함되어 있습니다: {name}")
            total += info.file_size
            if info.compress_size and info.file_size / max(info.compress_size, 1) > MAX_RATIO:
                raise KFormError("E_ZIP_BOMB", "압축률이 비정상적인 엔트리가 있습니다(zip bomb 의심).")
        if total > MAX_TOTAL_UNCOMPRESSED:
            raise KFormError("E_TOO_LARGE", "압축 해제 크기가 허용 한도를 초과합니다.")
        raw = {i.filename: zf.read(i.filename) for i in infos}
        return cls(entries=infos, raw=raw)

    @classmethod
    def open(cls, path: str) -> "HwpxPackage":
        with open(path, "rb") as f:
            return cls.from_bytes(f.read())

    # ---------- 파트 ----------
    def section_parts(self) -> list[str]:
        names = [i.filename for i in self.entries if i.filename.startswith("Contents/section") and i.filename.endswith(".xml")]
        return sorted(names, key=lambda n: int("".join(ch for ch in n if ch.isdigit()) or 0))

    def binary_parts(self) -> list[str]:
        return [i.filename for i in self.entries if i.filename.startswith("BinData/")]

    def xml(self, name: str) -> etree._ElementTree:
        if name not in self._trees:
            self._trees[name] = etree.ElementTree(etree.fromstring(self.raw[name], _safe_parser()))
        return self._trees[name]

    def mark_dirty(self, name: str) -> None:
        self._dirty.add(name)

    @property
    def dirty_parts(self) -> set[str]:
        return set(self._dirty)

    # ---------- 쓰기 ----------
    def _serialize(self, name: str) -> bytes:
        tree = self._trees[name]
        body = etree.tostring(tree.getroot(), encoding="UTF-8", xml_declaration=False)
        return b'<?xml version="1.0" encoding="UTF-8" standalone="yes" ?>' + body

    def to_bytes(self) -> bytes:
        out = io.BytesIO()
        with zipfile.ZipFile(out, "w") as zf:
            ordered = sorted(self.entries, key=lambda i: 0 if i.filename == "mimetype" else 1)
            for info in ordered:
                name = info.filename
                data = self._serialize(name) if name in self._dirty else self.raw[name]
                zi = zipfile.ZipInfo(name, date_time=info.date_time)
                zi.compress_type = zipfile.ZIP_STORED if name == "mimetype" else info.compress_type
                zi.external_attr = info.external_attr
                zf.writestr(zi, data)
        return out.getvalue()

    def save(self, path: str) -> None:
        with open(path, "wb") as f:
            f.write(self.to_bytes())
