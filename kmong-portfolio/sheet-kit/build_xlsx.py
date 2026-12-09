"""견적서 자동 발행 샘플 시트(xlsx)를 만든다. 구글시트로 가져와 Code.gs와 함께 사용.

실행: python3 build_xlsx.py  → 견적서_자동발행_샘플.xlsx
모든 데이터는 가상의 예시 데이터임.
"""
import datetime as dt
from pathlib import Path

from openpyxl import Workbook
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.worksheet.datavalidation import DataValidation

OUT = Path(__file__).with_name("견적서_자동발행_샘플.xlsx")
GREEN = "157A4A"
HEAD_FILL = PatternFill("solid", fgColor="EAF5EF")
INPUT_FILL = PatternFill("solid", fgColor="FFF8E1")   # 사용자 입력 칸(노란색)
thin = Side(style="thin", color="C9D1D8")
BOX = Border(left=thin, right=thin, top=thin, bottom=thin)
WON = '#,##0'

ITEMS = [  # 품목, 규격, 단위, 단가
    ("A4 복사용지 80g", "2,500매", "박스", 25000),
    ("토너 카트리지(검정)", "표준용량", "개", 68000),
    ("사무용 의자", "메쉬형", "개", 145000),
    ("화이트보드 1200×900", "자석식", "개", 89000),
    ("볼펜(흑색)", "0.7mm", "다스", 6000),
    ("클립보드", "A4", "개", 3500),
    ("파일 박스", "A4 10cm", "개", 4500),
    ("멀티탭", "6구 3m", "개", 18000),
    ("모니터 받침대", "원목", "개", 32000),
    ("문서 파쇄기", "개인용", "대", 159000),
]
CLIENTS = [  # 거래처, 담당자, 이메일, 연락처 (가상)
    ("가람상사", "김가람", "garam@example.com", "02-111-2222"),
    ("나래유통", "이나래", "narae@example.com", "031-222-3333"),
    ("다솜기획", "박다솜", "dasom@example.com", "041-333-4444"),
    ("라온테크", "최라온", "raon@example.com", "042-444-5555"),
]
SAMPLE_LINES = [("A4 복사용지 80g", 10), ("토너 카트리지(검정)", 3), ("사무용 의자", 2), ("화이트보드 1200×900", 1)]
FIRST, LAST = 10, 21


def header(ws, row, values, widths=None):
    for i, v in enumerate(values, 1):
        c = ws.cell(row=row, column=i, value=v)
        c.font = Font(bold=True)
        c.fill = HEAD_FILL
        c.border = BOX
        c.alignment = Alignment(horizontal="center", vertical="center")
    if widths:
        for i, w in enumerate(widths, 1):
            ws.column_dimensions[chr(64 + i)].width = w


