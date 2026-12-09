"""K-서식 머지 엔진 (PoC) — 엑셀·CSV 명단으로 한글(HWPX) 서식 문서를 대량 생성하고 검수한다.

원칙
  * 한글 프로그램·윈도우 불필요. 생성형 AI 미사용 (결정론 처리).
  * 원본 양식 파일은 수정하지 않는다. 결과는 out_dir에만 쓴다.
  * 자리표시 {{필드}} 를 본문·표 칸·머리말·꼬리말·글상자에서 바꾼다 (서식이 다른 런으로 쪼개져 있어도 처리).
  * 바꾸는 것은 글자뿐. 검수 단계에서 서식 정의(header.xml)와 문서 구조(문단·표·칸·컨트롤 수)가
    양식과 같음을 별도 파서로 다시 확인한다.

인터페이스: stdin JSON → stdout JSON (실패 시 {"ok": false, "code", "message"})
  {"op": "inspect", "template": "a.hwpx|a.hwp"}
  {"op": "merge", "template": "...", "data": "members.csv|.xlsx|.json" 또는 "rows": [{...}],
   "out_dir": "...", "filename": "{{이름}}_수료증", "mode": "files|combined|both",
   "missing": "error|blank", "formats": {"금액": "comma"}, "max_rows": 1000}

의존성: python-hwpx (Apache-2.0, lxml 포함), openpyxl(엑셀 입력 시)
"""
from __future__ import annotations

import copy
import csv
import hashlib
import io
import json
import os
import re
import sys
import time
import zipfile
from collections import Counter
from pathlib import Path

PLACEHOLDER = re.compile(r"\{\{\s*([^{}\s][^{}]*?)\s*\}\}")
MAX_ROWS = int(os.environ.get("KFORM_MAX_ROWS", 1000))
MAX_TEMPLATE_BYTES = 20 * 1024 * 1024
HP = "http://www.hancom.co.kr/hwpml/2011/paragraph"
STRUCT_TAGS = ("p", "tbl", "tc", "tr", "pic", "ctrl", "secPr", "header", "footer", "rect", "container")
RRN = re.compile(r"\b\d{6}-?[1-4]\d{6}\b")


class KFormError(Exception):
    def __init__(self, code, message, detail=None):
        super().__init__(message)
        self.code, self.message, self.detail = code, message, detail


# ───────────────────────── 입력 ─────────────────────────

def _hwpx():
    try:
        from hwpx import HwpxDocument  # noqa: WPS433
    except ImportError as e:  # pragma: no cover
        raise KFormError("ENGINE_MISSING", "python-hwpx not installed") from e
    return HwpxDocument


def load_template_bytes(path):
    p = Path(path)
    if not p.is_file():
        raise KFormError("TEMPLATE_NOT_FOUND", f"template not found: {p.name}")
    raw = p.read_bytes()
    if len(raw) > MAX_TEMPLATE_BYTES:
        raise KFormError("TEMPLATE_TOO_LARGE", "template over 20MB")
    if raw[:4] == b"PK\x03\x04":
        fmt = "hwpx"
    elif raw[:8] == b"\xd0\xcf\x11\xe0\xa1\xb1\x1a\xe1":
        fmt = "hwp"
    else:
        raise KFormError("TEMPLATE_FORMAT", "template must be .hwpx or .hwp (HWP 5.0)")
    if fmt == "hwp":
        # 구형 HWP는 HWPX로 바꿔 한 번만 작업 기준으로 삼는다 (원본 파일은 그대로)
        doc = _hwpx().open(raw)
        raw = doc.to_bytes()
    return raw, fmt


def _cell(v):
    if v is None:
        return ""
    if isinstance(v, float) and v.is_integer():
        return str(int(v))
    if hasattr(v, "strftime"):
        return v.strftime("%Y-%m-%d")
    return str(v).strip()


