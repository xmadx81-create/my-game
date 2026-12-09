"""HWP(5.0 바이너리) → HWPX 변환과 변환 전후 비교.

변환 엔진: python-hwpx (Apache-2.0, 순수 파이썬, 한컴오피스 불필요)
독립 검증: HWP 내부 'PrvText'(미리보기 텍스트) 스트림을 olefile(BSD)로 읽어
           변환 결과 텍스트와 대조 → 텍스트 누락 자동 감지.
※ 원본 파일은 절대 덮어쓰지 않는다(입력 바이트를 읽기만 함).
"""

from __future__ import annotations

import difflib
import io
import re
import time
import warnings as _warnings

from .package import KFormError, sniff_format


def _prvtext(hwp: bytes) -> str | None:
    try:
        import olefile
    except ImportError:
        return None
    try:
        ole = olefile.OleFileIO(io.BytesIO(hwp))
        if ole.exists("PrvText"):
            return ole.openstream("PrvText").read().decode("utf-16-le", errors="ignore")
    except Exception:
        return None
    return None


def _hwp_flags(hwp: bytes) -> dict:
    """FileHeader 속성: 압축/암호/배포용 여부."""
    try:
        import olefile

        ole = olefile.OleFileIO(io.BytesIO(hwp))
        fh = ole.openstream("FileHeader").read()
        props = int.from_bytes(fh[36:40], "little")
        ver = fh[32:36]
        return {
            "version": f"{ver[3]}.{ver[2]}.{ver[1]}.{ver[0]}",
            "compressed": bool(props & 0x1),
            "encrypted": bool(props & 0x2),
            "distribution": bool(props & 0x4),
            "drm": bool(props & 0x10),
        }
    except Exception:
        return {}


def _norm(s: str) -> str:
    s = re.sub(r"<[^<>]{0,40}>", " ", s)  # PrvText 의 <표> 같은 개체 표시 제거
    return re.sub(r"\s+", "", s)


def hwp_to_hwpx(hwp: bytes) -> tuple[bytes, dict]:
    if sniff_format(hwp) != "hwp":
        raise KFormError("E_NOT_HWP", "HWP 5.0 문서가 아닙니다.", "HWP 97 등 구버전은 한글에서 다시 저장해 주세요.")
    flags = _hwp_flags(hwp)
    if flags.get("encrypted") or flags.get("drm"):
        raise KFormError("E_ENCRYPTED", "암호 또는 DRM이 걸린 문서는 변환할 수 없습니다.", "한글에서 암호를 해제한 뒤 다시 시도하세요.")
    if flags.get("distribution"):
        raise KFormError("E_DISTRIBUTION", "배포용 문서는 변환할 수 없습니다.", "원본(편집용) 파일을 사용하세요.")
    from hwpx import HwpxDocument

    t0 = time.perf_counter()
    with _warnings.catch_warnings(record=True) as caught:
        _warnings.simplefilter("always")
        try:
            doc = HwpxDocument.open(hwp)
            out = io.BytesIO()
            doc.save(out, format="hwpx")
        except Exception as e:
            raise KFormError("E_CONVERT_FAILED", f"변환 실패: {type(e).__name__}: {e}", "지원하지 않는 개체가 있을 수 있습니다. 한글에서 'HWPX로 저장'을 권장합니다.")
    data = out.getvalue()
    report = {
        "source": flags,
        "elapsed_ms": round((time.perf_counter() - t0) * 1000, 1),
        "warnings": sorted({str(w.message)[:200] for w in caught}),
        "conversion_report": _jsonable(getattr(doc, "conversion_report", None)),
    }
    report["text_check"] = compare_text(hwp, data)
    return data, report


def _jsonable(obj):
    if obj is None:
        return None
    if isinstance(obj, (str, int, float, bool)):
        return obj
    if isinstance(obj, dict):
        return {str(k): _jsonable(v) for k, v in obj.items()}
    if isinstance(obj, (list, tuple, set)):
        return [_jsonable(v) for v in obj]
    if hasattr(obj, "__dict__"):
        return {k: _jsonable(v) for k, v in vars(obj).items() if not k.startswith("_")}
    return str(obj)


def compare_text(hwp: bytes, hwpx: bytes) -> dict:
    prv = _prvtext(hwp)
    if prv is None:
        return {"available": False}
    from hwpx.tools.exporter import export_text

    a, b = _norm(prv), _norm(export_text(hwpx))
    if not a:
        return {"available": True, "reference_chars": 0, "match_rate": None}
    # PrvText 는 문서 앞부분 일부만 담으므로 결과 텍스트의 같은 길이 앞부분과 비교
    sm = difflib.SequenceMatcher(a=a, b=b[: len(a) * 2], autojunk=False)
    matched = sum(bl.size for bl in sm.get_matching_blocks())
    return {"available": True, "reference_chars": len(a), "match_rate": round(100 * matched / len(a), 2)}
