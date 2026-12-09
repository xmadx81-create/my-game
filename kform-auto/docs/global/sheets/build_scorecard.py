"""국가별 사업성 평가표(xlsx) 생성. 점수 출처: docs/global/research/*.md, 한국은 docs/research/A~C 기반 1차 채점."""
import os
from openpyxl import Workbook
from openpyxl.formatting.rule import CellIsRule
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "국가별_사업성_평가표.xlsx")
HEAD = PatternFill("solid", fgColor="1F4E79"); THIN = Side(style="thin", color="BFBFBF")
BOX = Border(left=THIN, right=THIN, top=THIN, bottom=THIN)
ITEMS = [("사용 필요성", 20), ("반복 빈도", 15), ("불편 수준", 15), ("경쟁 부족·차별화", 20), ("지불 의사", 15), ("기술·라이선스", 10), ("엔진 재사용", 5)]

ROWS = [
    ("대한민국", "K-Form(HWPX 양식 자동 채움)", [14, 11, 9, 10, 9, 7, 5], "docs/research/A~C (2026-12-09)",
     "본 보고서 1차 채점. 한글 내장 메일머지·두킷·크몽 외주와 경쟁, 한글 프로그램 열림 미확인으로 기술 7점"),
    ("일본", "J-Form Lock(이치타로 JTD)", [7, 5, 6, 5, 3, 4, 3], "docs/global/research/B_일본_JTD_시장조사.md",
     "공식 差込印刷 존재, JTD 사양 비공개, 자동 채움 유료 사례 없음"),
    ("스리랑카", "Lanka Form Lock(구형 싱할라·타밀 글꼴)", [11, 7, 7, 6, 3, 7, 4], "docs/global/research/C_스리랑카_구형인코딩_시장조사.md",
     "유니코드 회람은 신규 문서 대상, 서식 유지 DOCX 무료 변환 존재, 유료 사례 없음"),
    ("네팔", "Nepal Form Lock(Preeti)", [9, 7, 8, 5, 2, 9, 4], "docs/global/research/D_네팔_Preeti_시장조사.md",
     "Lipi·merokalam·npttf2utf 무료, BS 날짜 도구 존재, 유료 사례 없음"),
    ("튀르키예", "UYAP UDF 법원 문서 일괄 작성", [16, 13, 9, 6, 7, 7, 4], "docs/global/research/F_튀르키예_UDF_심층조사.md",
     "재조사 71→62(보류). 포털 서명은 UDF만 허용(원문 확인)이나 무료 오픈소스 일괄 생성 도구·무료 비교 도구 존재, 2026-11 법무부 웹 편집기 발표"),
    ("몽골", "키릴·전통 몽골문자 이중 표기", [17, 11, 12, 11, 5, 4, 3], "docs/global/research/E_신규국가_틈새시장_발굴.md",
     "변환이 1:1 아님(정확도 92~94%), 세로쓰기 렌더링 문제"),
    ("대만", "ODF(CNS 15251) 정부 표준", [16, 11, 9, 7, 6, 9, 4], "docs/global/research/E_신규국가_틈새시장_발굴.md",
     "정부 무료 도구(서식 필드 마법사) 존재"),
    ("독일", "XRechnung/ZUGFeRD", [19, 14, 6, 2, 11, 7, 1], "docs/global/research/E_신규국가_틈새시장_발굴.md", "경쟁 과밀(업체 84개 비교)"),
    ("폴란드", "KSeF 전자세금계산서", [19, 14, 7, 2, 10, 7, 1], "docs/global/research/E_신규국가_틈새시장_발굴.md", "은행·회계 SaaS·정부 앱"),
    ("중국", "OFD(GB/T 33190)", [17, 12, 8, 3, 9, 4, 3], "docs/global/research/E_신규국가_틈새시장_발굴.md", "대형 업체·조달 진입장벽"),
]

wb = Workbook(); ws = wb.active; ws.title = "평가표"
ws["A1"] = "국가별 사업성 평가표 (Global Form Lock 변경판, 2026. 12. 9.)"; ws["A1"].font = Font(bold=True, size=13)
ws["A2"] = "판정: 80점 이상 개발 착수 / 65~79 기술 실증·수요 추가 검증 / 50~64 보류 / 50 미만 제외. 근거 없는 항목은 낮게 채점."
heads = ["국가", "상품안"] + [f"{n}({m})" for n, m in ITEMS] + ["합계(100)", "판정", "근거 문서", "비고"]
for c, h in enumerate(heads, 1):
    x = ws.cell(row=4, column=c, value=h); x.font = Font(bold=True, color="FFFFFF"); x.fill = HEAD
    x.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True); x.border = BOX
for r, (country, product, scores, src, note) in enumerate(ROWS, start=5):
    vals = [country, product] + scores
    for c, v in enumerate(vals, 1):
        ws.cell(row=r, column=c, value=v).border = BOX
    ws.cell(row=r, column=10, value=f"=SUM(C{r}:I{r})").border = BOX
    ws.cell(row=r, column=11, value=f'=IF(J{r}>=80,"개발 착수",IF(J{r}>=65,"실증·추가검증",IF(J{r}>=50,"보류","제외")))').border = BOX
    ws.cell(row=r, column=12, value=src).border = BOX
    ws.cell(row=r, column=13, value=note).border = BOX
last = 4 + len(ROWS)
for c in range(3, 10):
    cell = ws.cell(row=last + 1, column=c, value=f"=MAX({ws.cell(row=5, column=c).column_letter}5:{ws.cell(row=5, column=c).column_letter}{last})")
ws.cell(row=last + 1, column=2, value="항목별 최고점")
ws.conditional_formatting.add(f"J5:J{last}", CellIsRule(operator="greaterThanOrEqual", formula=["65"], fill=PatternFill("solid", fgColor="E2EFDA")))
ws.conditional_formatting.add(f"J5:J{last}", CellIsRule(operator="lessThan", formula=["50"], fill=PatternFill("solid", fgColor="FCE4D6")))
widths = [10, 30] + [9] * 7 + [9, 13, 44, 60]
for i, w in enumerate(widths, 1):
    ws.column_dimensions[ws.cell(row=4, column=i).column_letter].width = w
ws.row_dimensions[4].height = 42
ws.freeze_panes = "C5"

ws2 = wb.create_sheet("배점 기준")
for r, (n, m) in enumerate([("평가 항목", "배점")] + ITEMS + [("합계", 100)], 1):
    ws2.cell(row=r, column=1, value=n); ws2.cell(row=r, column=2, value=m)
ws2["A1"].font = ws2["B1"].font = Font(bold=True)
ws2.column_dimensions["A"].width = 22
wb.save(OUT); print("저장:", OUT)