def load_rows(data=None, rows=None):
    if rows is not None:
        if not isinstance(rows, list) or not all(isinstance(r, dict) for r in rows):
            raise KFormError("DATA_INVALID", "rows must be a list of objects")
        return [{str(k).strip(): _cell(v) for k, v in r.items()} for r in rows], "rows"
    if not data:
        raise KFormError("DATA_MISSING", "data file or rows required")
    p = Path(data)
    if not p.is_file():
        raise KFormError("DATA_NOT_FOUND", f"data not found: {p.name}")
    ext = p.suffix.lower()
    if ext == ".json":
        return load_rows(rows=json.loads(p.read_text(encoding="utf-8")))[0], "json"
    if ext in (".xlsx", ".xlsm"):
        try:
            from openpyxl import load_workbook
        except ImportError as e:
            raise KFormError("XLSX_UNSUPPORTED", "openpyxl not installed") from e
        ws = load_workbook(p, read_only=True, data_only=True).worksheets[0]
        it = ws.iter_rows(values_only=True)
        head = [_cell(h) for h in next(it, [])]
        out = []
        for r in it:
            if r is None or all(v in (None, "") for v in r):
                continue
            out.append({h: _cell(v) for h, v in zip(head, r) if h})
        return out, "xlsx"
    if ext in (".csv", ".txt", ".tsv"):
        raw = p.read_bytes()
        for enc in ("utf-8-sig", "cp949"):
            try:
                text = raw.decode(enc)
                break
            except UnicodeDecodeError:
                continue
        else:
            raise KFormError("DATA_ENCODING", "CSV must be UTF-8 or CP949")
        dialect = csv.excel_tab if ext == ".tsv" or ("\t" in text.splitlines()[0] and "," not in text.splitlines()[0]) else csv.excel
        rd = csv.DictReader(io.StringIO(text), dialect=dialect)
        out = [{(k or "").strip(): _cell(v) for k, v in r.items() if k} for r in rd]
        return [r for r in out if any(r.values())], f"csv:{enc}"
    raise KFormError("DATA_FORMAT", "data must be .csv, .xlsx or .json")


# ───────────────────────── 분석 ─────────────────────────

def _xml_parts(raw):
    z = zipfile.ZipFile(io.BytesIO(raw))
    return z, [n for n in z.namelist() if n.startswith("Contents/") and n.endswith(".xml")]


def _texts(raw):
    """lxml로 직접 읽은 글자 (python-hwpx와 독립된 검수 경로). 문단 단위로 런을 이어 붙인다."""
    from lxml import etree
    z, parts = _xml_parts(raw)
    out = []
    for n in parts:
        if n.endswith("header.xml"):
            continue
        root = etree.fromstring(z.read(n))
        # 글자는 가장 가까운 문단에만 붙인다 (표 칸·머리말 문단은 바깥 문단 안에 중첩되어 있음)
        groups = {}
        for t in root.iter(f"{{{HP}}}t"):
            p = next(t.iterancestors(f"{{{HP}}}p"), None)
            groups.setdefault(p, []).append(t.xpath("string()"))
        out.extend(s for s in ("".join(v) for v in groups.values()) if s)
    return out


def placeholders_in(raw):
    c = Counter()
    for s in _texts(raw):
        for m in PLACEHOLDER.finditer(s):
            c[m.group(1)] += 1
    return c


def structure(raw):
    from lxml import etree
    z, parts = _xml_parts(raw)
    c = Counter()
    for n in parts:
        if n.endswith("header.xml"):
            continue
        for el in etree.fromstring(z.read(n)).iter():
            if not isinstance(el.tag, str):
                continue
            local = el.tag.rsplit("}", 1)[-1]
            if local in STRUCT_TAGS:
                c[local] += 1
    head = z.read("Contents/header.xml") if "Contents/header.xml" in z.namelist() else b""
    return c, hashlib.sha256(head).hexdigest()


def op_inspect(req):
    raw, fmt = load_template_bytes(req["template"])
    ph = placeholders_in(raw)
    st, head = structure(raw)
    return {
        "source_format": fmt,
        "converted_to_hwpx": fmt == "hwp",
        "placeholders": [{"name": k, "count": v} for k, v in sorted(ph.items())],
        "structure": dict(st),
        "header_sha256": head,
    }


