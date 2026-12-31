"""Derive daily CAPE estimates using the monthly implied earnings denominator."""
import csv
import datetime as dt
import json
from pathlib import Path

FILE = Path("src/daily.json")
BASE = "imdengwei-art/codex-projects-investment-drawdown_db"
URLS = [
    f"https://raw.githubusercontent.com/{BASE}/gh-pages/data/history/sp500.json",
    f"https://api.github.com/repos/{BASE}/contents/data/history/sp500.json?ref=gh-pages",
]


def validate_daily(rows, today):
    if not rows or rows[0][0] != "1990-01-02":
        raise ValueError("日度历史起点错误")
    previous = None
    for stamp, pe in rows:
        day = dt.date.fromisoformat(stamp)
        if day > today or day.weekday() >= 5 or not 1 <= pe <= 100:
            raise ValueError(f"{stamp} 日度日期或倍数异常")
        if previous and (not 1 <= (day - previous).days <= 7 or abs(pe / last - 1) > .25):
            raise ValueError(f"{stamp} 日度重复、缺口或涨跌异常")
        previous, last = day, pe


def estimate(raw, archive, now, old):
    meta = archive["metadata"]
    src = meta["source"]
    if (archive["asset_id"], meta["status"], meta["price_basis"], src["symbol"], src["scale"]) != (
            "sp500", "available", "daily_close", "^GSPC", 1):
        raise ValueError("日度标的或口径不一致")
    denominators = {r["Date"][:7]: float(r["SP500"]) / float(r["PE10"])
                    for r in csv.DictReader(raw.splitlines()) if r["Date"] >= "1990"}
    latest = max(denominators)
    rows = []
    for p in archive["points"]:
        day = p["date"]
        if day >= "1990-01-01":
            base = denominators[min(day[:7], latest)]
            rows.append([day, round(p["value"] / base, 2)])
    validate_daily(rows, now.date())
    if rows[-1][0] != meta["last"] or (now.date() - dt.date.fromisoformat(meta["last"])).days > 14:
        raise ValueError("日度行情缺失或滞后超过 14 天")
    values = dict(rows)
    changed = 0
    for date, pe in old:
        if date not in values or abs(values[date] / pe - 1) > .10:
            raise ValueError(f"{date} 日度历史丢失或修订超过 10%")
        changed += values[date] != pe
    if changed > 1500:
        raise ValueError("日度批量修订需人工核对")
    return rows, changed
