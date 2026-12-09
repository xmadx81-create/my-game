"""튀르키예 UYAP UDF 채움·보존 검수 테스트(합성 샘플 기반).

※ 샘플은 공개 구현 3종이 공통으로 쓰는 구조로 직접 만든 것이다. 실제 UYAP 편집기 파일이 아니다.
"""

import io
import zipfile

import pytest
from lxml import etree

from kform.detect import detect_format
from kform.package import KFormError
from kform.udf import UdfDocument, fill_udf, is_udf, verify_udf


def make_udf(text: str, paragraphs: list[list[tuple[int, int, dict]]], *, extra: dict | None = None,
             table_runs: list[tuple[int, int]] | None = None) -> bytes:
    """paragraphs: [[(startOffset, length, 속성), ...], ...]"""
    root = etree.Element("template", format_id="1.8", isTemplate="false")
    c = etree.SubElement(root, "content")
    c.text = etree.CDATA(text)
    props = etree.SubElement(root, "properties")
    etree.SubElement(props, "pageFormat", mediaSizeName="1", leftMargin="70.87", rightMargin="70.87",
                     topMargin="56.69", bottomMargin="56.69", paperOrientation="1")
    els = etree.SubElement(root, "elements", resolver="hvl-default")
    for runs in paragraphs:
        p = etree.SubElement(els, "paragraph", Alignment="0", LeftIndent="0.0")
        for s, n, attrs in runs:
            etree.SubElement(p, "content", startOffset=str(s), length=str(n), **attrs)
    if table_runs:
        t = etree.SubElement(els, "table", tableName="Sabit", columnCount="2", columnSpans="200,200", border="borderCell")
        row = etree.SubElement(t, "row", rowName="row1", rowType="dataRow")
        for s, n in table_runs:
            cell = etree.SubElement(row, "cell")
            p = etree.SubElement(cell, "paragraph", Alignment="0")
            etree.SubElement(p, "content", startOffset=str(s), length=str(n), family="Times New Roman", size="12")
    styles = etree.SubElement(root, "styles")
    etree.SubElement(styles, "style", name="default", family="Times New Roman", size="12")
    xml = etree.tostring(root, xml_declaration=True, encoding="UTF-8")
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as zf:
        zf.writestr("content.xml", xml)
        for k, v in (extra or {}).items():
            zf.writestr(k, v)
    return buf.getvalue()


def runs_for(text: str, pieces: list[str], attrs_list: list[dict]) -> list[tuple[int, int, dict]]:
    out, pos = [], 0
    for piece, attrs in zip(pieces, attrs_list):
        i = text.index(piece, pos)
        out.append((i, len(piece), attrs))
        pos = i + len(piece)
    return out


# 청원서 샘플: 제목(굵게) / 본문(자리표시 포함, 서식 3조각) / 표(채무자·금액)
L1 = "İSTANBUL 5. İCRA DAİRESİ'NE\n"
L2 = "Dosya No: {{dosya_no}}\n"
L3 = "Borçlu {{borclu}} hakkında maaş haczi talep ederim.\n"
CELL1, CELL2 = "{{borclu}}", "{{tutar}} TL"
TEXT = L1 + L2 + L3 + CELL1 + CELL2
BOLD = {"family": "Times New Roman", "size": "12", "bold": "true"}
NORM = {"family": "Times New Roman", "size": "12"}


def sample() -> bytes:
    p1 = [(0, len(L1), BOLD)]
    p2 = runs_for(TEXT, ["Dosya No: ", "{{dosya_no}}", "\n"], [NORM, BOLD, NORM])
    p3 = runs_for(TEXT, [L3], [NORM])
    c1 = TEXT.index(CELL1, len(L1 + L2 + L3))
    return make_udf(TEXT, [p1, p2, p3], table_runs=[(c1, len(CELL1)), (c1 + len(CELL1), len(CELL2))],
                    extra={"sign.sgn": b"\x00\x01imza-yer-tutucu"})


VALUES = {"dosya_no": "2026/12345", "borclu": "Örnek Ticaret A.Ş.", "tutar": "125.400,00"}


def leaf_texts(data: bytes) -> list[str]:
    d = UdfDocument.from_bytes(data)
    return [d.text[int(e.get("startOffset")):int(e.get("startOffset")) + int(e.get("length"))] for e in d.ranged_elements()]


def test_detect_and_read():
    data = sample()
    assert is_udf(data)
    assert detect_format(data, "dilekce.udf")["format"] == "udf"
    d = UdfDocument.from_bytes(data)
    assert d.placeholders() == ["dosya_no", "borclu", "tutar"]
    assert leaf_texts(data)[2] == "{{dosya_no}}"


