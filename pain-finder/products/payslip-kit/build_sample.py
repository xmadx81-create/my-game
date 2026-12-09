"""임금명세서 키트 샘플 시트(xlsx) 생성 — 가상 인물·가상 금액만 사용.

실행: python pain-finder/products/payslip-kit/build_sample.py
구글 드라이브에 올린 뒤 [Google 스프레드시트로 열기] → Apps Script에 Code.gs 붙여넣기.
금액은 예시이며 실제 보험료율·세액과 무관합니다.
"""
from pathlib import Path

from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill

OUT = Path(__file__).with_name("임금명세서_키트_샘플.xlsx")
HEAD = PatternFill("solid", fgColor="1F4E78")


def header(ws, row):
    ws.append(row)
    for c in ws[ws.max_row]:
        c.font = Font(bold=True, color="FFFFFF")
        c.fill = HEAD


wb = Workbook()
s = wb.active
s.title = "설정"
header(s, ["항목", "값", "설명"])
for r in [
    ("회사명", "가상상사", "명세서에 표시"),
    ("귀속연월", "2026-12", "YYYY-MM. 같은 귀속연월·사번은 한 번만 발송"),
    ("지급일", "2026-12-25", "법정 기재사항"),
    ("PDF 폴더", "임금명세서_PDF", "구글 드라이브 폴더 이름(없으면 생성)"),
    ("메일 제목", "[{회사명}] {귀속연월} 임금명세서", "{성명} {귀속연월} {회사명} {사번} 사용 가능"),
    ("메일 본문", "{성명}님, {귀속연월} 임금명세서를 첨부합니다. 문의는 회신 주시기 바랍니다.", ""),
    ("시험 수신 주소", "", "본인 주소. [3. 시험 발송]은 이 주소로만 1통 보냄"),
]:
    s.append(list(r))
s.column_dimensions["A"].width, s.column_dimensions["B"].width, s.column_dimensions["C"].width = 16, 48, 44
for row in s.iter_rows(min_row=2, max_col=2):          # 날짜 자동 변환 방지: 텍스트 서식
    row[1].number_format = "@"

items = [
    # 항목, 구분, 영문, 계산방법(명세서 표시), 검산식(검수용)
    ("기본급", "지급", "Base pay", "", ""),
    ("연장근로수당", "지급", "Overtime pay", "{연장시간}시간 × {통상시급}원 × 1.5", "{연장시간}*{통상시급}*1.5"),
    ("야간근로수당", "지급", "Night work pay", "{야간시간}시간 × {통상시급}원 × 0.5", "{야간시간}*{통상시급}*0.5"),
    ("휴일근로수당", "지급", "Holiday work pay", "{휴일시간}시간 × {통상시급}원 × 1.5", "{휴일시간}*{통상시급}*1.5"),
    ("식대", "지급", "Meal allowance", "", ""),
    ("국민연금", "공제", "National pension", "", ""),
    ("건강보험", "공제", "Health insurance", "", ""),
    ("장기요양보험", "공제", "Long-term care insurance", "", ""),
    ("고용보험", "공제", "Employment insurance", "", ""),
    ("소득세", "공제", "Income tax", "", ""),
    ("지방소득세", "공제", "Local income tax", "", ""),
]
it = wb.create_sheet("항목")
header(it, ["항목", "구분", "영문", "계산방법", "검산식"])
for r in items:
    it.append(list(r))
for col, w in zip("ABCDE", (14, 6, 24, 34, 28)):
    it.column_dimensions[col].width = w

people = [
    # 사번, 성명, 생년월일, 이메일, 언어, 시간(연장, 야간, 휴일), 통상시급, 기본급, 식대, 공제(6)
    ("E001", "홍가상", "1990-01-01", "e001@example.com", "KO", (10, 0, 0), 11962, 2500000, 200000, (112500, 88625, 11480, 22500, 45000, 4500)),
    ("E002", "김가상", "1988-05-17", "e002@example.com", "KO", (0, 4, 8), 12500, 2612500, 200000, (117560, 92610, 12000, 23510, 52000, 5200)),
    ("E003", "Nguyen Van A", "1995-09-30", "e003@example.com", "KO+EN", (16, 6, 0), 10320, 2156880, 200000, (97060, 76460, 9910, 19410, 30000, 3000)),
    ("E004", "이가상", "1993-11-11", "e004@example.com", "KO", (0, 0, 0), 11000, 2299000, 200000, (103460, 81500, 10560, 20690, 38000, 3800)),
    ("E005", "Siti Rahma", "1998-02-14", "e005@example.com", "KO+EN", (12, 0, 4), 10320, 2156880, 200000, (97060, 76460, 9910, 19410, 30000, 3000)),
]
li = wb.create_sheet("명단")
cols = ["사번", "성명", "생년월일", "이메일", "언어", "연장시간", "야간시간", "휴일시간", "통상시급",
        "기본급", "연장근로수당", "야간근로수당", "휴일근로수당", "식대",
        "국민연금", "건강보험", "장기요양보험", "고용보험", "소득세", "지방소득세"]
header(li, cols)
for pid, name, birth, mail, lang, (ot, nt, ht), rate, base, meal, ded in people:
    li.append([pid, name, birth, mail, lang, ot, nt, ht, rate, base,
               round(ot * rate * 1.5), round(nt * rate * 0.5), round(ht * rate * 1.5), meal, *ded])
for row in li.iter_rows(min_row=2, max_col=3):
    row[2].number_format = "@"
for i, c in enumerate(cols, 1):
    li.column_dimensions[li.cell(1, i).column_letter].width = 13 if i != 4 else 20

wb.create_sheet("검수결과").append(["수준", "행", "사번", "성명", "내용"])
wb.create_sheet("발송이력").append(["일시", "귀속연월", "사번", "성명", "수신 주소", "실지급액", "파일", "상태", "비고"])
wb.create_sheet("명세서")
wb.save(OUT)
print("저장:", OUT)
