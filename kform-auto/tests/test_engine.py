"""엔진 회귀 테스트: python -m pytest -q"""

from __future__ import annotations

import io
import json
import zipfile
from pathlib import Path

import pytest

from kform.analyze import analyze, apply_mapping
from kform.batch import group_documents, make_filename, read_rows, run_batch
from kform.fields import format_phone, korean_amount, validate_bizno
from kform.fill import fill
from kform.package import HwpxPackage, KFormError, sniff_format
from kform.verify import verify

ROOT = Path(__file__).resolve().parents[1]
T = ROOT / "samples" / "templates"
D = ROOT / "samples" / "data"


def load(name):
    data = (T / f"{name}.hwpx").read_bytes()
    return data, analyze(HwpxPackage.from_bytes(data), data, name)


def text_of(data: bytes) -> str:
    from hwpx.tools.exporter import export_text

    return export_text(data)


QUOTE = {
    "견적번호": "Q-1", "견적일자": "2026-12-09", "상호": "가나상사", "담당자": "김가나", "연락처": "01011112222",
    "유효기간": "30일", "공급자.사업자등록번호": "1234500003", "공급자.상호": "K-Form", "공급자.대표자": "홍길동",
    "공급자.주소": "태안", "items": [{"품목": "A", "수량": 2, "단가": 1000}, {"품목": "B", "수량": 1, "단가": 500}],
}


# ---------- 값 형식 ----------

def test_korean_amount():
    assert korean_amount(3432000) == "일금 삼백사십삼만이천원정"
    assert korean_amount(100000000) == "일금 일억원정"
    # 금액 위변조 방지 관행상 "일십", "일백"처럼 1도 표기한다
    assert korean_amount(10010) == "일금 일만일십원정"


def test_bizno_and_phone():
    assert validate_bizno("123-45-00003")
    assert not validate_bizno("1234500004")
    assert format_phone("01012345678") == "010-1234-5678"
    assert format_phone("0212345678") == "02-1234-5678"


# ---------- 양식 인식 ----------

def test_analyze_quote_detects_groups_and_items():
    _, s = load("견적서")
    keys = {f["key"] for f in s["fields"]}
    assert {"상호", "공급자.상호", "공급자.사업자등록번호", "작성일자", "공급가액", "세액", "합계금액"} <= keys
    assert s["items"] and s["items"][0]["capacity"] == 3


def test_analyze_statement_two_groups():
    _, s = load("거래명세서")
    keys = {f["key"] for f in s["fields"]}
    assert {"공급자.상호", "공급받는자.상호", "공급자.사업자등록번호", "공급받는자.주소"} <= keys


def test_analyze_clickhere():
    _, s = load("공문_누름틀")
    assert {f["key"] for f in s["fields"]} == {"수신", "참조", "제목", "본문", "작성일자"}
    assert all(f["source"] == "clickhere" for f in s["fields"])


# ---------- 채움·계산 ----------

def test_fill_quote_and_totals():
    t, s = load("견적서")
    out, rep = fill(t, s, QUOTE)
    txt = text_of(out)
    assert "가나상사" in txt and "2,500" in txt and "250" in txt and "2,750" in txt
    assert "일금 이천칠백오십원정" in txt
    assert "{{" not in txt  # 값 없는 자리표시자는 지워짐
    assert "비고" in rep.missing
    v = verify(t, out, filled_values=[f["value"] for f in rep.filled])
    assert v["ok"] and v["preservation_rate"] == 100.0 and v["binary_preserved"]


def test_item_rows_expand():
    t, s = load("견적서")
    data = dict(QUOTE, items=[{"품목": f"P{i}", "수량": 1, "단가": 100} for i in range(10)])
    out, rep = fill(t, s, data)
    assert rep.rows_added == 7
    pkg = HwpxPackage.from_bytes(out)
    root = pkg.xml("Contents/section0.xml").getroot()
    tbl = root.findall(".//{http://www.hancom.co.kr/hwpml/2011/paragraph}tbl")[2]
    assert tbl.get("rowCnt") == str(7 + 7)
    assert "1,000" in text_of(out)  # 공급가액 10 x 100
    assert verify(t, out, rows_added=7)["ok"]


def test_amount_mismatch_rejected():
    t, s = load("견적서")
    bad = dict(QUOTE, items=[{"품목": "A", "수량": 2, "단가": 1000, "금액": 1999}])
    with pytest.raises(KFormError) as e:
        fill(t, s, bad)
    assert e.value.code == "E_AMOUNT_MISMATCH"
    bad2 = dict(QUOTE, 합계금액=9999)
    with pytest.raises(KFormError):
        fill(t, s, bad2)