# ───────────────────────── 생성 ─────────────────────────

def fmt_value(v, rule):
    if not rule or v == "":
        return v
    if rule == "comma":
        try:
            n = float(v.replace(",", ""))
            return f"{int(n):,}" if n.is_integer() else f"{n:,.2f}"
        except ValueError:
            return v
    if rule == "date-ko":
        m = re.match(r"(\d{4})-(\d{1,2})-(\d{1,2})", v)
        return f"{m.group(1)}년 {int(m.group(2))}월 {int(m.group(3))}일" if m else v
    return v


def safe_name(s):
    s = re.sub(r'[\\/:*?"<>|\x00-\x1f]', "_", s).strip(" .")
    return s[:80] or "doc"


def _rezip(raw, replaced):
    """패키지를 같은 순서·압축 방식으로 다시 묶는다 (mimetype은 첫 항목·무압축 유지)."""
    src = zipfile.ZipFile(io.BytesIO(raw))
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w") as dst:
        for info in src.infolist():
            data = replaced.get(info.filename, src.read(info.filename))
            zi = zipfile.ZipInfo(info.filename, date_time=info.date_time)
            zi.compress_type = info.compress_type
            zi.external_attr = info.external_attr
            dst.writestr(zi, data)
    return buf.getvalue()


def normalize_placeholders(raw):
    """서식이 다른 런으로 쪼개진 {{필드}} 를 필드 이름 첫 글자가 있는 런 하나로 모은다.
    → 값 전체가 그 런의 서식(예: 이름만 굵게)을 따른다. 문단 글자 수·순서는 그대로라 줄 배치 정보도 유효하다.
    탭·줄바꿈 같은 컨트롤이 든 글자 토막은 경계로 보고 건드리지 않는다."""
    from lxml import etree
    z, parts = _xml_parts(raw)
    changed, moved = {}, 0
    for n in parts:
        if n.endswith("header.xml"):
            continue
        xml = z.read(n)
        if b"{{" not in xml:
            continue
        root = etree.fromstring(xml)
        dirty = False
        for p in root.iter(f"{{{HP}}}p"):
            seqs, cur = [], []
            for run in p.findall(f"{{{HP}}}run"):
                for t in run.findall(f"{{{HP}}}t"):
                    if len(t):
                        if cur:
                            seqs.append(cur)
                        cur = []
                    else:
                        cur.append(t)
            if cur:
                seqs.append(cur)
            for ts in seqs:
                if len(ts) < 2:
                    continue
                texts = [list(t.text or "") for t in ts]
                owner = [(ti, li) for ti, tx in enumerate(texts) for li in range(len(tx))]
                joined = "".join("".join(tx) for tx in texts)
                ms = [m for m in PLACEHOLDER.finditer(joined) if owner[m.start()][0] != owner[m.end() - 1][0]]
                for m in reversed(ms):
                    a, b = m.span()
                    target = owner[m.start(1)][0]
                    first = next(li for ti, li in owner[a:b] if ti == target)
                    for ti, li in owner[a:b]:
                        texts[ti][li] = None
                    texts[target][first] = m.group(0)
                    moved += 1
                if ms:
                    for t, tx in zip(ts, texts):
                        t.text = "".join(c for c in tx if c is not None)
                    dirty = True
        if dirty:
            changed[n] = etree.tostring(root, xml_declaration=True, encoding="UTF-8", standalone=True)
    return (_rezip(raw, changed) if changed else raw), moved


def fill(template_raw, values):
    doc = _hwpx().open(template_raw)
    counts = {}
    for key, val in values.items():
        pat = re.compile(r"\{\{\s*" + re.escape(key) + r"\s*\}\}")
        counts[key] = doc.text.replace(pat, val.replace("\\", "\\\\"), everywhere=True)
    return doc, counts


