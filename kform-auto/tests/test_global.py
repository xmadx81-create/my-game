"""Global Form Lock 공통 엔진: 형식 판별·구형 글꼴 탐지·국가별 표기 테스트."""

import io
import json
import zipfile
from pathlib import Path

import pytest
from openpyxl import Workbook

from kform.cli import main
from kform.detect import detect_format, match_legacy_font, scan_legacy_fonts
from kform.locales import (LocaleNotSupported, format_date, format_money, group_south_asian, to_wareki)

ROOT = Path(__file__).resolve().parents[1]
TEMPLATES = ROOT / "samples" / "templates"

W_NS = "http://schemas.openxmlformats.org/wordprocessingml/2006/main"


def make_docx(runs: list[tuple[str, str]], default_font: str = "Calibri") -> bytes:
    """(글꼴, 텍스트) 목록으로 최소 DOCX를 만든다(테스트용)."""
    body = "".join(
        f'<w:r><w:rPr><w:rFonts w:ascii="{f}" w:hAnsi="{f}"/></w:rPr><w:t xml:space="preserve">{t}</w:t></w:r>'
        if f else f'<w:r><w:t xml:space="preserve">{t}</w:t></w:r>'
        for f, t in runs
    )
    doc = f'<?xml version="1.0" encoding="UTF-8"?><w:document xmlns:w="{W_NS}"><w:body><w:p>{body}</w:p></w:body></w:document>'
    styles = (f'<?xml version="1.0" encoding="UTF-8"?><w:styles xmlns:w="{W_NS}"><w:docDefaults><w:rPrDefault><w:rPr>'
              f'<w:rFonts w:ascii="{default_font}" w:hAnsi="{default_font}"/></w:rPr></w:rPrDefault></w:docDefaults></w:styles>')
    ct = ('<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
          '<Default Extension="xml" ContentType="application/xml"/></Types>')
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w") as zf:
        zf.writestr("[Content_Types].xml", ct)
        zf.writestr("word/document.xml", doc)
        zf.writestr("word/styles.xml", styles)
    return buf.getvalue()


def make_xlsx() -> bytes:
    wb = Workbook()
    wb.active["A1"] = "상호"
    buf = io.BytesIO()
    wb.save(buf)
    return buf.getvalue()


# ---------------- 형식 판별 ----------------

def test_detect_hwpx_sample():
    data = (TEMPLATES / "견적서.hwpx").read_bytes()
    r = detect_format(data, "견적서.hwpx")
    assert r["format"] == "hwpx" and r["confidence"] == "high"
    assert "fill" in r["supported"]


def test_detect_ooxml_pdf_text():
    assert detect_format(make_docx([("Arial", "hello")]))["format"] == "docx"
    assert detect_format(make_xlsx())["format"] == "xlsx"
    assert detect_format(b"%PDF-1.7\n...")["format"] == "pdf"
    assert detect_format(json.dumps({"a": 1}).encode())["format"] == "json"
    assert detect_format("상호,금액\n가,1\n".encode())["format"] == "csv"
    assert detect_format(b"")["format"] == "empty"


def test_extension_is_not_trusted():
    # 확장자가 .hwpx여도 내용이 DOCX면 DOCX로 판별
    assert detect_format(make_docx([("Arial", "x")]), "속임수.hwpx")["format"] == "docx"


def test_detect_jtd_only_by_extension_with_low_confidence():
    fake_ole = b"\xd0\xcf\x11\xe0\xa1\xb1\x1a\xe1" + b"\x00" * 600
    r = detect_format(fake_ole, "見積書.jtd")
    assert r["format"] == "jtd" and r["confidence"] == "low"
    assert detect_format(fake_ole, "unknown.bin")["format"] == "ole-unknown"


# ---------------- 구형 글꼴 탐지 ----------------

def test_match_legacy_font_names():
    assert match_legacy_font("Preeti")["country"] == "NP"
    assert match_legacy_font("FM Abhaya")["country"] == "LK"
    assert match_legacy_font("Kruti Dev 010")["country"] == "IN"
    assert match_legacy_font("Zawgyi-One")["country"] == "MM"
    assert match_legacy_font("Arial") is None
    assert match_legacy_font("Noto Sans Devanagari") is None


