"""AI 에이전트용 MCP 서버(K-Form Agent).

로컬 실행(stdio): python -m kform.mcp_server
→ Claude Desktop/Claude Code 등 MCP 클라이언트에 등록하면 에이전트가 자연어 요청을 받아
  '양식 분석 → 미리보기 → 생성' 순서로 한국형 문서를 만든다.

AI 통제 장치(환각·서식 훼손 방지)
1. 에이전트는 '항목 값'만 넘길 수 있다. 서식·문단·표 구조를 바꾸는 도구는 제공하지 않는다.
2. 금액은 엔진이 계산·검증한다. 입력값과 계산값이 다르면 실패한다(임의 수정 불가).
3. preview_document 로 채울 값을 먼저 보여주고, 사용자가 확인한 뒤 fill_document 를 호출하도록 지시한다.
4. 모든 결과에 보존 검증(verify) 보고서가 붙는다. 원본 파일은 덮어쓰지 않는다.
"""

from __future__ import annotations

import json
from pathlib import Path

from mcp.server.mcpserver import MCPServer

from .analyze import analyze, apply_mapping
from .batch import group_documents, read_rows, run_batch
from .convert import hwp_to_hwpx
from .fill import fill
from .package import HwpxPackage, KFormError, sniff_format
from .verify import verify

INSTRUCTIONS = """한국형 문서(HWP/HWPX) 자동 작성 도구입니다.
규칙:
- 사용자가 준 데이터에 없는 값(금액, 날짜, 사업자번호, 이름)을 지어내지 마세요. 모르면 비워 두고 사용자에게 물어보세요.
- 문서를 만들기 전에 analyze_template 로 항목을 확인하고, preview_document 결과를 사용자에게 보여 준 뒤 생성하세요.
- 공급가액·세액·합계는 비워 두면 엔진이 계산합니다. 직접 넣은 값이 계산과 다르면 오류가 납니다.
- 원본 파일은 수정되지 않습니다. 결과 파일 경로를 사용자에게 알려 주세요."""

server = MCPServer(name="kform-agent", title="K-Form Agent", instructions=INSTRUCTIONS, version="0.1.0")


def _template(path: str) -> bytes:
    data = Path(path).expanduser().read_bytes()
    if sniff_format(data) == "hwp":
        data, _ = hwp_to_hwpx(data)
    return data


def _schema(t: bytes, path: str, mapping: dict | None) -> dict:
    s = analyze(HwpxPackage.from_bytes(t), t, Path(path).stem)
    return apply_mapping(s, mapping) if mapping else s


def _safe_out(path: str, suffix: str) -> Path:
    p = Path(path).expanduser()
    if p.suffix.lower() != suffix:
        p = p.with_suffix(suffix)
    if p.exists():
        p = p.with_name(p.stem + "_new" + suffix)  # 기존 파일 덮어쓰기 금지
    p.parent.mkdir(parents=True, exist_ok=True)
    return p


def _err(e: KFormError) -> str:
    return json.dumps({"error": e.to_dict()}, ensure_ascii=False)


@server.tool(description="HWP/HWPX 양식을 분석해 입력 항목(성명, 상호, 금액, 품목표 등)과 위치를 돌려줍니다. 읽기 전용.")
def analyze_template(template_path: str) -> str:
    try:
        t = _template(template_path)
        s = _schema(t, template_path, None)
        brief = {"fields": [{"key": f["key"], "type": f["type"], "confidence": f["confidence"]} for f in s["fields"]],
                 "items_table": [{"columns": i["columns"], "empty_rows": i["capacity"]} for i in s["items"]],
                 "warnings": s["warnings"]}
        return json.dumps(brief, ensure_ascii=False)
    except KFormError as e:
        return _err(e)


@server.tool(description="문서를 만들지 않고, 어떤 칸에 어떤 값이 들어갈지와 누락·경고·계산 결과를 미리 보여 줍니다. data 예: {\"상호\":\"한빛상사\",\"items\":[{\"품목\":\"A4\",\"수량\":2,\"단가\":5000}]}")
def preview_document(template_path: str, data: dict, mapping: dict | None = None) -> str:
    try:
        t = _template(template_path)
        out, rep = fill(t, _schema(t, template_path, mapping), data)
        v = verify(t, out, filled_values=[f["value"] for f in rep.filled], rows_added=rep.rows_added)
        return json.dumps({"will_fill": rep.filled, "missing": rep.missing, "unused_data": rep.unused,
                           "warnings": rep.warnings, "rows_added": rep.rows_added, "verify_ok": v["ok"]}, ensure_ascii=False, default=str)
    except KFormError as e:
        return _err(e)


@server.tool(description="양식에 값을 채워 새 HWPX 파일을 저장합니다. 원본은 수정하지 않습니다. 사용자 확인 후 호출하세요.")
def fill_document(template_path: str, data: dict, output_path: str, mapping: dict | None = None) -> str:
    try:
        t = _template(template_path)
        out, rep = fill(t, _schema(t, template_path, mapping), data)
        v = verify(t, out, filled_values=[f["value"] for f in rep.filled], rows_added=rep.rows_added)
        dst = _safe_out(output_path, ".hwpx")
        dst.write_bytes(out)
        return json.dumps({"output": str(dst), "missing": rep.missing, "warnings": rep.warnings,
                           "verify_ok": v["ok"], "preservation_rate": v["preservation_rate"], "issues": v["issues"]}, ensure_ascii=False)
    except KFormError as e:
        return _err(e)


@server.tool(description="엑셀(xlsx)·CSV·JSON 데이터의 각 행(또는 같은 견적번호 묶음)마다 문서를 만들어 ZIP으로 저장합니다. filename_pattern 예: {상호}_{작성일자}_견적서")
def batch_generate(template_path: str, data_path: str, output_zip: str, filename_pattern: str = "", group_key: str = "") -> str:
    try:
        t = _template(template_path)
        docs = group_documents(read_rows(str(Path(data_path).expanduser())), group_key or None)
        res = run_batch(t, _schema(t, template_path, None), docs, filename_pattern=filename_pattern)
        dst = _safe_out(output_zip, ".zip")
        dst.write_bytes(res.zip_bytes)
        return json.dumps({"output": str(dst), "ok": res.ok_count, "total": len(res.log),
                           "problems": [x for x in res.log if x["status"] != "ok"][:20]}, ensure_ascii=False, default=str)
    except KFormError as e:
        return _err(e)


@server.tool(description="HWP 파일들을 HWPX로 변환해 같은 폴더(또는 output_dir)에 저장합니다. 원본은 보존됩니다.")
def convert_hwp(paths: list[str], output_dir: str = "") -> str:
    results = []
    for p in paths:
        src = Path(p).expanduser()
        try:
            out, rep = hwp_to_hwpx(src.read_bytes())
            dst = _safe_out(str((Path(output_dir).expanduser() if output_dir else src.parent) / (src.stem + ".hwpx")), ".hwpx")
            dst.write_bytes(out)
            results.append({"source": str(src), "output": str(dst), "warnings": rep["warnings"]})
        except KFormError as e:
            results.append({"source": str(src), "error": e.to_dict()})
        except OSError as e:
            results.append({"source": str(src), "error": {"code": "E_IO", "message": str(e)}})
    return json.dumps(results, ensure_ascii=False)


def main() -> None:
    server.run("stdio")


if __name__ == "__main__":
    main()