def verify(template_raw, out_raw, values, expected_ph):
    """생성 결과 독립 검수: 패키지 규칙, 남은 자리표시, 값 반영, 구조·서식 정의 불변."""
    issues = []
    z = zipfile.ZipFile(io.BytesIO(out_raw))
    first = z.infolist()[0]
    if first.filename != "mimetype" or first.compress_type != zipfile.ZIP_STORED or z.read("mimetype") != b"application/hwp+zip":
        issues.append("package: mimetype must be the first stored entry")
    bad = z.testzip()
    if bad:
        issues.append(f"package: corrupt entry {bad}")
    texts = _texts(out_raw)
    left = sorted({m.group(1) for s in texts for m in PLACEHOLDER.finditer(s)})
    if left:
        issues.append(f"placeholders left: {', '.join(left)}")
    joined = "\n".join(texts)
    missing_vals = [k for k in expected_ph if values.get(k) and values[k] not in joined]
    if missing_vals:
        issues.append(f"values not found in output: {', '.join(missing_vals)}")
    s0, h0 = structure(template_raw)
    s1, h1 = structure(out_raw)
    struct_same = s0 == s1
    if not struct_same:
        diff = {k: [s0.get(k, 0), s1.get(k, 0)] for k in set(s0) | set(s1) if s0.get(k, 0) != s1.get(k, 0)}
        issues.append(f"structure changed: {diff}")
    return {
        "passed": not issues,
        "issues": issues,
        "placeholders_left": len(left),
        "structure_unchanged": struct_same,
        "styles_unchanged": h0 == h1,
    }


def combine(docs_raw):
    """행별 결과를 한 파일로 합친다: 첫 문서의 구역에 나머지 문서 본문을 쪽 나눔으로 이어 붙임.
    머리말·꼬리말·구역 설정 컨트롤은 첫 문서 것만 남긴다 (구역 전체에 적용)."""
    from lxml import etree
    HwpxDocument = _hwpx()
    base = HwpxDocument.open(docs_raw[0])
    sec = base.sections[0].element
    for raw in docs_raw[1:]:
        z = zipfile.ZipFile(io.BytesIO(raw))
        root = etree.fromstring(z.read("Contents/section0.xml"))
        paras = [p for p in root if isinstance(p.tag, str) and p.tag == f"{{{HP}}}p"]
        for i, p in enumerate(paras):
            p = copy.deepcopy(p)
            for run in p.findall(f"{{{HP}}}run"):
                for ctl in list(run):
                    local = ctl.tag.rsplit("}", 1)[-1] if isinstance(ctl.tag, str) else ""
                    if local == "secPr" or (local == "ctrl" and any(
                            c.tag.rsplit("}", 1)[-1] in ("colPr", "header", "footer") for c in ctl if isinstance(c.tag, str))):
                        run.remove(ctl)
            for ls in p.findall(f"{{{HP}}}linesegarray"):
                p.remove(ls)
            if i == 0:
                p.set("pageBreak", "1")
            sec.append(p)
    base.sections[0].mark_dirty() if hasattr(base.sections[0], "mark_dirty") else None
    return base.to_bytes()


def craw_page_breaks(raw):
    from lxml import etree
    z = zipfile.ZipFile(io.BytesIO(raw))
    root = etree.fromstring(z.read("Contents/section0.xml"))
    return sum(1 for p in root if isinstance(p.tag, str) and p.get("pageBreak") == "1")


