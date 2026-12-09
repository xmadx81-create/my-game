"""examples/사용예시.xlsx 생성 스크립트.

구글 드라이브에 올려 구글시트로 열고 Apps Script를 붙여넣으면 함수 결과가 표시됩니다.
(엑셀에서는 사용자 함수가 없어 #NAME? 으로 보입니다.)
실행: python3 examples/build_example.py
"""

import os

from openpyxl import Workbook
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "사용예시.xlsx")

HEAD = PatternFill("solid", fgColor="157A4A")
INPUT = PatternFill("solid", fgColor="FFF6CC")
THIN = Side(style="thin", color="C8C8C8")
BOX = Border(left=THIN, right=THIN, top=THIN, bottom=THIN)


def header(ws, row, titles, widths):
    for i, (t, w) in enumerate(zip(titles, widths), start=1):
        c = ws.cell(row=row, column=i, value=t)
        c.font = Font(bold=True, color="FFFFFF")
        c.fill = HEAD
        c.alignment = Alignment(horizontal="center")
        c.border = BOX
        ws.column_dimensions[c.column_letter].width = w


def body(ws, start, rows, input_cols=(1,)):
    for r, values in enumerate(rows, start=start):
        for col, v in enumerate(values, start=1):
            c = ws.cell(row=r, column=col, value=v)
            c.border = BOX
            if col in input_cols:
                c.fill = INPUT


wb = Workbook()

ws = wb.active
ws.title = "금액"
ws["A1"] = "노란 칸의 금액을 바꿔 보세요."
header(ws, 3, ["금액", "견적서 형식", "공문 형식", "한글만"], [16, 44, 48, 36])
amounts = [916300, 113560, 1000000, 25000, 0]
body(
    ws,
    4,
    [[a, f'=KOREAN_AMOUNT(A{r})', f'=KOREAN_AMOUNT(A{r},"공문")', f'=KOREAN_AMOUNT(A{r},"한글")'] for r, a in enumerate(amounts, start=4)],
)
for r in range(4, 4 + len(amounts)):
    ws.cell(row=r, column=1).number_format = "#,##0"

ws = wb.create_sheet("부가세")
ws["A1"] = "공급가액에서 세액, 또는 합계에서 공급가액을 계산합니다."
header(ws, 3, ["공급가액", "세액(절사)", "세액(반올림)", "합계"], [16, 16, 16, 16])
supplies = [833000, 12345, 99999]
body(ws, 4, [[s, f"=VAT(A{r})", f'=VAT(A{r},"반올림")', f"=A{r}+B{r}"] for r, s in enumerate(supplies, start=4)])
header(ws, 9, ["합계(부가세 포함)", "공급가액", "세액", "확인"], [16, 16, 16, 16])
totals = [916300, 10000, 55000]
body(
    ws,
    10,
    [[t, f"=SUPPLY_FROM_TOTAL(A{r})", f"=A{r}-B{r}", f'=IF(B{r}+C{r}=A{r},"일치","확인 필요")'] for r, t in enumerate(totals, start=10)],
)
for row in ws.iter_rows(min_row=4, max_row=12, max_col=4):
    for c in row:
        c.number_format = "#,##0"

ws = wb.create_sheet("날짜")
ws["A1"] = "날짜를 공문서 표기로 바꿉니다."
header(ws, 3, ["입력", "공문 표기", "요일 포함"], [18, 18, 20])
dates = ["2026-12-09", "2027-01-05", "20270301", "2027년 3월 2일"]
body(ws, 4, [[d, f"=OFFICIAL_DATE(A{r})", f"=OFFICIAL_DATE(A{r},TRUE)"] for r, d in enumerate(dates, start=4)])

ws = wb.create_sheet("사업자번호")
ws["A1"] = "가상의 번호입니다. 검증번호(마지막 자리)만 확인하며 실제 등록 여부는 확인하지 않습니다."
header(ws, 3, ["입력", "정리", "검증"], [18, 18, 10])
biznos = ["1234500003", "123-45-00004", "123 45 00003", "12345"]
body(ws, 4, [[b, f"=BIZNO_FORMAT(A{r})", f"=BIZNO_CHECK(A{r})"] for r, b in enumerate(biznos, start=4)])

ws = wb.create_sheet("범위 한 번에")
ws["A1"] = "B4 칸 하나에만 수식을 넣으면 아래로 모두 채워집니다."
header(ws, 3, ["금액", "한글 금액(B4에만 수식)"], [16, 44])
body(ws, 4, [[a, None] for a in [10000, 20000, 30000, 45000, 120000]])
ws["B4"] = "=KOREAN_AMOUNT(A4:A8)"

for sh in wb.worksheets:
    sh["A1"].font = Font(bold=True, color="157A4A")

wb.save(OUT)
print("저장:", OUT)
