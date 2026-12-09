"""자체 제작 샘플 양식(HWPX) 생성 스크립트.

- 모두 K-Form Auto 자체 제작 양식이다(공식 서식 아님, 출처: 자체 제작, 상업 이용 가능).
- 실제 고객 양식(한글에서 작성된 HWPX)으로 반드시 추가 검증해야 한다.

실행: python samples/make_samples.py  → samples/templates/*.hwpx
"""

from __future__ import annotations

import struct
import zlib
from pathlib import Path

from hwpx import HwpxDocument

OUT = Path(__file__).parent / "templates"


def tiny_logo_png(w: int = 64, h: int = 24) -> bytes:
    """PIL 없이 만든 단색 로고 PNG(이미지 보존 검증용)."""
    def chunk(t, d):
        return struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t + d) & 0xFFFFFFFF)
    raw = b"".join(b"\x00" + bytes((20, 60, 140)) * w for _ in range(h))
    return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 2, 0, 0, 0)) + chunk(b"IDAT", zlib.compress(raw)) + chunk(b"IEND", b"")


def table(doc, rows):
    """rows: 2차원 리스트. 값이 None 이면 병합으로 덮이는 칸."""
    t = doc.add_table(len(rows), max(len(r) for r in rows))
    for r, row in enumerate(rows):
        for c, v in enumerate(row):
            if v:
                t.cell(r, c).text = v
    return t


def quote():
    d = HwpxDocument.new()
    d.add_picture(tiny_logo_png(), "png", width_mm=24, height_mm=9)
    d.add_paragraph("견 적 서")
    table(d, [
        ["견적번호", "", "견적일자", ""],
        ["상호", "", "유효기간", ""],
        ["담당자", "", "연락처", ""],
    ])
    d.add_paragraph("")
    t = table(d, [
        ["공급자", "사업자등록번호", "", "", ""],
        ["", "상호", "", "대표자", ""],
        ["", "주소", "", "", ""],
    ])
    t.merge_cells(0, 0, 2, 0)
    t.merge_cells(0, 2, 0, 4)
    t.merge_cells(2, 2, 2, 4)
    d.add_paragraph("아래와 같이 견적합니다. 합계금액: {{합계금액_한글}} (₩{{합계금액}})")
    t = table(d, [
        ["번호", "품목", "규격", "수량", "단가", "금액"],
        ["", "", "", "", "", ""],
        ["", "", "", "", "", ""],
        ["", "", "", "", "", ""],
        ["합계", "", "", "", "", ""],
        ["부가세", "", "", "", "", ""],
        ["총합계", "", "", "", "", ""],
    ])
    for r in (4, 5, 6):
        t.merge_cells(r, 0, r, 4)
    d.add_paragraph("비고: {{비고}}")
    d.add_paragraph("※ 본 견적서는 K-Form Auto 자체 제작 샘플 양식입니다.")
    return d


def statement():
    d = HwpxDocument.new()
    d.add_paragraph("거 래 명 세 서")
    t = table(d, [
        ["공급자", "등록번호", "", "공급받는자", "등록번호", ""],
        ["", "상호", "", "", "상호", ""],
        ["", "대표자", "", "", "대표자", ""],
        ["", "주소", "", "", "주소", ""],
    ])
    t.merge_cells(0, 0, 3, 0)
    t.merge_cells(0, 3, 3, 3)
    table(d, [["작성일자", "", "담당자", ""]])
    d.add_paragraph("")
    table(d, [
        ["품목", "규격", "수량", "단가", "공급가액", "세액"],
        ["", "", "", "", "", ""],
        ["", "", "", "", "", ""],
        ["합계", "", "", "", "", ""],
    ])
    d.add_paragraph("※ K-Form Auto 자체 제작 샘플 양식")
    return d


def employment():
    d = HwpxDocument.new()
    d.add_paragraph("재 직 증 명 서")
    table(d, [
        ["성명", "{{성명}}", "생년월일", "{{생년월일}}"],
        ["소속", "{{소속}}", "직위", "{{직위}}"],
        ["재직기간", "{{입사일}} ~ 현재", "용도", "{{용도}}"],
    ])
    d.add_paragraph("위 사람은 {{입사일}}부터 현재까지 당사에 재직하고 있음을 증명합니다.")
    d.add_paragraph("{{작성일자}}")
    d.add_paragraph("{{상호}}  대표이사  {{대표자}}  (인)")
    return d


def official_letter():
    d = HwpxDocument.new()
    d.add_paragraph("○○협회")
    for name in ("수신", "참조", "제목"):
        p = d.add_paragraph(f"{name}  ")
        d.fields.add(name, paragraph=p)
    d.add_paragraph("1. 귀 기관의 무궁한 발전을 기원합니다.")
    p = d.add_paragraph("2. 관련 내용: ")
    d.fields.add("본문", paragraph=p)
    d.add_paragraph("붙임  1. 관련 자료 1부.  끝.")
    p = d.add_paragraph("시행일자 ")
    d.fields.add("작성일자", paragraph=p)
    return d


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for name, fn in (("견적서", quote), ("거래명세서", statement), ("재직증명서", employment), ("공문_누름틀", official_letter)):
        path = OUT / f"{name}.hwpx"
        fn().save(str(path))
        print("생성:", path)


if __name__ == "__main__":
    main()
