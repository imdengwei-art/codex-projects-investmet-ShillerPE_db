"""Decide whether yesterday in Beijing was an NYSE session."""
import datetime as dt
import os
from zoneinfo import ZoneInfo

import exchange_calendars as xc

BEIJING = ZoneInfo("Asia/Shanghai")
NYSE = xc.get_calendar("XNYS")


def check(now):
    target = now.astimezone(BEIJING).date() - dt.timedelta(days=1)
    return target, NYSE.is_session(target.isoformat())


def main():
    target, session = check(dt.datetime.now(dt.timezone.utc))
    gated = os.environ["CHECK_SESSION"] == "true"
    proceed = session or not gated
    recent = NYSE.sessions_in_range((target - dt.timedelta(days=30)).isoformat(), target.isoformat())
    dates = ",".join(day.date().isoformat() for day in recent)
    with open(os.environ["GITHUB_OUTPUT"], "a") as output:
        print(f"proceed={str(proceed).lower()}", file=output)
        print(f"sessions={dates}", file=output)
    status = "交易日" if session else "休市"
    action = "执行更新" if proceed else "跳过抓取、写入和发布"
    print(f"北京时间前一天 {target} · 纽约证券交易所{status} · {action}")


if __name__ == "__main__":
    main()
