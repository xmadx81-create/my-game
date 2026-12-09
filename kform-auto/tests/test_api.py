from __future__ import annotations

import base64
import importlib
import io
import zipfile
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]


@pytest.fixture()
def client(tmp_path, monkeypatch):
    monkeypatch.setenv("KFORM_DATA", str(tmp_path))
    monkeypatch.setenv("KFORM_API_KEYS", "k-free:free,k-biz:business")
    from fastapi.testclient import TestClient

    import kform.api as api

    importlib.reload(api)
    return TestClient(api.app)


def _register(client, key="k-biz"):
    f = (ROOT / "samples/templates/견적서.hwpx").read_bytes()
    r = client.post("/v1/templates", files={"file": ("견적서.hwpx", f)}, headers={"X-API-Key": key})
    assert r.status_code == 200, r.text
    return r.json()["template_id"]


def test_auth_required(client):
    assert client.get("/v1/usage", headers={"X-API-Key": "nope"}).status_code == 401


def test_register_preview_generate(client):
    tid = _register(client)
    data = {"상호": "가나상사", "items": [{"품목": "A", "수량": 1, "단가": 1000}]}
    p = client.post(f"/v1/templates/{tid}/preview", json={"data": data}, headers={"X-API-Key": "k-biz"}).json()
    assert p["verify"]["ok"] and any(x["key"] == "합계금액" for x in p["report"]["filled"])
    r = client.post(f"/v1/templates/{tid}/documents?response=json", json={"data": data}, headers={"X-API-Key": "k-biz"}).json()
    assert base64.b64decode(r["content_base64"])[:2] == b"PK"
    assert client.get("/v1/usage", headers={"X-API-Key": "k-biz"}).json()["month_used"] == 1


def test_owner_isolation(client):
    tid = _register(client, "k-biz")
    assert client.get(f"/v1/templates/{tid}", headers={"X-API-Key": "k-free"}).status_code == 404


def test_free_quota(client):
    tid = _register(client, "k-free")
    rows = [{"견적번호": f"Q{i}", "상호": f"업체{i}", "품목": "A", "수량": 1, "단가": 100} for i in range(6)]
    r = client.post(f"/v1/templates/{tid}/batch", json={"rows": rows}, headers={"X-API-Key": "k-free"})
    assert r.status_code == 402


def test_batch_zip(client):
    tid = _register(client)
    rows = [{"견적번호": "Q1", "상호": "가", "품목": "A", "수량": 1, "단가": 100},
            {"견적번호": "Q1", "상호": "가", "품목": "B", "수량": 2, "단가": 100},
            {"견적번호": "Q2", "상호": "나", "품목": "C", "수량": 1, "단가": 100}]
    r = client.post(f"/v1/templates/{tid}/batch", json={"rows": rows, "filename_pattern": "{상호}_견적서"}, headers={"X-API-Key": "k-biz"})
    assert r.status_code == 200
    names = zipfile.ZipFile(io.BytesIO(r.content)).namelist()
    assert "가_견적서.hwpx" in names and "나_견적서.hwpx" in names


def test_kform_error_is_422(client):
    tid = _register(client)
    r = client.post(f"/v1/templates/{tid}/documents", json={"data": {"items": [{"품목": "A", "수량": 1, "단가": 100, "금액": 5}]}}, headers={"X-API-Key": "k-biz"})
    assert r.status_code == 422 and r.json()["error"]["code"] == "E_AMOUNT_MISMATCH"


def test_delete_template(client):
    tid = _register(client)
    client.delete(f"/v1/templates/{tid}", headers={"X-API-Key": "k-biz"})
    assert client.get(f"/v1/templates/{tid}", headers={"X-API-Key": "k-biz"}).status_code == 404
