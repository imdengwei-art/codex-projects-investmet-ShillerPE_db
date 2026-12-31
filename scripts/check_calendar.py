import datetime as dt
import unittest

from market_day import check


class MarketDayTest(unittest.TestCase):
    def test_beijing_yesterday(self):
        for day, expected in [
            ("2026-12-30", True), ("2026-12-26", False), ("2026-12-27", False),
            ("2026-12-24", True), ("2026-12-25", False), ("2027-01-01", False),
            ("2026-04-03", False), ("2026-07-03", False), ("2025-01-09", False),
            ("2026-03-09", True), ("2026-11-02", True),
        ]:
            with self.subTest(day=day):
                date = dt.date.fromisoformat(day)
                now = dt.datetime.combine(date + dt.timedelta(days=1), dt.time(1), dt.timezone.utc)
                self.assertEqual(check(now), (date, expected))
                self.assertEqual(check(now - dt.timedelta(hours=2)), (date, expected))


if __name__ == "__main__":
    unittest.main()
