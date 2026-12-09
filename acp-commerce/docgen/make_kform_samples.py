"""K-서식 머지 시험용 견본 생성 (가상 기관 "한빛생활체육협회", 실존 단체·인물과 무관)

생성물 (out_dir):
  t1_certificate.hwpx  수료증: 문단 자리표시, 서식이 다른 런으로 쪼개진 자리표시, 머리말·꼬리말 자리표시
  t2_notice.hwpx       공문: 표 칸 자리표시, 한 문단에 자리표시 여러 개
  t3_proof.hwp         재직증명서: 구형 HWP(바이너리) 양식 → HWPX 변환 입력 시험
  t4_quote.hwpx        견적서: 표 + 금액 자리표시(숫자 서식)
  t5_appoint.hwpx      위촉장: 같은 자리표시 반복, 글자 크기 큰 제목
  members.csv          명단 (UTF-8 BOM) 12명
  members_cp949.csv    같은 명단 (CP949, 엑셀 기본 저장 형식)
  members.xlsx         같은 명단 (엑셀)
"""
import csv
import json
import sys
from pathlib import Path

from hwpx import HwpxDocument

ROWS = [
    {"이름": n, "소속": s, "과정": c, "수료일": d, "발급번호": f"HB-2026-{i:04d}", "연락처": f"010-0000-{1000 + i:04d}",
     "금액": str(a), "직위": p}
    for i, (n, s, c, d, a, p) in enumerate([
        ("김가람", "동구지회", "생활체육지도자 기초", "2026-11-28", 1250000, "자문위원"),
        ("이나래", "서구지회", "스포츠안전 관리", "2026-11-28", 880000, "운영위원"),
        ("박다온", "남구지회", "생활체육지도자 기초", "2026-11-29", 1520000, "자문위원"),
        ("최라온", "북구지회", "유소년 지도", "2026-11-29", 640000, "운영위원"),
        ("정마루", "중구지회", "스포츠안전 관리", "2026-11-30", 2100000, "감사"),
        ("강바다", "동구지회", "노인체육 지도", "2026-11-30", 450000, "운영위원"),
        ("조사랑", "서구지회", "유소년 지도", "2026-12-01", 990000, "자문위원"),
        ("윤아라", "남구지회", "노인체육 지도", "2026-12-01", 1730000, "운영위원"),
        ("장하늘", "북구지회", "생활체육지도자 기초", "2026-12-02", 560000, "자문위원"),
        ("임새봄", "중구지회", "스포츠안전 관리", "2026-12-02", 3200000, "운영위원"),
        ("한도윤", "동구지회", "유소년 지도", "2026-12-03", 770000, "자문위원"),
        ("오서연", "서구지회", "노인체육 지도", "2026-12-03", 1340000, "감사"),
    ], start=1)
]


def t1(path):
    d = HwpxDocument.new()
    d.page.set_header(text="한빛생활체육협회 발급번호 {{발급번호}}")
    d.page.set_footer(text="본 증명서는 {{수료일}} 기준으로 발급되었습니다.")
    d.add_paragraph("수 료 증")
    p = d.add_paragraph("성명: ")
    # 자리표시를 서식이 다른 세 런으로 쪼갬 (한글에서 일부만 굵게 바꾼 경우와 같은 구조)
    p.add_run("{{")
    p.add_run("이름", bold=True)
    p.add_run("}}")
    d.add_paragraph("소속: {{소속}}")
    d.add_paragraph("과정: {{과정}}")
    d.add_paragraph("위 사람은 본 협회가 실시한 {{과정}} 과정을 성실히 이수하였으므로 이 증서를 수여합니다.")
    d.add_paragraph("{{수료일}}")
    d.add_paragraph("한빛생활체육협회장")
    d.save(path)


def t2(path):
    d = HwpxDocument.new()
    d.add_paragraph("한빛생활체육협회")
    d.add_paragraph("수신: {{소속}} {{이름}} 님 (연락처 {{연락처}})")
    d.add_paragraph("제목: {{과정}} 과정 수료 안내")
    t = d.add_table(3, 2)
    for r, (k, v) in enumerate([("성명", "{{이름}}"), ("과정", "{{과정}}"), ("수료일", "{{수료일}}")]):
        t.set_cell_text(r, 0, k)
        t.set_cell_text(r, 1, v)
    d.add_paragraph("끝.")
    d.save(path)


def t3(path):
    d = HwpxDocument.new()
    d.add_paragraph("재 직 증 명 서")
    d.add_paragraph("성명: {{이름}}")
    d.add_paragraph("소속: {{소속}} / 직위: {{직위}}")
    d.add_paragraph("위와 같이 재직하고 있음을 증명합니다. 발급번호 {{발급번호}}")
    d.save(path, format="hwp")


def t4(path):
    d = HwpxDocument.new()
    d.add_paragraph("견 적 서")
    d.add_paragraph("수신: {{소속}} {{이름}} 귀하")
    t = d.add_table(2, 3)
    for c, h in enumerate(["품목", "금액(원)", "비고"]):
        t.set_cell_text(0, c, h)
    t.set_cell_text(1, 0, "{{과정}} 교육비")
    t.set_cell_text(1, 1, "{{금액}}")
    t.set_cell_text(1, 2, "부가세 별도")
    d.add_paragraph("합계 금액: 금 {{금액}}원정")
    d.save(path)


def t5(path):
    d = HwpxDocument.new()
    d.add_paragraph("위 촉 장")
    d.add_paragraph("{{이름}}")
    d.add_paragraph("귀하를 한빛생활체육협회 {{직위}}(으)로 위촉합니다. {{이름}} 님의 활동을 기대합니다.")
    d.add_paragraph("{{수료일}}")
    d.save(path)


def data(out):
    cols = list(ROWS[0].keys())
    with open(out / "members.csv", "w", encoding="utf-8-sig", newline="") as f:
        w = csv.DictWriter(f, fieldnames=cols)
        w.writeheader()
        w.writerows(ROWS)
    with open(out / "members_cp949.csv", "w", encoding="cp949", newline="") as f:
        w = csv.DictWriter(f, fieldnames=cols)
        w.writeheader()
        w.writerows(ROWS)
    try:
        from openpyxl import Workbook
        wb = Workbook()
        ws = wb.active
        ws.append(cols)
        for r in ROWS:
            ws.append([int(r[c]) if c == "금액" else r[c] for c in cols])
        wb.save(out / "members.xlsx")
    except ImportError:
        pass


def main(out_dir):
    out = Path(out_dir)
    out.mkdir(parents=True, exist_ok=True)
    t1(out / "t1_certificate.hwpx")
    t2(out / "t2_notice.hwpx")
    t3(out / "t3_proof.hwp")
    t4(out / "t4_quote.hwpx")
    t5(out / "t5_appoint.hwpx")
    data(out)
    print(json.dumps({"ok": True, "files": sorted(p.name for p in out.iterdir())}, ensure_ascii=False))


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "kform_samples")
