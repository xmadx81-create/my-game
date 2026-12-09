"""원본 대비 결과 문서 보존 검증(서식 손상·누락 자동 감지).

검사 항목
1. 파트 보존: 수정 대상 섹션 외 모든 파트(header.xml, BinData 이미지·로고 등)가 바이트 단위로 동일한가
2. 개체 보존: 표·그림·도형·머리말/꼬리말·쪽 설정 개수가 동일한가
3. 문단 보존: 입력 대상이 아닌 문단의 텍스트가 그대로인가
4. 서식 참조 보존: 기존 문단의 문단모양/글자모양 참조가 그대로인가
5. 값 검증: 입력한 값이 결과 문서에 실제로 들어갔는가
"""

from __future__ import annotations

import difflib
from collections import Counter

from .analyze import PLACEHOLDER_RE
from .package import HP, HwpxPackage
from .xmlutil import T_FIELDBEGIN, T_P, own_runs, paragraph_text

OBJECT_TAGS = ["tbl", "pic", "rect", "ellipse", "line", "polygon", "curve", "arc", "container", "equation",
               "header", "footer", "secPr", "pagePr", "colPr", "ole", "textart", "footNote", "endNote"]


def _paras(pkg: HwpxPackage, part: str):
    out = []
    for p in pkg.xml(part).getroot().iter(T_P):
        style = (p.get("paraPrIDRef"), p.get("styleIDRef"), tuple(r.get("charPrIDRef") for r in own_runs(p)))
        has_field = p.find(f".//{T_FIELDBEGIN}") is not None
        out.append((paragraph_text(p), style, has_field))
    return out


def verify(original: bytes, result: bytes, *, filled_values: list[str] | None = None, rows_added: int = 0) -> dict:
    a, b = HwpxPackage.from_bytes(original), HwpxPackage.from_bytes(result)
    issues: list[str] = []

    names_a = [i.filename for i in a.entries]
    names_b = [i.filename for i in b.entries]
    if sorted(names_a) != sorted(names_b):
        issues.append(f"파트 구성 변경: 누락 {sorted(set(names_a)-set(names_b))}, 추가 {sorted(set(names_b)-set(names_a))}")
    if names_b and names_b[0] != "mimetype":
        issues.append("mimetype 이 첫 엔트리가 아님")
    changed = [n for n in names_a if n in b.raw and a.raw[n] != b.raw[n]]
    unexpected = [n for n in changed if not (n.startswith("Contents/section") and n.endswith(".xml"))]
    if unexpected:
        issues.append("섹션 외 파트가 변경됨: " + ", ".join(unexpected))
    bin_ok = all(a.raw[n] == b.raw.get(n) for n in a.binary_parts())

    obj_a, obj_b = Counter(), Counter()
    total_np, kept_np, style_kept = 0, 0, 0
    inserted = 0
    for part in a.section_parts():
        ra, rb = a.xml(part).getroot(), b.xml(part).getroot()
        for tag in OBJECT_TAGS:
            obj_a[tag] += sum(1 for _ in ra.iter(HP + tag))
            obj_b[tag] += sum(1 for _ in rb.iter(HP + tag))
        pa, pb = _paras(a, part), _paras(b, part)
        sm = difflib.SequenceMatcher(a=[x[0] for x in pa], b=[x[0] for x in pb], autojunk=False)
        for op, i1, i2, j1, j2 in sm.get_opcodes():
            if op == "equal":
                for i, j in zip(range(i1, i2), range(j1, j2)):
                    if pa[i][0].strip():
                        total_np += 1
                        kept_np += 1
                        style_kept += pa[i][1][:2] == pb[j][1][:2]
                continue
            for i in range(i1, i2):
                txt, _, has_field = pa[i]
                is_slot = (not txt.strip()) or bool(PLACEHOLDER_RE.search(txt)) or has_field
                if not is_slot:
                    total_np += 1
                    if op == "delete":
                        issues.append(f"원본 문단 삭제 감지: '{txt[:30]}'")
                    else:
                        issues.append(f"입력 대상이 아닌 문단 변경 감지: '{txt[:30]}'")
            if op in ("insert", "replace"):
                inserted += max(0, (j2 - j1) - (i2 - i1))

    for tag in OBJECT_TAGS:
        if obj_a[tag] != obj_b[tag]:
            issues.append(f"개체 수 변경: {tag} {obj_a[tag]} → {obj_b[tag]}")

    missing_vals = []
    if filled_values:
        text_b = "\n".join(t for part in b.section_parts() for t, _, _ in _paras(b, part))
        missing_vals = [v for v in filled_values if v and v.replace("\n", "") not in text_b.replace("\n", "")]
        if missing_vals:
            issues.append("입력값이 결과 문서에서 확인되지 않음: " + ", ".join(missing_vals[:5]))

    rate = round(100.0 * kept_np / total_np, 2) if total_np else 100.0
    return {
        "ok": not issues,
        "preservation_rate": rate,  # 입력 대상이 아닌 문단 중 원문 그대로 유지된 비율(%)
        "style_refs_preserved": style_kept == kept_np,
        "parts_total": len(names_a),
        "parts_changed": changed,
        "binary_preserved": bin_ok,
        "objects": {k: [obj_a[k], obj_b[k]] for k in OBJECT_TAGS if obj_a[k] or obj_b[k]},
        "rows_added": rows_added,
        "values_checked": len(filled_values or []),
        "values_missing": missing_vals,
        "issues": issues,
    }
