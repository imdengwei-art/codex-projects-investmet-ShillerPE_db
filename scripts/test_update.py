import datetime as dt
import json
import unittest

from update import compare, FILE, HEADER

rows = json.loads(FILE.read_text())["rows"]
now = dt.date.fromisoformat(rows[-1][0])


def run(series, old=rows):
    raw = HEADER + "".join(f"\n{date},,,,,,,,,{pe}" for date, pe in series)
    return compare(raw, old, now)


class Checks(unittest.TestCase):
    def test_replay(self):
        self.assertEqual(run(rows), (rows, []))
        self.assertEqual(run(rows, rows[:-1]), (rows, []))
        prior = rows[:-1] + [[rows[-1][0], rows[-1][1] + .01]]
        self.assertEqual(run(rows, prior), (rows, [rows[-1][0]]))

    def test_reject(self):
        for series in [rows[:-1], rows + rows[-1:], rows[1:],
                       *[rows[:-1] + [[rows[-1][0], v]] for v in ("", "nan", -1, 999, rows[-1][1]*1.2)]]:
            with self.subTest(last=series[-1]), self.assertRaises(ValueError):
                run(series)


class DailyChecks(unittest.TestCase):
    def test_dates_and_values(self):
        import daily
        series = json.loads(daily.FILE.read_text())["rows"]
        end = dt.date.fromisoformat(series[-1][0])
        daily.validate_daily(series, end)
        for invalid in (series[1:], series + series[-1:], series[:-1] + [[series[-1][0], 0]],
                        series[:1] + series[12:]):
            with self.assertRaises(ValueError):
                daily.validate_daily(invalid, end)
