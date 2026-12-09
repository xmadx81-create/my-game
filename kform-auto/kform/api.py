"""K-Form Auto REST API (FastAPI).

실행:  KFORM_API_KEYS="키:요금제,..." uvicorn kform.api:app --port 8080
       (KFORM_API_KEYS 미설정 시 개발 모드: 키 'dev' / 요금제 'business')

보안·개인정보 기본값
- 생성 문서는 서버에 저장하지 않고 응답으로만 돌려준다.
- 등록 양식은 소유 키별로 분리 저장, DELETE 로 즉시 삭제, KFORM_RETENTION_DAYS 경과 시 자동 삭제.
- 고객 문서는 AI 학습에 사용하지 않는다(외부 AI 호출 없음).
- 업로드 크기 제한, zip bomb·XXE 방어(package.py).
"""

from __future__ import annotations

import base64
import datetime as dt
import hashlib
import json
import os
import sqlite3
import time
from pathlib import Path
from urllib.parse import quote

from fastapi import Depends, FastAPI, File, Header, HTTPException, Request, UploadFile
from fastapi.responses import JSONResponse, Response

from .analyze import analyze, apply_mapping, template_id
from .batch import group_documents, make_filename, read_rows, run_batch
from .convert import hwp_to_hwpx
from .fill import fill
from .package import HwpxPackage, KFormError, sniff_format
from .verify import verify

DATA = Path(os.environ.get("KFORM_DATA", "./data")).resolve()
MAX_UPLOAD = int(os.environ.get("KFORM_MAX_UPLOAD_MB", "20")) * 1024 * 1024
RETENTION_DAYS = int(os.environ.get("KFORM_RETENTION_DAYS", "90"))

# 요금제별 월 문서 한도(가격정책 가설과 연동, 운영 중 조정)
PLANS = {
    "free": 5,
    "personal": 100,      # 월 4,900원 가설
    "work": 500,          # 월 9,900원 가설
    "business": 3000,     # 월 29,900원 가설
    "enterprise": 10**9,  # 월 99,000원~ / 별도 계약
    "api": 10**9,         # 건별 과금(사용량 정산)
}

app = FastAPI(title="K-Form Auto API", version="0.1.0",
              description="한국형 HWPX 양식 자동 인식·자동 채움·일괄 생성·HWP 변환 API")


def _keys() -> dict[str, str]:
    raw = os.environ.get("KFORM_API_KEYS", "")
    if not raw:
        return {"dev": "business"}
    out = {}
    for item in raw.split(","):
        if ":" in item:
            k, p = item.split(":", 1)
            out[k.strip()] = p.strip()
    return out


def _db() -> sqlite3.Connection:
    DATA.mkdir(parents=True, exist_ok=True)
    con = sqlite3.connect(DATA / "usage.db")
    con.execute("create table if not exists usage(owner text, ts text, op text, docs int, template text)")
    return con


def _owner_hash(key: str) -> str:
    return hashlib.sha256(key.encode()).hexdigest()[:16]


class Caller:
    def __init__(self, key: str, plan: str):
        self.owner = _owner_hash(key)
        self.plan = plan

    def month_usage(self) -> int:
        month = dt.date.today().strftime("%Y-%m")
        with _db() as con:
            r = con.execute("select coalesce(sum(docs),0) from usage where owner=? and ts like ?", (self.owner, month + "%")).fetchone()
        return int(r[0])

    def charge(self, op: str, docs: int, template: str = "") -> None:
        with _db() as con:
            con.execute("insert into usage values (?,?,?,?,?)", (self.owner, dt.datetime.now().isoformat(timespec="seconds"), op, docs, template))

    def ensure_quota(self, docs: int) -> None:
        limit = PLANS.get(self.plan, 0)
        if self.month_usage() + docs > limit:
            raise HTTPException(402, detail={"code": "E_QUOTA", "message": f"이번 달 문서 한도({limit}건)를 초과합니다.", "hint": "요금제를 변경하거나 크레딧을 충전하세요."})


def caller(x_api_key: str = Header(default="dev")) -> Caller:
    plan = _keys().get(x_api_key)
    if plan is None:
        raise HTTPException(401, detail={"code": "E_AUTH", "message": "API 키가 올바르지 않습니다."})
    return Caller(x_api_key, plan)