def test_fill_recomputes_offsets_and_preserves_everything_else():
    data = sample()
    out, rep = fill_udf(data, VALUES)
    assert rep.replacements == 4 and not rep.missing
    texts = leaf_texts(out)
    assert texts[0] == L1
    assert texts[1] == "Dosya No: " and texts[2] == "2026/12345" and texts[3] == "\n"
    assert texts[4] == "Borçlu Örnek Ticaret A.Ş. hakkında maaş haczi talep ederim.\n"
    assert texts[5] == "Örnek Ticaret A.Ş." and texts[6] == "125.400,00 TL"
    v = verify_udf(data, out, VALUES)
    assert v["ok"], v["issues"]
    # 서명 자리 등 다른 파트는 바이트 동일
    with zipfile.ZipFile(io.BytesIO(out)) as zf:
        assert zf.read("sign.sgn") == b"\x00\x01imza-yer-tutucu"


def test_values_with_turkish_and_multibyte_characters():
    vals = {"dosya_no": "ĞÜŞİÖÇ ğüşıöç", "borclu": "😀 emoji 법인", "tutar": ""}
    out, _ = fill_udf(sample(), vals)
    assert verify_udf(sample(), out, vals)["ok"]
    assert leaf_texts(out)[2] == "ĞÜŞİÖÇ ğüşıöç"
    assert leaf_texts(out)[6] == " TL"


def test_missing_values_are_reported_and_strict_fails():
    out, rep = fill_udf(sample(), {"dosya_no": "1"})
    assert rep.missing == ["borclu", "tutar"]
    assert "{{borclu}}" in UdfDocument.from_bytes(out).text
    with pytest.raises(KFormError):
        fill_udf(sample(), {"dosya_no": "1"}, strict=True)


def test_verify_detects_tampering():
    data = sample()
    out, _ = fill_udf(data, VALUES)
    d = UdfDocument.from_bytes(out)
    # 자리표시 밖 글자를 몰래 바꾸면 검출
    d.content_el.text = etree.CDATA(d.text.replace("maaş haczi", "araç haczi"))
    v = verify_udf(data, d.to_bytes(), VALUES)
    assert not v["ok"]
    # 서식(굵게)을 바꾸면 검출
    d2 = UdfDocument.from_bytes(out)
    d2.ranged_elements()[0].set("bold", "false")
    assert not verify_udf(data, d2.to_bytes(), VALUES)["ok"]


def test_placeholder_split_across_runs_is_rejected():
    text = "Ad: {{borclu}}\n"
    i = text.index("{{")
    runs = [(0, i + 3, NORM), (i + 3, len(text) - i - 3, BOLD)]  # 자리표시 중간에서 서식이 나뉨
    with pytest.raises(KFormError) as e:
        fill_udf(make_udf(text, [runs]), {"borclu": "X"})
    assert e.value.code == "SPLIT_PLACEHOLDER"


def test_not_udf():
    with pytest.raises(KFormError):
        UdfDocument.from_bytes(b"%PDF-1.4")


def test_batch_and_cli(tmp_path, capsys):
    import csv
    import json

    from kform.cli import main
    from kform.udf import batch_udf

    rows = [{"dosya_no": f"2026/{n}", "borclu": f"Borçlu {n}", "tutar": f"{n},00"} for n in (101, 102, 103)]
    rows.append({"dosya_no": "2026/104"})  # 값 누락 → 실패로 기록, ZIP에는 넣지 않음
    zbytes, log = batch_udf(sample(), rows, filename_pattern="{dosya_no}_haciz")
    assert [x["status"] for x in log] == ["ok", "ok", "ok", "error"]
    with zipfile.ZipFile(io.BytesIO(zbytes)) as zf:
        names = zf.namelist()
        assert names[0] == "2026_101_haciz.udf" and len(names) == 3
        assert verify_udf(sample(), zf.read(names[1]), rows[1])["ok"]

    t = tmp_path / "sablon.udf"
    t.write_bytes(sample())
    data = tmp_path / "veri.csv"
    with open(data, "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=["dosya_no", "borclu", "tutar"])
        w.writeheader()
        w.writerows(rows[:3])
    out = tmp_path / "out.zip"
    assert main(["udf", str(t), str(data), "-p", "{dosya_no}", "-o", str(out)]) == 0
    assert "생성 3/3건" in capsys.readouterr().out
    assert main(["detect", str(t)]) == 0
    assert json.loads(capsys.readouterr().out)[0]["format"] == "udf"
