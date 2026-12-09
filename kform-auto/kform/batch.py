"""구글시트·엑셀·CSV·JSON 데이터로 일괄 문서 생성.

데이터 규칙(시트 1장 = 문서 목록)
- 1행은 머리글. 머리글 이름 = 양식 항목명(동의어 허용: '회사명' → 상호).
- 한 행 = 문서 1건. 단, '문서키'(기본: 견적번호/문서번호) 값이 같은 연속 행은 한 문서의 품목으로 묶는다.
- 품목 열: 품목/품명, 규격, 단위, 수량, 단가, 금액, (품목)비고 — 머리글 앞에 '품목.'을 붙여도 된다.
- 파일명 패턴: "{상호}_{작성일자}_견적서" 처럼 머리글 이름을 중괄호로 사용.
"""

from __future__ import annotations

import csv
import io
import json
import re
import zipfile
from dataclasses import dataclass

from .fields import match_item_column, match_label
from .fill import fill
from .package import KFormError
from .verify import verify

ITEM_ONLY = {"품목", "규격", "단위", "수량", "단가", "금액", "번호"}
DEFAULT_GROUP_KEYS = ["문서키", "견적번호", "문서번호", "발주번호"]


def read_rows(path_or_bytes, filename: str = "") -> list[dict]:
    name = filename or (path_or_bytes if isinstance(path_or_bytes, str) else "")
    data = open(path_or_bytes, "rb").read() if isinstance(path_or_bytes, str) else path_or_bytes
    low = name.lower()
    if low.endswith(".json"):
        obj = json.loads(data.decode("utf-8"))
        return obj if isinstance(obj, list) else obj.get("rows", [obj])
    if low.endswith((".xlsx", ".xlsm")):
        from openpyxl import load_workbook

        wb = load_workbook(io.BytesIO(data), data_only=True, read_only=True)
        ws = wb.worksheets[0]
        it = ws.iter_rows(values_only=True)
        header = [str(h).strip() if h is not None else "" for h in next(it)]
        rows = []
        for r in it:
            if r is None or all(v in (None, "") for v in r):
                continue
            rows.append({h: v for h, v in zip(header, r) if h})
        return rows
    text = data.decode("utf-8-sig")
    return [dict(r) for r in csv.DictReader(io.StringIO(text))]


def _is_item_col(h: str) -> str | None:
    if h.startswith("품목."):
        return match_item_column(h[3:]) or h[3:]
    k = match_item_column(h)
    return k if k in ITEM_ONLY else None


def group_documents(rows: list[dict], group_key: str | None = None) -> list[dict]:
    """행 목록 → 문서 데이터 목록({필드..., items:[...]})."""
    if not rows:
        return []
    headers = list(rows[0].keys())
    item_cols = {h: _is_item_col(h) for h in headers if _is_item_col(h)}
    gk = group_key or next((h for h in headers if h in DEFAULT_GROUP_KEYS), None)
    docs: list[dict] = []
    for r in rows:
        fields = {h: v for h, v in r.items() if h not in item_cols and h != "문서키" and v not in (None, "")}
        item = {item_cols[h]: r[h] for h in item_cols if r.get(h) not in (None, "")}
        key = r.get(gk) if gk else None
        if docs and gk and key not in (None, "") and docs[-1]["_key"] == key:
            if item:
                docs[-1]["items"].append(item)
            continue
        docs.append({"_key": key, **fields, "items": [item] if item else []})
    for d in docs:
        d.pop("_key", None)
    return docs


_SAFE = re.compile(r'[\\/:*?"<>|\r\n\t]+')


def make_filename(pattern: str, doc: dict, index: int, ext: str = "hwpx") -> str:
    def rep(m):
        key = m.group(1)
        v = doc.get(key)
        if v is None:
            for k, val in doc.items():
                if match_label(k) == match_label(key):
                    v = val
                    break
        return str(v if v not in (None, "") else "")

    base = re.sub(r"\{([^{}]+)\}", rep, pattern or "문서_{번호}") if pattern else f"문서_{index:04d}"
    base = base.replace("{번호}", f"{index:04d}")
    base = _SAFE.sub("_", base).strip(" ._") or f"문서_{index:04d}"
    return f"{base[:120]}.{ext}"


@dataclass
class BatchResult:
    zip_bytes: bytes
    log: list[dict]

    @property
    def ok_count(self) -> int:
        return sum(1 for x in self.log if x["status"] == "ok")


def run_batch(template: bytes, schema: dict, docs: list[dict], *, filename_pattern: str = "", allow_mismatch: bool = False, do_verify: bool = True) -> BatchResult:
    buf = io.BytesIO()
    log: list[dict] = []
    used_names: set[str] = set()
    with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as zf:
        for i, d in enumerate(docs, 1):
            entry = {"index": i, "status": "ok"}
            try:
                d = {**d, "번호": d.get("번호", i)}
                out, rep = fill(template, schema, d, allow_mismatch=allow_mismatch)
                name = make_filename(filename_pattern, d, i)
                while name in used_names:
                    name = name.replace(".hwpx", f"_{i}.hwpx")
                used_names.add(name)
                zf.writestr(name, out)
                entry.update(file=name, filled=len(rep.filled), missing=rep.missing, warnings=rep.warnings, rows_added=rep.rows_added, ms=rep.elapsed_ms)
                if do_verify:
                    v = verify(template, out, filled_values=[f["value"] for f in rep.filled], rows_added=rep.rows_added)
                    entry["verify_ok"] = v["ok"]
                    entry["preservation_rate"] = v["preservation_rate"]
                    if not v["ok"]:
                        entry["status"] = "check"
                        entry["issues"] = v["issues"]
            except KFormError as e:
                entry.update(status="error", error=e.to_dict())
            except Exception as e:  # 개별 문서 실패가 전체 작업을 멈추지 않도록
                entry.update(status="error", error={"code": "E_INTERNAL", "message": str(e), "hint": "지원팀에 문의하세요."})
            log.append(entry)
        zf.writestr("_생성이력.json", json.dumps(log, ensure_ascii=False, indent=2, default=str))
    return BatchResult(buf.getvalue(), log)
