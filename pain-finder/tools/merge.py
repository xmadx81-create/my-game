"""글로벌 미충족 수요 후보 통합·재채점·선별·관리대장 생성.

사용법:
    python pain-finder/tools/merge.py            # research/*_후보.jsonl → data/ + 엑셀
    python pain-finder/tools/merge.py --check    # 형식 검사만

원칙 (작업지시서 8·9항):
- 조사원이 매긴 점수를 그대로 쓰지 않는다. 근거 수에 따라 상한을 적용한다.
- 근거가 부족한 항목은 높게 주지 않는다. 조정 사유를 모두 기록한다.
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parents[1]
RESEARCH = ROOT / "research"
DATA = ROOT / "data"

# ── [수정 위치] 배점·상한·판정 기준 ─────────────────────────────
MAX = {"need": 20, "repeat": 15, "scarcity": 15, "pay": 20,
       "devcost": 10, "speed": 10, "global": 5, "ops": 5}
LABEL = {"need": "필요성", "repeat": "반복", "scarcity": "희소성", "pay": "지불",
         "devcost": "개발비용", "speed": "출시속도", "global": "글로벌", "ops": "운영"}
NEED_CAP_BY_SOURCES = {1: 8, 2: 14}          # 독립 출처(도메인+스레드) 수 → 필요성 상한
PAY_CAP_NO_EVIDENCE = 8                      # 지불 근거 없음 → 지불 상한
NO_EVIDENCE_WORDS = ("없음", "미확인", "none", "n/a", "unknown", "")
BANDS = [(85, "최우선 개발 검토"), (75, "기술·구매 수요 검증"),
         (60, "보완 조사·후보 유지"), (0, "보류·제외")]
TOP_N = (30, 10, 3)
TOP3_MAX_DEV_DAYS = 7                        # 즉시 개발 검토는 7일 이내만
# ────────────────────────────────────────────────────────────────

REQUIRED = ["id", "branch", "name_ko", "gap_type", "countries", "industry", "pain",
            "evidence", "competitors", "pay_evidence", "core_feature", "mvp_scope",
            "dev_days", "price_hypothesis", "revenue_model", "scores", "risks", "reuse"]


def speed_cap(dev_days) -> int:
    try:
        d = float(dev_days)
    except (TypeError, ValueError):
        return 3
    if d <= 1:
        return 10
    if d <= 3:
        return 8
    if d <= 7:
        return 6
    if d <= 14:
        return 4
    return 2


def source_key(url: str) -> str:
    """같은 사이트의 같은 글은 하나로 센다. 같은 사이트의 다른 글은 따로 센다."""
    try:
        u = urlparse(url.strip())
    except ValueError:
        return url
    host = (u.netloc or "").lower().removeprefix("www.").removeprefix("old.")
    path = re.sub(r"/+$", "", u.path or "")
    return f"{host}{path}" if host else url.strip()


def domain(url: str) -> str:
    try:
        return (urlparse(url.strip()).netloc or "").lower().removeprefix("www.").removeprefix("old.")
    except ValueError:
        return ""


def has_pay_evidence(text) -> bool:
    t = str(text or "").strip().lower()
    return not any(t == w or t.startswith(w + " ") or t.startswith(w + "(") or t.startswith(w + ".")
                   for w in NO_EVIDENCE_WORDS)


def band(total: float) -> str:
    for th, name in BANDS:
        if total >= th:
            return name
    return BANDS[-1][1]


def rescore(c: dict) -> dict:
    raw = {k: c.get("scores", {}).get(k, 0) for k in MAX}
    adj, notes = {}, []
    ev = [e for e in c.get("evidence", []) if isinstance(e, dict) and str(e.get("url", "")).startswith("http")]
    n_src = len({source_key(e["url"]) for e in ev})
    n_dom = len({domain(e["url"]) for e in ev if domain(e["url"])})
    for k, mx in MAX.items():
        try:
            v = float(raw[k])
        except (TypeError, ValueError):
            v = 0.0
        v = max(0.0, min(v, mx))
        cap = mx
        if k == "need" and n_src < 3:
            cap = NEED_CAP_BY_SOURCES.get(n_src, 0)
        if k == "pay" and not has_pay_evidence(c.get("pay_evidence")):
            cap = PAY_CAP_NO_EVIDENCE
        if k == "speed":
            cap = speed_cap(c.get("dev_days"))
        if v > cap:
            notes.append(f"{LABEL[k]} {v:g}→{cap}")
            v = cap
        adj[k] = v
    pay_ok = has_pay_evidence(c.get("pay_evidence"))
    level = "A" if (n_dom >= 3 and pay_ok) else "B" if n_src >= 2 else "C"
    if n_src == 0:
        notes.append("검증 가능한 출처 URL 없음")
    total = sum(adj.values())
    return {"raw_scores": raw, "raw_total": sum(float(raw[k] or 0) for k in MAX),
            "scores_adj": adj, "total_adj": total, "band": band(total),
            "n_sources": n_src, "n_domains": n_dom, "level_adj": level,
            "adjust_notes": "; ".join(notes)}


def load_all() -> tuple[list[dict], list[str]]:
    rows, problems = [], []
    for f in sorted(RESEARCH.glob("*_후보.jsonl")):
        for i, line in enumerate(f.read_text(encoding="utf-8").splitlines(), 1):
            if not line.strip():
                continue
            try:
                c = json.loads(line)
            except json.JSONDecodeError as e:
                problems.append(f"{f.name}:{i} JSON 오류 {e}")
                continue
            miss = [k for k in REQUIRED if k not in c]
            if miss:
                problems.append(f"{f.name}:{i} {c.get('id')} 누락 {miss}")
            c["_file"] = f.name
            rows.append(c)
    seen = {}
    for c in rows:
        cid = c.get("id")
        if cid in seen:
            problems.append(f"중복 id {cid}: {seen[cid]} / {c['_file']}")
        seen[cid] = c["_file"]
    return rows, problems


_OV: dict = {}


def apply_overrides(rows: list[dict]) -> None:
    """data/overrides.json: 통합 검토자가 남기는 수동 조정(중복 병합·점수 정정·3선 확정)."""
    p = DATA / "overrides.json"
    if not p.exists():
        return
    ov = json.loads(p.read_text(encoding="utf-8"))
    _OV.update(ov)
    by_id = {c["id"]: c for c in rows}
    for cid, o in ov.get("merge", {}).items():          # {"B-03": "C-07"} → B-03을 C-07로 흡수
        if cid in by_id and o in by_id:
            by_id[cid]["_merged_into"] = o
            by_id[o].setdefault("evidence", []).extend(by_id[cid].get("evidence", []))
            by_id[o].setdefault("_merged_from", []).append(cid)
    for cid, sc in ov.get("scores", {}).items():        # {"E-02": {"pay": 6, "_why": "..."}}
        if cid in by_id:
            why = sc.pop("_why", "검토자 조정")
            by_id[cid]["scores"].update(sc)
            by_id[cid]["_review_note"] = why
    for cid, why in ov.get("exclude", {}).items():      # {"A-09": "약관 위반 위험"}
        if cid in by_id:
            by_id[cid]["_excluded"] = why


def select(rows: list[dict]) -> None:
    live = [c for c in rows if not c.get("_merged_into") and not c.get("_excluded")]
    live.sort(key=lambda c: (-c["total_adj"], {"A": 0, "B": 1, "C": 2}[c["level_adj"]], c["id"]))
    for rank, c in enumerate(live, 1):
        c["rank"] = rank
    n30, n10, n3 = TOP_N
    top30 = [c for c in live if c["level_adj"] in "AB" and c["total_adj"] >= 50][:n30]
    top10 = [c for c in top30 if c["total_adj"] >= 60][:n10]
    top3 = [c for c in top10 if speed_cap(c.get("dev_days")) >= speed_cap(TOP3_MAX_DEV_DAYS)][:n3]
    picks = _OV.get("pick3", {})
    if picks:                                   # 검토자 확정(사유 필수). 10선 안에서만 허용
        chosen = [c for c in top10 if c["id"] in picks]
        bad = set(picks) - {c["id"] for c in chosen}
        if bad:
            raise SystemExit(f"pick3 대상이 10선 밖입니다: {sorted(bad)}")
        for c in chosen:
            c["_pick_reason"] = picks[c["id"]]
        for c in top10:
            if c not in chosen and c["id"] in _OV.get("not_pick3", {}):
                c["_review_note"] = (c.get("_review_note", "") + " / 3선 제외: " + _OV["not_pick3"][c["id"]]).strip(" /")
        top3 = chosen
    for c in rows:
        c["sel"] = ("3" if c in top3 else "10" if c in top10 else "30" if c in top30 else "")


def write_outputs(rows: list[dict]) -> Path:
    DATA.mkdir(exist_ok=True)
    out = DATA / "candidates_merged.json"
    clean = [{k: v for k, v in c.items()} for c in rows]
    out.write_text(json.dumps(clean, ensure_ascii=False, indent=1), encoding="utf-8")
    return out


def write_xlsx(rows: list[dict], portfolio: list[dict], path: Path) -> None:
    from openpyxl import Workbook
    from openpyxl.styles import Alignment, Font, PatternFill
    from openpyxl.utils import get_column_letter
    from openpyxl.worksheet.table import Table, TableStyleInfo

    wb = Workbook()
    head_font = Font(bold=True, color="FFFFFF")
    head_fill = PatternFill("solid", fgColor="1F4E78")

    def sheet(ws, headers, data, widths, name):
        ws.append(headers)
        for r in data:
            ws.append(r)
        for i, w in enumerate(widths, 1):
            ws.column_dimensions[get_column_letter(i)].width = w
        for cell in ws[1]:
            cell.font, cell.fill = head_font, head_fill
            cell.alignment = Alignment(wrap_text=True, vertical="center")
        ws.freeze_panes = "C2"
        if data:
            ref = f"A1:{get_column_letter(len(headers))}{len(data) + 1}"
            t = Table(displayName=name, ref=ref)
            t.tableStyleInfo = TableStyleInfo(name="TableStyleLight9", showRowStripes=True)
            ws.add_table(t)

    keys = list(MAX)
    # 1. 후보 목록 (합계·판정은 수식)
    ws = wb.active
    ws.title = "후보목록"
    hdr = (["순위", "ID", "상품 가칭", "가지", "빈틈 유형", "국가", "산업"]
           + [f"{LABEL[k]}({MAX[k]})" for k in keys]
           + ["합계", "판정", "근거수준", "출처 수", "선별", "개발일수", "가격 가설", "수익모델",
              "재사용 자산", "조사원 원점수", "조정 사유", "상태"])
    data = []
    first_score_col = 8
    for c in sorted(rows, key=lambda c: (c.get("rank") or 9999, c["id"])):
        r = len(data) + 2
        s_from = get_column_letter(first_score_col)
        s_to = get_column_letter(first_score_col + len(keys) - 1)
        tot_col = get_column_letter(first_score_col + len(keys))
        status = ("병합→" + c["_merged_into"]) if c.get("_merged_into") else (
            "제외: " + c["_excluded"]) if c.get("_excluded") else "유효"
        data.append([c.get("rank") or "", c["id"], c.get("name_ko", ""), c.get("branch", ""),
                     ",".join(c.get("gap_type", []) or []), ",".join(c.get("countries", []) or []),
                     c.get("industry", "")]
                    + [c["scores_adj"][k] for k in keys]
                    + [f"=SUM({s_from}{r}:{s_to}{r})",
                       f'=IF({tot_col}{r}>=85,"최우선 개발 검토",IF({tot_col}{r}>=75,"기술·구매 수요 검증",'
                       f'IF({tot_col}{r}>=60,"보완 조사·후보 유지","보류·제외")))',
                       c["level_adj"], c["n_sources"], c.get("sel", ""), c.get("dev_days", ""),
                       c.get("price_hypothesis", ""), c.get("revenue_model", ""), c.get("reuse", ""),
                       c["raw_total"], " / ".join(x for x in (c.get("adjust_notes", ""), c.get("_review_note", ""),
                                                ("3선 사유: " + c["_pick_reason"]) if c.get("_pick_reason") else "") if x),
                       status])
    sheet(ws, hdr, data, [5, 7, 30, 5, 8, 10, 14] + [7] * len(keys) + [6, 16, 6, 6, 5, 6, 20, 16, 22, 8, 30, 12], "후보")

    # 2. 근거자료
    ws2 = wb.create_sheet("근거자료")
    ev_rows = []
    for c in rows:
        for e in c.get("evidence", []) or []:
            if isinstance(e, dict):
                ev_rows.append([c["id"], e.get("type", ""), e.get("posted", ""), e.get("checked", ""),
                                e.get("summary", ""), e.get("url", "")])
    sheet(ws2, ["ID", "출처 유형", "작성 시점", "확인일", "요약", "URL"], ev_rows, [7, 10, 10, 11, 60, 50], "근거")

    # 3. 경쟁비교
    ws3 = wb.create_sheet("경쟁비교")
    co_rows = []
    for c in rows:
        for e in c.get("competitors", []) or []:
            if isinstance(e, dict):
                co_rows.append([c["id"], c.get("name_ko", ""), e.get("name", ""), e.get("price", ""),
                                e.get("limits", ""), e.get("url", "")])
    sheet(ws3, ["ID", "후보", "경쟁 상품", "가격", "한계", "URL"], co_rows, [7, 26, 22, 16, 50, 40], "경쟁")

    # 4. 국가·산업 분석 (수식)
    ws4 = wb.create_sheet("국가산업분석")
    n = len(data) + 1
    countries = sorted({x for c in rows for x in (c.get("countries") or [])})
    inds = sorted({c.get("industry", "") for c in rows if c.get("industry")})
    ws4.append(["구분", "값", "후보 수", "평균 점수"])
    for x in countries:
        r = ws4.max_row + 1
        ws4.append(["국가", x, f'=COUNTIF(후보목록!F2:F{n},"*"&B{r}&"*")',
                    f'=IFERROR(AVERAGEIF(후보목록!F2:F{n},"*"&B{r}&"*",후보목록!P2:P{n}),"")'])
    for x in inds:
        r = ws4.max_row + 1
        ws4.append(["산업", x, f'=COUNTIF(후보목록!G2:G{n},B{r})',
                    f'=IFERROR(AVERAGEIF(후보목록!G2:G{n},B{r},후보목록!P2:P{n}),"")'])
    for col, w in zip("ABCD", (8, 28, 9, 10)):
        ws4.column_dimensions[col].width = w

    # 5. 포트폴리오 관리대장
    ws5 = wb.create_sheet("포트폴리오관리대장")
    p_hdr = ["구분", "상품", "상태", "판매 채널", "가격", "누적 주문", "누적 매출(원)", "다음 조치", "근거·비고"]
    sheet(ws5, p_hdr, [[p.get(k, "") for k in ("kind", "name", "status", "channel", "price", "orders",
                                                 "revenue", "next", "note")] for p in portfolio],
          [10, 30, 14, 18, 14, 8, 12, 36, 36], "포트폴리오")
    wb.save(path)


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--check", action="store_true")
    args = ap.parse_args()
    rows, problems = load_all()
    for p in problems:
        print("[형식]", p)
    if args.check:
        print(f"후보 {len(rows)}개, 문제 {len(problems)}건")
        return 1 if problems else 0
    apply_overrides(rows)
    for c in rows:
        c.update(rescore(c))
    select(rows)
    write_outputs(rows)
    pf = json.loads((DATA / "portfolio.json").read_text(encoding="utf-8")) if (DATA / "portfolio.json").exists() else []
    xlsx = DATA / "글로벌_미충족수요_후보_관리대장.xlsx"
    write_xlsx(rows, pf, xlsx)
    live = [c for c in rows if not c.get("_merged_into") and not c.get("_excluded")]
    print(f"후보 {len(rows)}개(유효 {len(live)}) · 30선 {sum(c['sel'] != '' for c in rows)} · "
          f"10선 {sum(c['sel'] in ('10', '3') for c in rows)} · 3선 {sum(c['sel'] == '3' for c in rows)}")
    for c in sorted(live, key=lambda c: c["rank"])[:15]:
        print(f"{c['rank']:>3} {c['id']:<8} {c['total_adj']:>5.1f} (원 {c['raw_total']:>5.1f}) "
              f"{c['level_adj']} {c.get('sel', ''):>2} {c.get('name_ko', '')[:40]}")
    print("→", xlsx)
    return 0


if __name__ == "__main__":
    sys.exit(main())
