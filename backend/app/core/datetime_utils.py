from datetime import datetime
from typing import Optional
import re
from fastapi import HTTPException

DATE_RE = re.compile(r"^(\d{2})[./](\d{2})[./](\d{2})$")
TIME_COLON_RE = re.compile(r"^(\d{2}):(\d{2})$")
TIME_COMPACT_RE = re.compile(r"^(\d{2})(\d{2})$")


def normalize_date_str(raw: Optional[str], field_label: str = "Date", required: bool = False) -> Optional[str]:
    """Validate and normalize date to dd/mm/yy."""
    val = (raw or "").strip()
    if not val:
        if required:
            raise HTTPException(status_code=422, detail=f"{field_label} is required (format dd/mm/yy).")
        return None

    m = DATE_RE.match(val)
    if not m:
        raise HTTPException(
            status_code=422,
            detail=f"Invalid {field_label} '{val}'. Expected format dd/mm/yy (e.g. 24/11/26).",
        )
    dd, mm, yy = m.group(1), m.group(2), m.group(3)
    normalized = f"{dd}/{mm}/{yy}"
    try:
        datetime.strptime(normalized, "%d/%m/%y")
    except ValueError:
        raise HTTPException(
            status_code=422,
            detail=f"Calendar date '{normalized}' in {field_label} does not exist.",
        )
    return normalized


def normalize_time_str(raw: Optional[str], field_label: str = "Time", required: bool = False) -> Optional[str]:
    """Validate and normalize time to HH:mm."""
    val = (raw or "").strip()
    if not val:
        if required:
            raise HTTPException(status_code=422, detail=f"{field_label} is required (format HH:mm).")
        return None

    m = TIME_COLON_RE.match(val) or TIME_COMPACT_RE.match(val)
    if not m:
        raise HTTPException(
            status_code=422,
            detail=f"Invalid {field_label} '{val}'. Expected format HH:mm (e.g. 08:30 or 14:00).",
        )
    hh, mm = int(m.group(1)), int(m.group(2))
    if not (0 <= hh <= 23 and 0 <= mm <= 59):
        raise HTTPException(
            status_code=422,
            detail=f"Invalid {field_label} '{val}'. Hours must be 00-23 and minutes 00-59.",
        )
    return f"{hh:02d}:{mm:02d}"


def normalize_datetime_str(raw: Optional[str], field_label: str = "Date/Time") -> Optional[str]:
    """Validate and normalize combined timestamp 'dd/mm/yy HH:mm'."""
    val = (raw or "").strip()
    if not val:
        return None
    parts = val.split()
    if len(parts) != 2:
        raise HTTPException(
            status_code=422,
            detail=f"Invalid {field_label} '{val}'. Expected 'dd/mm/yy HH:mm' (both date and time).",
        )
    d = normalize_date_str(parts[0], f"{field_label} date", required=True)
    t = normalize_time_str(parts[1], f"{field_label} time", required=True)
    return f"{d} {t}"


def parse_tms_datetime(date_str: Optional[str], time_str: Optional[str] = None) -> Optional[datetime]:
    """Parse either ('dd/mm/yy', 'HH:mm') or combined 'dd/mm/yy HH:mm' into datetime."""
    if not date_str:
        return None
    raw_date = date_str.strip()
    if not raw_date:
        return None

    if time_str is None and " " in raw_date:
        parts = raw_date.split(None, 1)
        raw_date, raw_time = parts[0], parts[1]
    else:
        raw_time = (time_str or "00:00").strip() or "00:00"

    raw_date = raw_date.replace(".", "/")
    if len(raw_time) == 4 and raw_time.isdigit():
        raw_time = f"{raw_time[:2]}:{raw_time[2:]}"

    try:
        return datetime.strptime(f"{raw_date} {raw_time}", "%d/%m/%y %H:%M")
    except ValueError:
        return None
