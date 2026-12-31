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


def complete_sessions(archive, sessions, fetch):
    """Fill an archive lag using the same index, checking the overlap first."""
    from zoneinfo import ZoneInfo

    meta = archive["metadata"]
    last = meta["last"]
    if not sessions or last >= sessions[-1]:
        return False
    if last not in sessions or archive["points"][-1]["date"] != last:
        raise ValueError("归档末日不在近期交易日内")
    zone = ZoneInfo("America/New_York")
    start = dt.datetime.fromisoformat(last).replace(tzinfo=zone)
    stop = dt.datetime.fromisoformat(sessions[-1]).replace(tzinfo=zone) + dt.timedelta(days=1)
    query = f"period1={int(start.timestamp())}&period2={int(stop.timestamp())}&interval=1d"
    try:
        raw, url = fetch([f"https://query{i}.finance.yahoo.com/v8/finance/chart/%5EGSPC?{query}"
                          for i in (1, 2)])
    except RuntimeError:
        raw, url = fetch(["https://fred.stlouisfed.org/graph/fredgraph.csv?id=SP500"])
        records = csv.DictReader(raw.splitlines())
        if records.fieldnames != ["observation_date", "SP500"]:
            raise ValueError("FRED 标普 500 日线字段不匹配")
        points = [(r["observation_date"], float(r["SP500"])) for r in records
                  if last <= r["observation_date"] <= sessions[-1] and r["SP500"] not in ("", ".")]
        days = [d for d, _ in points]
        closes = [v for _, v in points]
    else:
        data = json.loads(raw)["chart"]["result"][0]
        if data["meta"]["symbol"] != "^GSPC" or data["meta"]["exchangeTimezoneName"] != zone.key:
            raise ValueError("增量行情标的或时区不符")
        closes = data["indicators"]["quote"][0]["close"]
        days = [dt.datetime.fromtimestamp(t, zone).date().isoformat() for t in data["timestamp"]]
    if days != sessions[sessions.index(last):] or len(days) != len(closes):
        raise ValueError("日线尚未覆盖目标交易日或存在缺口")
    if not abs(closes[0] - archive["points"][-1]["value"]) <= .01:
        raise ValueError("标普 500 重叠收盘点位不一致")
    archive["points"].extend({"date": day, "value": close}
                             for day, close in zip(days[1:], closes[1:]))
    meta["last"] = days[-1]
    return url