def test_allow_mismatch_keeps_user_value():
    t, s = load("견적서")
    out, rep = fill(t, s, dict(QUOTE, 합계금액=9999), allow_mismatch=True)
    assert "9,999" in text_of(out) and rep.warnings


def test_untouched_parts_byte_identical():
    t, s = load("견적서")
    out, _ = fill(t, s, QUOTE)
    a, b = zipfile.ZipFile(io.BytesIO(t)), zipfile.ZipFile(io.BytesIO(out))
    assert b.namelist()[0] == "mimetype" and b.getinfo("mimetype").compress_type == zipfile.ZIP_STORED
    for n in a.namelist():
        if n != "Contents/section0.xml":
            assert a.read(n) == b.read(n), n


def test_clickhere_fill():
    t, s = load("공문_누름틀")
    out, rep = fill(t, s, {"수신": "충청남도지사", "제목": "실적 보고", "본문": "붙임 참조", "작성일자": "2026-12-09"})
    txt = text_of(out)
    assert "수신  충청남도지사" in txt and "2026년 12월 9일" in txt
    assert rep.missing == ["참조"]


def test_split_placeholder_across_runs():
    t, s = load("재직증명서")
    pkg = HwpxPackage.from_bytes(t)
    # {{성명}} 을 두 run 으로 쪼갠 문서를 만들어 처리 확인
    root = pkg.xml("Contents/section0.xml").getroot()
    HP = "{http://www.hancom.co.kr/hwpml/2011/paragraph}"
    for tt in root.iter(HP + "t"):
        if tt.text == "{{성명}}":
            run = tt.getparent()
            tt.text = "{{성"
            import copy

            r2 = copy.deepcopy(run)
            r2.find(HP + "t").text = "명}}"
            run.addnext(r2)
            break
    pkg.mark_dirty("Contents/section0.xml")
    t2 = pkg.to_bytes()
    out, _ = fill(t2, s, {"성명": "박지훈"})
    assert "박지훈" in text_of(out) and "{{" not in text_of(out)


def test_mapping_rename_and_add():
    t, s = load("견적서")
    s2 = apply_mapping(s, {"rename": {"상호": "수신.상호"}, "remove": ["유효기간"]})
    keys = {f["key"] for f in s2["fields"]}
    assert "수신.상호" in keys and "유효기간" not in keys


# ---------- 보안 ----------

def test_reject_non_hwpx_and_hwp():
    with pytest.raises(KFormError):
        HwpxPackage.from_bytes(b"not a zip")
    assert sniff_format(b"\xd0\xcf\x11\xe0\xa1\xb1\x1a\xe1" + b"0" * 100) == "hwp"


def test_xxe_blocked():
    t, _ = load("재직증명서")
    zin = zipfile.ZipFile(io.BytesIO(t))
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w") as z:
        for n in zin.namelist():
            data = zin.read(n)
            if n == "Contents/section0.xml":
                data = data.replace(b"?>", b'?><!DOCTYPE x [<!ENTITY e SYSTEM "file:///etc/passwd">]>', 1).replace("{{성명}}".encode(), b"&e;")
            z.writestr(n, data)
    pkg = HwpxPackage.from_bytes(buf.getvalue())
    txt = "".join(pkg.xml("Contents/section0.xml").getroot().itertext())
    assert "root:" not in txt


# ---------- 일괄 생성 ----------

def test_batch_csv_grouping():
    t, s = load("견적서")
    docs = group_documents(read_rows(str(D / "견적_데이터.csv")))
    assert len(docs) == 3 and len(docs[2]["items"]) == 4
    res = run_batch(t, s, docs, filename_pattern="{상호}_{견적일자}_견적서")
    assert res.ok_count == 3
    z = zipfile.ZipFile(io.BytesIO(res.zip_bytes))
    assert "마바유통_2026-12-10_견적서.hwpx" in z.namelist()
    log = json.loads(z.read("_생성이력.json"))
    assert all(x["verify_ok"] for x in log)


def test_batch_xlsx():
    t, s = load("거래명세서")
    docs = group_documents(read_rows(str(D / "거래명세_데이터.xlsx")))
    res = run_batch(t, s, docs)
    assert res.ok_count == 2
    assert next(x for x in res.log if x["index"] == 1)["rows_added"] == 1  # 품목 3개 > 빈 행 2개


def test_filename_sanitize():
    assert make_filename("{상호}_{x}", {"상호": "a:b"}, 1) == "a_b.hwpx"
    assert "/" not in make_filename("{상호}", {"상호": "../../etc"}, 1)