def test_scan_docx_reports_ratio():
    docx = make_docx([("Preeti", "g]kfn"), ("Arial", "Nepal 2026"), ("", "abc")])
    r = scan_legacy_fonts(docx, "a.docx")
    assert r["scanned"] and r["countries"] == ["NP"]
    assert r["legacy"][0]["font"] == "Preeti" and r["legacy"][0]["amount"] == 5
    assert r["fonts"]["Calibri"] == 3  # 글꼴 지정 없는 런은 기본 글꼴로 집계
    assert r["legacy_ratio"] == round(5 / 18, 4)


def test_scan_hwpx_has_no_legacy_fonts():
    r = scan_legacy_fonts((TEMPLATES / "견적서.hwpx").read_bytes())
    assert r["scanned"] and r["legacy"] == [] and r["fonts"]


def test_scan_other_formats_is_skipped():
    r = scan_legacy_fonts(b"%PDF-1.4")
    assert r["scanned"] is False


def test_cli_detect(tmp_path, capsys):
    p = tmp_path / "np.docx"
    p.write_bytes(make_docx([("Preeti", "g]kfn")]))
    assert main(["detect", str(p), str(TEMPLATES / "견적서.hwpx")]) == 0
    out = json.loads(capsys.readouterr().out)
    assert out[0]["format"] == "docx" and out[0]["legacy_fonts"][0]["country"] == "NP"
    assert out[1]["format"] == "hwpx"


# ---------------- 국가별 표기 ----------------

@pytest.mark.parametrize("d, want", [
    ("2026-12-09", "令和8年12月9日"),
    ("2019-05-01", "令和1年5月1日"),
    ("2019-04-30", "平成31年4月30日"),
    ("1989-01-08", "平成1年1月8日"),
    ("1989-01-07", "昭和64年1月7日"),
    ("1926-12-25", "昭和1年12月25日"),
    ("1926-12-24", "大正15年12月24日"),
    ("1873-01-01", "明治6年1月1日"),
])
def test_wareki(d, want):
    assert format_date(d, "JP") == want


def test_wareki_gannen_and_limits():
    assert format_date("2019-05-01", "JP", gannen=True) == "令和元年5月1日"
    assert format_date("2019-05-02", "JP", style="seireki") == "2019年5月2日"
    assert to_wareki(__import__("datetime").date(2026, 1, 1)) == ("令和", 8)
    with pytest.raises(LocaleNotSupported):
        format_date("1872-12-31", "JP")


def test_kr_dates_and_money():
    assert format_date("2026-12-09", "KR") == "2026. 12. 9."
    assert format_date("20261209", "KR", style="kr") == "2026년 12월 9일"
    assert format_money(916300, "KR") == "916,300원"
    assert format_money("916,300", "KR", style="korean") == "일금 구십일만육천삼백원정"


@pytest.mark.parametrize("n, want", [
    (0, "0"), (999, "999"), (1000, "1,000"), (100000, "1,00,000"),
    (12345678, "1,23,45,678"), (1000000000, "1,00,00,00,000"), (-150000, "-1,50,000"),
])
def test_south_asian_grouping(n, want):
    assert group_south_asian(n) == want


def test_np_lk_jp_money():
    assert format_money(12345678, "NP") == "रु. १,२३,४५,६७८"
    assert format_money(12345678, "NP", style="latin") == "Rs. 1,23,45,678"
    assert format_money(916300, "LK") == "Rs. 916,300.00"
    assert format_money(916300, "JP") == "916,300円"
    assert format_money(916300, "JP", style="symbol") == "¥916,300"


def test_unsupported_is_explicit():
    with pytest.raises(LocaleNotSupported):
        format_date("2026-12-09", "NP")  # 비크람 삼바트 미지원
    assert format_date("2026-12-09", "NP", style="ad") == "२०२६-१२-०९"
    with pytest.raises(LocaleNotSupported):
        format_money(1, "XX")
    with pytest.raises(ValueError):
        format_money("abc", "KR")
