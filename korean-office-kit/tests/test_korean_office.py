"""검증 테스트: 파이썬 판 단위 테스트 + Apps Script 판과의 결과 일치(node 필요).

실행:  python3 tests/test_korean_office.py
"""

import datetime as dt
import json
import os
import random
import shutil
import subprocess
import sys
import unittest

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, os.path.join(ROOT, "python"))

import korean_office as ko  # noqa: E402

GS_PATH = os.path.join(ROOT, "apps-script", "KoreanOffice.gs")


def make_bizno(first9: str) -> str:
    """앞 9자리로 검증번호를 계산해 10자리 번호를 만듭니다(테스트용 가상 번호)."""
    w = [1, 3, 7, 1, 3, 7, 1, 3, 5]
    s = sum(int(first9[i]) * w[i] for i in range(9)) + int(first9[8]) * 5 // 10
    return first9 + str((10 - s % 10) % 10)


class UnitTests(unittest.TestCase):
    def test_korean_amount(self):
        cases = {
            0: "일금 영원정",
            10: "일금 일십원정",
            110: "일금 일백일십원정",
            10000: "일금 일만원정",
            100000000: "일금 일억원정",
            100010000: "일금 일억일만원정",
            916300: "일금 구십일만육천삼백원정",
            113560: "일금 일십일만삼천오백육십원정",
        }
        for n, want in cases.items():
            self.assertEqual(ko.korean_amount(n), want, n)
        self.assertEqual(ko.korean_amount("916,300원"), "일금 구십일만육천삼백원정")
        self.assertEqual(ko.korean_amount(113560, "공문"), "금113,560원(금일십일만삼천오백육십원)")
        self.assertEqual(ko.korean_amount(916300, "한글"), "구십일만육천삼백")
        self.assertEqual(ko.korean_amount(""), "")
        with self.assertRaises(ValueError):
            ko.korean_amount(-1)
        with self.assertRaises(ValueError):
            ko.korean_amount(2**53)

    def test_official_date(self):
        self.assertEqual(ko.official_date("2026-12-09"), "2026. 12. 9.")
        self.assertEqual(ko.official_date("20270105", True), "2027. 1. 5.(화)")
        self.assertEqual(ko.official_date("2026년 3월 1일", True), "2026. 3. 1.(일)")
        self.assertEqual(ko.official_date(dt.date(2026, 12, 9), True), "2026. 12. 9.(수)")
        self.assertEqual(ko.official_date("2026-02-30"), "")
        self.assertEqual(ko.official_date("아무거나"), "")

    def test_vat(self):
        self.assertEqual(ko.vat(833000), 83300)
        self.assertEqual(ko.vat(12345), 1234)
        self.assertEqual(ko.vat(12345, "반올림"), 1235)
        self.assertEqual(ko.vat(12341, "올림"), 1235)
        self.assertEqual(ko.vat(12340, "올림"), 1234)
        self.assertEqual(ko.supply_from_total(916300), 833000)
        self.assertEqual(ko.supply_from_total(10000), 9091)
        self.assertEqual(ko.supply_from_total(10000, "절사"), 9090)

    def test_bizno(self):
        valid = make_bizno("123450000")
        self.assertTrue(ko.bizno_check(valid))
        self.assertTrue(ko.bizno_check(ko.bizno_format(valid)))
        wrong = valid[:9] + str((int(valid[9]) + 1) % 10)
        self.assertFalse(ko.bizno_check(wrong))
        self.assertFalse(ko.bizno_check("123-45-678"))
        self.assertEqual(ko.bizno_format("1234567890"), "123-45-67890")
        self.assertEqual(ko.bizno_format("12-34"), "12-34")


NODE_RUNNER = r"""
const fs = require('fs'), vm = require('vm');
const ctx = {}; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(process.argv[process.argv.length - 1], 'utf8'), ctx);
const cases = JSON.parse(fs.readFileSync(0, 'utf8'));
const out = cases.map(([fn, args]) => {
  try { return ctx[fn].apply(null, args); } catch (e) { return 'ERROR:' + e.message; }
});
process.stdout.write(JSON.stringify(out));
"""


@unittest.skipUnless(shutil.which("node"), "node가 없어 Apps Script 일치 검사를 건너뜁니다")
class ParityTests(unittest.TestCase):
    """같은 입력에 대해 Apps Script 판과 파이썬 판의 결과가 같은지 확인합니다."""

    def test_parity(self):
        rnd = random.Random(20261209)
        cases, expected = [], []

        nums = list(range(0, 1200)) + [rnd.randrange(0, 2**53) for _ in range(800)]
        nums += [10**k for k in range(16)] + [10**k + 1 for k in range(16)] + [2**53 - 1]
        for n in nums:
            for style in ("견적서", "공문", "한글"):
                cases.append(("KOREAN_AMOUNT", [n, style]))
                expected.append(ko.korean_amount(n, style))

        money = list(range(0, 3000)) + [rnd.randrange(0, 10**9) for _ in range(1500)]
        for n in money:
            for mode in ("절사", "반올림", "올림"):
                cases.append(("VAT", [n, mode]))
                expected.append(ko.vat(n, mode))
                cases.append(("SUPPLY_FROM_TOTAL", [n, mode]))
                expected.append(ko.supply_from_total(n, mode))

        day = dt.date(2020, 1, 1)
        for _ in range(3000):
            s = day.strftime("%Y-%m-%d")
            cases.append(("OFFICIAL_DATE", [s, True]))
            expected.append(ko.official_date(s, True))
            day += dt.timedelta(days=1)

        for _ in range(2000):
            b = "".join(rnd.choice("0123456789") for _ in range(10))
            cases.append(("BIZNO_CHECK", [b]))
            expected.append(ko.bizno_check(b))
            cases.append(("BIZNO_FORMAT", [b]))
            expected.append(ko.bizno_format(b))

        res = subprocess.run(
            ["node", "-e", NODE_RUNNER, GS_PATH],
            input=json.dumps(cases),
            capture_output=True,
            text=True,
            check=True,
        )
        got = json.loads(res.stdout)
        mismatches = [(c, e, g) for c, e, g in zip(cases, expected, got) if e != g]
        print(f"\n  일치 검사 {len(cases):,}건, 불일치 {len(mismatches)}건")
        self.assertEqual(mismatches[:5], [])

    def test_range_input(self):
        """구글시트에서 범위를 넘기면 2차원 배열로 결과가 나와야 합니다."""
        res = subprocess.run(
            ["node", "-e", NODE_RUNNER, GS_PATH],
            input=json.dumps([["KOREAN_AMOUNT", [[[1000], [""], [20000]]]], ["VAT", [[[100, 200]]]]]),
            capture_output=True,
            text=True,
            check=True,
        )
        got = json.loads(res.stdout)
        self.assertEqual(got[0], [["일금 일천원정"], [""], ["일금 이만원정"]])
        self.assertEqual(got[1], [[10, 20]])


if __name__ == "__main__":
    unittest.main(verbosity=2)
