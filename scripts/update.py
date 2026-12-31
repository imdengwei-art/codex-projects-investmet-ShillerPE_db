"""Validate the Shiller monthly PE10 series before replacing the snapshot."""
import daily
import csv
import datetime as dt
import io
import json
import os
from pathlib import Path
import subprocess
import sys

FILE = Path("src/cape.json")
HEADER = "Date,SP500,Dividend,Earnings,Consumer Price Index,Long Interest Rate,Real Price,Real Dividend,Real Earnings,PE10"
URLS = [
    "https://raw.githubusercontent.com/datasets/s-and-p-500/main/data/data.csv",
    "https://api.github.com/repos/datasets/s-and-p-500/contents/data/data.csv?ref=main",
]


def fetch(urls=URLS):
    for url in urls:
        headers = ["-H", "Accept: application/vnd.github.raw+json"] if url.startswith("https://api.github.com/") else []
        response = subprocess.run([
            "curl", "-fsS", "--retry", "2", "--retry-all-errors", "--max-time", "30",
            "-A", "Mozilla/5.0", *headers, url
        ], capture_output=True, text=True)
        if not response.returncode:
            return response.stdout, url
        print(f"::warning::下载失败 {url.split('/')[2]} curl {response.returncode}")
    raise RuntimeError("主备通道均无法获取数据")


def validate(rows, now):
    previous = None
    for index, (date, value) in enumerate(rows):
        expected = f"{1881 + index // 12}-{index % 12 + 1:02}-01"
        if date != expected:
            raise ValueError(f"月份重复或缺失，预期 {expected}")
        historic_jump = (date, previous, value) == ("1932-08-01", 5.84, 8.83)
        if not 1 <= value <= 100 or (previous and not historic_jump and not .5 <= value / previous <= 1.5):
            raise ValueError(f"{date} 倍数或月变动异常")
        previous = value
    if len(rows) < 1428 or rows[1427] != ["1999-12-01", 44.2]:
        raise ValueError("历史标的或单位基准不符")
    return (now.year - 1881) * 12 + now.month - len(rows)


def compare(raw, old, now):
    header, *body = raw.strip().splitlines()
    if header != HEADER:
        raise ValueError("标的或字段变更")
    rows = []
    for row in csv.reader(io.StringIO("\n".join(body))):
        if len(row) != 10:
            raise ValueError("CSV 列数异常")
        if row[0] >= "1881-01-01":
            if not row[-1]:
                raise ValueError(f"{row[0]} 缺失 PE10")
            rows.append([row[0], float(row[-1])])
    if not 0 <= validate(rows, now) <= 2:
        raise ValueError("月份超前或滞后超过两个月")
    validate(old, now)
    if len(rows) < len(old):
        raise ValueError("历史截断")
    changes = []
    for (date, value), (_, incoming) in zip(old, rows):
        if value != incoming:
            if abs(incoming / value - 1) > .1:
                raise ValueError(f"{date} 修订超过 10%")
            changes.append(date)
    if len(changes) > 60:
        raise ValueError("大批量历史修订需人工确认")
    return rows, changes


def report(message):
    print(message)
    if "GITHUB_STEP_SUMMARY" in os.environ:
        with open(os.environ["GITHUB_STEP_SUMMARY"], "a") as out:
            print(message, file=out)


def main():
    now = dt.datetime.now(dt.timezone.utc)
    old = json.loads(FILE.read_text())["rows"]
    history = json.loads(daily.FILE.read_text())["rows"]
    daily.validate_daily(history, now.date())
    if "--check" in sys.argv:
        validate(old, now)
        return
    raw, url = fetch()
    rows, changes = compare(raw, old, now)
    prices, channel = fetch(daily.URLS)
    archive = json.loads(prices)
    sessions = os.environ.get("NYSE_SESSIONS", "").split(",") if os.getenv("NYSE_SESSIONS") else []
    extra = daily.complete_sessions(archive, sessions, fetch)
    if extra:
        report(f"通过 {extra.split('/')[2]} 补取标普 500 收盘价至 {sessions[-1]}")
    days, revised = daily.estimate(raw, archive, now, history)
    if days != history:
        tmp = daily.FILE.with_suffix(".tmp")
        tmp.write_text(json.dumps(dict(updated=now.isoformat(timespec="seconds"), source=extra or channel, rows=days)).replace("], [", "],\n[") + "\n")
        tmp.replace(daily.FILE)
    report(f"日度估算截至 {days[-1][0]} · 新增 {len(days)-len(history)} · 修正 {revised}")
    added = len(rows) - len(old)
    if added or changes:
        snapshot = dict(updated=now.isoformat(timespec="seconds"), source=url, rows=rows)
        tmp = FILE.with_suffix(".tmp")
        tmp.write_text(json.dumps(snapshot).replace("], [", "],\n[") + "\n")
        tmp.replace(FILE)
    else:
        report("暂无新数据（月频，无需交易日补齐）")
    report(f"PE10 · {url} · {old[-1][0]} → {rows[-1][0]} · 新增 {added} · 修正 {len(changes)} {' '.join(changes)} · 失败 0")


if __name__ == "__main__":
    try:
        main()
    except Exception as error:
        print(f"::error::{type(error).__name__} {str(error).splitlines()[0][:160]}")
        report(f"PE10 失败，未写入新增或修正数据。{error}")
        raise
