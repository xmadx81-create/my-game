"""kform 명령행 도구.

  kform analyze  양식.hwpx [-o 양식.schema.json]
  kform fill     양식.hwpx 데이터.json [-s schema.json] [-o 결과.hwpx]
  kform batch    양식.hwpx 데이터.xlsx|csv|json [-p "{상호}_{작성일자}_견적서"] [-o 결과.zip]
  kform convert  원본.hwp [...] [-d 출력폴더]          (원본은 보존, 같은 이름 .hwpx 생성)
  kform verify   원본.hwpx 결과.hwpx
  kform udf      양식.udf 데이터.xlsx|csv|json [-p "{dosya_no}_dilekce"] [-o 결과.zip]  (튀르키예 UDF, 기술 실증)
  kform detect   파일 [...]                           (형식 판별 + 구형 글꼴 인코딩 흔적 탐지)
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

from .analyze import analyze, apply_mapping, describe
from .batch import group_documents, read_rows, run_batch
from .convert import hwp_to_hwpx
from .detect import detect_format, scan_legacy_fonts
from .udf import batch_udf
from .fill import fill
from .package import HwpxPackage, KFormError, sniff_format
from .verify import verify


def _load_template(path: str) -> bytes:
    data = Path(path).read_bytes()
    if sniff_format(data) == "hwp":
        print(f"[안내] {path} 는 HWP 파일이므로 HWPX로 변환 후 사용합니다.", file=sys.stderr)
        data, rep = hwp_to_hwpx(data)
        if rep["warnings"]:
            print("[변환 경고] " + "; ".join(rep["warnings"]), file=sys.stderr)
    return data


def _schema(template: bytes, path: str, schema_path: str | None, mapping_path: str | None) -> dict:
    if schema_path:
        schema = json.loads(Path(schema_path).read_text(encoding="utf-8"))
    else:
        schema = analyze(HwpxPackage.from_bytes(template), template, Path(path).stem)
    if mapping_path:
        schema = apply_mapping(schema, json.loads(Path(mapping_path).read_text(encoding="utf-8")))
    return schema


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(prog="kform", description="K-Form Auto: 한국형 문서 자동화")
    sub = ap.add_subparsers(dest="cmd", required=True)

    a = sub.add_parser("analyze", help="양식의 입력 항목 자동 인식")
    a.add_argument("template")
    a.add_argument("-o", "--out")
    a.add_argument("-m", "--mapping", help="수동 지정(JSON)")

    f = sub.add_parser("fill", help="문서 1건 채우기")
    f.add_argument("template")
    f.add_argument("data", help="JSON 파일")
    f.add_argument("-s", "--schema")
    f.add_argument("-m", "--mapping")
    f.add_argument("-o", "--out")
    f.add_argument("--allow-mismatch", action="store_true", help="금액 불일치 시 입력값 사용(경고)")
    f.add_argument("--strict", action="store_true", help="누락 항목이 있으면 실패")

    b = sub.add_parser("batch", help="시트/CSV/JSON 행 단위 일괄 생성")
    b.add_argument("template")
    b.add_argument("data")
    b.add_argument("-s", "--schema")
    b.add_argument("-m", "--mapping")
    b.add_argument("-p", "--pattern", default="")
    b.add_argument("-g", "--group-key")
    b.add_argument("-o", "--out", default="kform_결과.zip")
    b.add_argument("--allow-mismatch", action="store_true")

    c = sub.add_parser("convert", help="HWP → HWPX 일괄 변환")
    c.add_argument("files", nargs="+")
    c.add_argument("-d", "--outdir")

    v = sub.add_parser("verify", help="원본 대비 서식 보존 검증")
    v.add_argument("original")
    v.add_argument("result")

    u = sub.add_parser("udf", help="튀르키예 UYAP UDF 양식 일괄 채움(기술 실증, UYAP 편집기 열림 미확인)")
    u.add_argument("template")
    u.add_argument("data")
    u.add_argument("-p", "--pattern", default="")
    u.add_argument("-o", "--out", default="udf_sonuc.zip")
    u.add_argument("--allow-missing", action="store_true", help="값이 없는 자리표시를 남겨 둠")

    d = sub.add_parser("detect", help="파일 형식 판별 + 구형 글꼴 인코딩 흔적 탐지(변환하지 않음)")
    d.add_argument("files", nargs="+")

    args = ap.parse_args(argv)
    try:
        if args.cmd == "analyze":
            t = _load_template(args.template)
            s = _schema(t, args.template, None, args.mapping)
            print(describe(s))
            out = args.out or str(Path(args.template).with_suffix(".schema.json"))
            Path(out).write_text(json.dumps(s, ensure_ascii=False, indent=2), encoding="utf-8")
            print(f"\n스키마 저장: {out}")
        elif args.cmd == "fill":
            t = _load_template(args.template)
            s = _schema(t, args.template, args.schema, args.mapping)
            data = json.loads(Path(args.data).read_text(encoding="utf-8"))
            out, rep = fill(t, s, data, allow_mismatch=args.allow_mismatch, strict=args.strict)
            dst = args.out or str(Path(args.data).with_suffix(".hwpx"))
            Path(dst).write_bytes(out)
            vr = verify(t, out, filled_values=[x["value"] for x in rep.filled], rows_added=rep.rows_added)
            print(json.dumps({"output": dst, "report": rep.to_dict(), "verify": vr}, ensure_ascii=False, indent=2, default=str))
            return 0 if vr["ok"] else 2
        elif args.cmd == "batch":
            t = _load_template(args.template)
            s = _schema(t, args.template, args.schema, args.mapping)
            docs = group_documents(read_rows(args.data), args.group_key)
            res = run_batch(t, s, docs, filename_pattern=args.pattern, allow_mismatch=args.allow_mismatch)
            Path(args.out).write_bytes(res.zip_bytes)
            bad = [x for x in res.log if x["status"] != "ok"]
            print(f"생성 {res.ok_count}/{len(res.log)}건 → {args.out}")
            for x in bad:
                print(f"  [{x['status']}] {x['index']}번: {x.get('error') or x.get('issues')}")
            return 0 if not bad else 2
        elif args.cmd == "convert":
            fails = 0
            for p in args.files:
                src = Path(p)
                dst = (Path(args.outdir) if args.outdir else src.parent) / (src.stem + ".hwpx")
                if dst.exists():
                    dst = dst.with_name(src.stem + "_변환.hwpx")
                try:
                    out, rep = hwp_to_hwpx(src.read_bytes())
                    dst.parent.mkdir(parents=True, exist_ok=True)
                    dst.write_bytes(out)
                    print(f"[성공] {src.name} → {dst.name} ({rep['elapsed_ms']}ms) {('경고: ' + '; '.join(rep['warnings'])) if rep['warnings'] else ''}")
                except KFormError as e:
                    fails += 1
                    print(f"[실패] {src.name}: {e.message} / {e.hint}")
            return 0 if not fails else 2
        elif args.cmd == "udf":
            zbytes, log = batch_udf(Path(args.template).read_bytes(), read_rows(args.data),
                                    filename_pattern=args.pattern, strict=not args.allow_missing)
            Path(args.out).write_bytes(zbytes)
            bad = [x for x in log if x["status"] != "ok"]
            print(f"생성 {len(log) - len(bad)}/{len(log)}건 → {args.out}  (※ UYAP 편집기 열림·전자서명 미확인)")
            for x in bad:
                print(f"  [{x['status']}] {x['index']}번: {x.get('error') or x.get('issues')}")
            return 0 if not bad else 2
        elif args.cmd == "detect":
            results = []
            for p in args.files:
                data = Path(p).read_bytes()
                r = {"file": Path(p).name, **detect_format(data, Path(p).name)}
                if r["format"] in ("docx", "hwpx"):
                    scan = scan_legacy_fonts(data, Path(p).name)
                    r["legacy_fonts"] = scan["legacy"]
                    r["legacy_ratio"] = scan["legacy_ratio"]
                results.append(r)
            print(json.dumps(results, ensure_ascii=False, indent=2))
        elif args.cmd == "verify":
            r = verify(Path(args.original).read_bytes(), Path(args.result).read_bytes())
            print(json.dumps(r, ensure_ascii=False, indent=2))
            return 0 if r["ok"] else 2
    except KFormError as e:
        print(f"[오류 {e.code}] {e.message}\n  → {e.hint}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