def op_merge(req):
    t0 = time.time()
    template_raw, fmt = load_template_bytes(req["template"])
    template_raw, split_fixed = normalize_placeholders(template_raw)
    rows, source = load_rows(req.get("data"), req.get("rows"))
    max_rows = min(int(req.get("max_rows", MAX_ROWS)), MAX_ROWS)
    if not rows:
        raise KFormError("DATA_EMPTY", "no data rows")
    if len(rows) > max_rows:
        raise KFormError("TOO_MANY_ROWS", f"{len(rows)} rows > limit {max_rows}")
    ph = placeholders_in(template_raw)
    if not ph:
        raise KFormError("NO_PLACEHOLDERS", "template has no {{field}} placeholders")
    columns = list(rows[0].keys())
    missing_cols = [k for k in ph if k not in columns]
    missing_policy = req.get("missing", "error")
    if missing_cols and missing_policy == "error":
        raise KFormError("MISSING_COLUMNS", f"columns not in data: {', '.join(missing_cols)}",
                         {"missing": missing_cols, "columns": columns})
    formats = req.get("formats") or {}
    mode = req.get("mode", "files")
    pattern = req.get("filename") or "{{" + next(iter(ph)) + "}}"
    out_dir = Path(req["out_dir"])
    out_dir.mkdir(parents=True, exist_ok=True)

    data_warnings = []
    pii_cols = sorted({k for r in rows for k, v in r.items() if RRN.search(v or "")})
    if pii_cols:
        data_warnings.append(f"resident registration numbers detected in: {', '.join(pii_cols)}")
    files, raws, results, used = [], [], [], Counter()
    for i, r in enumerate(rows, start=1):
        values = {k: fmt_value(r.get(k, ""), formats.get(k)) for k in ph}
        empty = [k for k, v in values.items() if v == ""]
        if empty:
            data_warnings.append(f"row {i}: empty {', '.join(empty)}")
        doc, counts = fill(template_raw, values)
        raw = doc.to_bytes()
        v = verify(template_raw, raw, values, [k for k in ph if values[k]])
        name = safe_name(PLACEHOLDER.sub(lambda m: values.get(m.group(1), r.get(m.group(1), "")), pattern))
        used[name] += 1
        if used[name] > 1:
            name = f"{name}_{used[name]}"
        if mode in ("files", "both"):
            f = out_dir / f"{name}.hwpx"
            f.write_bytes(raw)
            files.append({"row": i, "file": f.name, "bytes": len(raw), "sha256": hashlib.sha256(raw).hexdigest()})
        raws.append(raw)
        results.append({"row": i, "name": name, "replaced": counts, **v})
    combined = None
    if mode in ("combined", "both"):
        craw = combine(raws)
        cpath = out_dir / (safe_name(req.get("combined_name", "merged")) + ".hwpx")
        cpath.write_bytes(craw)
        ctexts = "\n".join(_texts(craw))
        cleft = len(PLACEHOLDER.findall(ctexts))
        st, _ = structure(craw)
        combined = {"file": cpath.name, "bytes": len(craw), "sha256": hashlib.sha256(craw).hexdigest(),
                    "pages_expected": len(rows), "page_breaks": craw_page_breaks(craw),
                    "placeholders_left": cleft, "paragraphs": st.get("p", 0)}
    passed = sum(1 for x in results if x["passed"])
    return {
        "source_format": fmt,
        "split_placeholders_normalized": split_fixed,
        "data_source": source,
        "rows": len(rows),
        "placeholders": dict(ph),
        "missing_columns": missing_cols,
        "extra_columns": [c for c in columns if c not in ph],
        "files": files,
        "combined": combined,
        "verify": {"passed": passed, "total": len(results), "all_passed": passed == len(results),
                   "structure_unchanged_all": all(x["structure_unchanged"] for x in results),
                   "styles_unchanged_all": all(x["styles_unchanged"] for x in results)},
        "rows_report": results,
        "data_warnings": data_warnings,
        "elapsed_sec": round(time.time() - t0, 2),
    }


OPS = {"inspect": op_inspect, "merge": op_merge}


def run(req):
    try:
        op = OPS.get(req.get("op"))
        if not op:
            raise KFormError("BAD_OP", f"op must be one of {sorted(OPS)}")
        return {"ok": True, **op(req)}
    except KFormError as e:
        out = {"ok": False, "code": e.code, "message": e.message}
        if e.detail:
            out["detail"] = e.detail
        return out
    except Exception as e:  # noqa: BLE001 — 엔진 오류를 깔끔한 서비스 오류로
        return {"ok": False, "code": "ENGINE_ERROR", "message": f"{type(e).__name__}: {e}"[:300]}


if __name__ == "__main__":
    print(json.dumps(run(json.load(sys.stdin)), ensure_ascii=False, indent=1))
