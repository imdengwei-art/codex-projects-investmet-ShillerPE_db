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


class SessionChecks(unittest.TestCase):
    def test_archive_overlap(self):
        import daily
        from copy import deepcopy
        from zoneinfo import ZoneInfo
        # Exercise the join with observed index closes from the public archive.
        dates = ["2026-12-24", "2026-12-28"]
        archive = {"metadata": {"last": dates[0]},
                   "points": [{"date": dates[0], "value": 7430.93017578125}]}
        prices = [7430.93017578125, 7418.97021484375]
        stamps = [dt.datetime.fromisoformat(d).replace(hour=10, tzinfo=ZoneInfo("America/New_York")).timestamp()
                  for d in dates]

        def fetch(urls):
            data = {"meta": {"symbol": "^GSPC", "exchangeTimezoneName": "America/New_York"},
                    "timestamp": stamps, "indicators": {"quote": [{"close": prices}]}}
            return json.dumps({"chart": {"result": [data]}}), urls[0]

        self.assertFalse(daily.complete_sessions(archive, dates[:1], None))
        joined = deepcopy(archive)
        daily.complete_sessions(joined, dates, fetch)
        self.assertEqual(joined["points"][-1], {"date": dates[1], "value": prices[1]})
        with self.assertRaises(ValueError):
            daily.complete_sessions(archive, dates + ["2026-12-29"], fetch)
        prices[0] += 1
        with self.assertRaises(ValueError):
            daily.complete_sessions(archive, dates, fetch)