@app.exception_handler(KFormError)
async def _kform_err(_: Request, e: KFormError):
    return JSONResponse(status_code=422, content={"error": e.to_dict()})


def _tdir(c: Caller) -> Path:
    d = DATA / "templates" / c.owner
    d.mkdir(parents=True, exist_ok=True)
    return d


def _purge_expired(c: Caller) -> None:
    cutoff = time.time() - RETENTION_DAYS * 86400
    for p in _tdir(c).glob("*"):
        if p.stat().st_mtime < cutoff:
            p.unlink(missing_ok=True)


def _load(c: Caller, tid: str) -> tuple[bytes, dict]:
    if not tid.startswith("tpl_") or not tid[4:].isalnum():
        raise HTTPException(400, detail={"code": "E_BAD_ID", "message": "잘못된 양식 ID"})
    d = _tdir(c)
    t, s = d / f"{tid}.hwpx", d / f"{tid}.schema.json"
    if not t.exists():
        raise HTTPException(404, detail={"code": "E_NOT_FOUND", "message": "등록된 양식이 없습니다(보관기간 만료 또는 삭제)."})
    return t.read_bytes(), json.loads(s.read_text(encoding="utf-8"))


async def _read_upload(f: UploadFile) -> bytes:
    data = await f.read(MAX_UPLOAD + 1)
    if len(data) > MAX_UPLOAD:
        raise HTTPException(413, detail={"code": "E_TOO_LARGE", "message": f"파일이 {MAX_UPLOAD // 1048576}MB를 초과합니다."})
    return data


def _file_response(data: bytes, filename: str, media: str, extra: dict | None = None) -> Response:
    headers = {"Content-Disposition": f"attachment; filename*=UTF-8''{quote(filename)}"}
    if extra:
        headers["X-KForm-Report"] = quote(json.dumps(extra, ensure_ascii=False, default=str)[:6000])
    return Response(content=data, media_type=media, headers=headers)


# ---------------- 엔드포인트 ----------------

@app.get("/health")
def health():
    return {"ok": True, "version": app.version}


@app.post("/v1/templates")
async def register_template(file: UploadFile = File(...), c: Caller = Depends(caller)):
    """양식 등록(HWP는 자동 변환) → 자동 인식된 입력 항목 반환."""
    _purge_expired(c)
    data = await _read_upload(file)
    conv = None
    if sniff_format(data) == "hwp":
        data, conv = hwp_to_hwpx(data)
    schema = analyze(HwpxPackage.from_bytes(data), data, Path(file.filename or "양식").stem)
    tid = schema["template_id"] or template_id(data)
    d = _tdir(c)
    (d / f"{tid}.hwpx").write_bytes(data)
    (d / f"{tid}.schema.json").write_text(json.dumps(schema, ensure_ascii=False), encoding="utf-8")
    return {"template_id": tid, "schema": schema, "conversion": conv}


@app.get("/v1/templates/{tid}")
def get_template(tid: str, c: Caller = Depends(caller)):
    return _load(c, tid)[1]


@app.patch("/v1/templates/{tid}/mapping")
def update_mapping(tid: str, mapping: dict, c: Caller = Depends(caller)):
    """자동 인식 결과 수정(이름 변경·삭제·위치 추가·옵션). 저장되어 반복 사용된다."""
    _, schema = _load(c, tid)
    schema = apply_mapping(schema, mapping)
    (_tdir(c) / f"{tid}.schema.json").write_text(json.dumps(schema, ensure_ascii=False), encoding="utf-8")
    return schema


@app.delete("/v1/templates/{tid}")
def delete_template(tid: str, c: Caller = Depends(caller)):
    d = _tdir(c)
    for p in (d / f"{tid}.hwpx", d / f"{tid}.schema.json"):
        p.unlink(missing_ok=True)
    return {"deleted": tid}