def build():
    wb = Workbook()

    # ---------------- 견적서 ----------------
    q = wb.active
    q.title = "견적서"
    for col, w in zip("ABCDEF", (8, 26, 12, 8, 12, 14)):
        q.column_dimensions[col].width = w
    q.merge_cells("A1:F1")
    q["A1"] = "견   적   서"
    q["A1"].font = Font(size=20, bold=True)
    q["A1"].alignment = Alignment(horizontal="center", vertical="center")
    q.row_dimensions[1].height = 40

    labels = {"A3": "견적번호", "A4": "작성일자", "A5": "수신", "E3": "공급자", "E4": "사업자번호", "E5": "연락처"}
    for ref, v in labels.items():
        q[ref] = v
        q[ref].font = Font(bold=True)
    q["B3"] = "Q-20261209-01"
    q["B4"] = dt.date(2026, 12, 9)
    q["B4"].number_format = "yyyy. m. d."
    q["B5"] = "가람상사"
    q["B5"].fill = INPUT_FILL
    q["C5"] = "귀하"
    q["F3"] = "=설정!B2"
    q["F4"] = "=설정!B3"
    q["F5"] = "=설정!B6"

    q.merge_cells("A7:D7")
    q["A7"] = '=IFERROR(KOREAN_AMOUNT(F24),"(앱스 스크립트 설치 후 한글 금액 표시)")'
    q["A7"].font = Font(size=13, bold=True, color=GREEN)
    q.merge_cells("E7:F7")
    q["E7"] = "=F24"
    q["E7"].number_format = '"(₩"#,##0")"'
    q["E7"].font = Font(size=13, bold=True)
    q["E7"].alignment = Alignment(horizontal="right")
    q.row_dimensions[7].height = 26

    header(q, 9, ["번호", "품목", "규격", "수량", "단가", "금액"])
    for r in range(FIRST, LAST + 1):
        q[f"A{r}"] = f'=IF(B{r}="","",ROW()-{FIRST - 1})'
        q[f"C{r}"] = f'=IF(B{r}="","",IFERROR(VLOOKUP(B{r},품목!$A$2:$D$200,2,FALSE),""))'
        q[f"E{r}"] = f'=IF(B{r}="","",IFERROR(VLOOKUP(B{r},품목!$A$2:$D$200,4,FALSE),""))'
        q[f"F{r}"] = f'=IF(OR(B{r}="",D{r}=""),"",D{r}*E{r})'
        for col in "ABCDEF":
            q[f"{col}{r}"].border = BOX
        q[f"B{r}"].fill = INPUT_FILL
        q[f"D{r}"].fill = INPUT_FILL
        q[f"E{r}"].number_format = WON
        q[f"F{r}"].number_format = WON
        q[f"A{r}"].alignment = Alignment(horizontal="center")
    for i, (name, qty) in enumerate(SAMPLE_LINES):
        q[f"B{FIRST + i}"] = name
        q[f"D{FIRST + i}"] = qty

    totals = [(22, "공급가액", f"=SUM(F{FIRST}:F{LAST})"),
              (23, "세액(10%)", '=IF(설정!$B$7="반올림",ROUND(F22*0.1,0),ROUNDDOWN(F22*0.1,0))'),
              (24, "합계금액", "=F22+F23")]
    for r, label, f in totals:
        q.merge_cells(f"A{r}:E{r}")
        q[f"A{r}"] = label
        q[f"A{r}"].font = Font(bold=True)
        q[f"F{r}"] = f
        q[f"F{r}"].number_format = WON
        q[f"F{r}"].font = Font(bold=True)
        for col in "ABCDEF":
            q[f"{col}{r}"].border = BOX
            q[f"{col}{r}"].fill = PatternFill("solid", fgColor="F3F7F5")
    q["A26"] = "비고"
    q["A26"].font = Font(bold=True)
    q.merge_cells("B26:F26")
    q["B26"] = "견적 유효기간: 작성일로부터 30일"
    q["A28"] = "※ 노란 칸만 입력하세요. 나머지는 자동 계산됩니다."
    q["A28"].font = Font(size=9, color="8A96A3")

    dv_item = DataValidation(type="list", formula1="=품목!$A$2:$A$200", allow_blank=True)
    dv_item.add(f"B{FIRST}:B{LAST}")
    dv_client = DataValidation(type="list", formula1="=거래처!$A$2:$A$200", allow_blank=True)
    dv_client.add("B5")
    q.add_data_validation(dv_item)
    q.add_data_validation(dv_client)
    q.print_area = "A1:F26"

    # ---------------- 품목 ----------------
    p = wb.create_sheet("품목")
    header(p, 1, ["품목", "규격", "단위", "단가"], (26, 14, 8, 12))
    for i, row in enumerate(ITEMS, 2):
        for j, v in enumerate(row, 1):
            p.cell(row=i, column=j, value=v)
        p.cell(row=i, column=4).number_format = WON

    # ---------------- 거래처 ----------------
    c = wb.create_sheet("거래처")
    header(c, 1, ["거래처", "담당자", "이메일", "연락처"], (16, 10, 24, 16))
    for i, row in enumerate(CLIENTS, 2):
        for j, v in enumerate(row, 1):
            c.cell(row=i, column=j, value=v)

    # ---------------- 설정 ----------------
    s = wb.create_sheet("설정")
    s.column_dimensions["A"].width = 20
    s.column_dimensions["B"].width = 30
    settings = [("회사명", "샘플컴퍼니"), ("사업자등록번호", "123-45-00003"), ("대표자", "홍길동"),
                ("주소", "서울특별시 ○○구 ○○로 1"), ("연락처", "02-000-0000"),
                ("세액 처리(절사/반올림)", "절사"), ("견적번호 접두어", "Q"), ("PDF 저장 폴더", "견적서_PDF")]
    header(s, 1, ["항목", "값"])
    for i, (k, v) in enumerate(settings, 2):
        s.cell(row=i, column=1, value=k).font = Font(bold=True)
        s.cell(row=i, column=2, value=v).fill = INPUT_FILL
    dv_round = DataValidation(type="list", formula1='"절사,반올림"', allow_blank=False)
    dv_round.add("B7")
    s.add_data_validation(dv_round)
    s["A11"] = "※ 예시 값입니다. 실제 회사 정보로 바꿔 쓰세요."
    s["A11"].font = Font(size=9, color="8A96A3")

    # ---------------- 발행이력 ----------------
    h = wb.create_sheet("발행이력")
    header(h, 1, ["견적번호", "작성일자", "거래처", "공급가액", "세액", "합계", "PDF 링크", "발행 시각"],
           (16, 12, 14, 12, 10, 12, 30, 18))

    wb.save(OUT)
    print("saved", OUT)


if __name__ == "__main__":
    build()
