from __future__ import annotations

from datetime import datetime
from zoneinfo import ZoneInfo


def now_iso(timezone: ZoneInfo) -> str:
    return datetime.now(timezone).isoformat(timespec="seconds")