@app.post("/v1/templates/{tid}/preview")
def preview(tid: str, body: dict, c: Caller = Depends(caller)):
    """생성 전 미리보기(드라이런): 어떤 칸에 어떤 값이 들어가는지와 검증 결과만 반환. 과금 없음.
    AI 에이전트는 반드시 이 결과를 사용자에게 확인받은 뒤 생성하도록 권장."""
    t, s = _load(c, tid)
    out, rep = fill(t, s, body.get("data", body), allow_mismatch=bool(body.get("allow_mismatch")))
    v = verify(t, out, filled_values=[f["value"] for f in rep.filled], rows_added=rep.rows_added)
    return {"report": rep.to_dict(), "verify": v}


@app.post("/v1/templates/{tid}/documents")
def generate(tid: str, body: dict, response: str = "file", c: Caller = Depends(caller)):
    """문서 1건 생성. body = {"data": {...}, "filename": "...", "allow_mismatch": false}
    response=json 이면 base64 로 반환(Apps Script·에이전트 연동용)."""
    c.ensure_quota(1)
    t, s = _load(c, tid)
    data = body.get("data", body)
    out, rep = fill(t, s, data, allow_mismatch=bool(body.get("allow_mismatch")), strict=bool(body.get("strict")))
    v = verify(t, out, filled_values=[f["value"] for f in rep.filled], rows_added=rep.rows_added)
    name = make_filename(body.get("filename", ""), data if isinstance(data, dict) else {}, 1) if body.get("filename") else f"{s.get('name') or '문서'}.hwpx"
    c.charge("document", 1, tid)
    if response == "json":
        return {"filename": name, "content_base64": base64.b64encode(out).decode(), "report": rep.to_dict(), "verify": v}
    return _file_response(out, name, "application/hwp+zip", {"missing": rep.missing, "verify_ok": v["ok"]})


@app.post("/v1/templates/{tid}/batch")
def batch(tid: str, body: dict, c: Caller = Depends(caller)):
    """일괄 생성. body = {"rows": [시트 행...], "filename_pattern": "{상호}_{작성일자}", "group_key": "견적번호"}
    또는 {"documents": [{필드..., items:[...]}, ...]} → ZIP(_생성이력.json 포함)."""
    t, s = _load(c, tid)
    docs = body.get("documents") or group_documents(body.get("rows", []), body.get("group_key"))
    if not docs:
        raise HTTPException(400, detail={"code": "E_NO_DATA", "message": "생성할 데이터가 없습니다."})
    if len(docs) > 1000:
        raise HTTPException(400, detail={"code": "E_BATCH_LIMIT", "message": "한 번에 최대 1,000건까지 생성할 수 있습니다."})
    c.ensure_quota(len(docs))
    res = run_batch(t, s, docs, filename_pattern=body.get("filename_pattern", ""), allow_mismatch=bool(body.get("allow_mismatch")))
    c.charge("batch", res.ok_count, tid)
    return _file_response(res.zip_bytes, f"{s.get('name') or 'kform'}_일괄생성.zip", "application/zip",
                          {"ok": res.ok_count, "total": len(res.log)})


@app.post("/v1/templates/{tid}/batch-upload")
async def batch_upload(tid: str, file: UploadFile = File(...), filename_pattern: str = "", group_key: str = "", c: Caller = Depends(caller)):
    """엑셀(xlsx)·CSV·JSON 파일 업로드로 일괄 생성."""
    rows = read_rows(await _read_upload(file), file.filename or "data.csv")
    return batch(tid, {"rows": rows, "filename_pattern": filename_pattern, "group_key": group_key or None}, c)


@app.post("/v1/convert")
async def convert(file: UploadFile = File(...), response: str = "file", c: Caller = Depends(caller)):
    """HWP → HWPX 변환(원본은 저장하지 않음). 무료 유입용 기능 — 월 한도와 별도로 카운트만 기록."""
    data = await _read_upload(file)
    out, rep = hwp_to_hwpx(data)
    c.charge("convert", 0)
    name = Path(file.filename or "문서").stem + ".hwpx"
    if response == "json":
        return {"filename": name, "content_base64": base64.b64encode(out).decode(), "report": rep}
    return _file_response(out, name, "application/hwp+zip", {"warnings": rep["warnings"]})


@app.get("/v1/usage")
def usage(c: Caller = Depends(caller)):
    return {"plan": c.plan, "month_used": c.month_usage(), "month_limit": PLANS.get(c.plan)}
