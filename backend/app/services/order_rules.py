"""Regulile ciclului de viață al unei comenzi: status, facturare și disponibilitatea camionului."""
from datetime import datetime
from typing import Iterable, Optional

from fastapi import HTTPException
from sqlalchemy.orm import Session, joinedload

from app import models
from app.core.datetime_utils import parse_tms_datetime

ORDER_STATUSES = {"AVAILABLE", "PREASSIGNED", "IN PROGRESS", "DELIVERED", "VOID"}
INVOICE_STATUSES = {
    "UNBILLABLE", "PENDING", "DRAFT", "SENT", "PARTIAL",
    "INVOICED", "PAID", "OVERDUE", "CLAIM", "REJECTED",
}

# Schimbări permise la salvarea comenzii. IN PROGRESS și DELIVERED se ating
# numai prin dispatch și prin timpii reali ai opririlor.
SAVE_TRANSITIONS = {
    "AVAILABLE": {"PREASSIGNED", "VOID"},
    "PREASSIGNED": {"AVAILABLE", "VOID"},
    "IN PROGRESS": {"AVAILABLE", "PREASSIGNED", "VOID"},
    "DELIVERED": set(),
    "VOID": {"AVAILABLE"},
}

Window = tuple[datetime, datetime]


def _reject(detail: str) -> None:
    raise HTTPException(status_code=422, detail=detail)


def validate_status(
    new_status: str,
    truck: Optional[str],
    old_status: Optional[str] = None,
    has_executed_stops: bool = False,
) -> None:
    """Verifică statusul cerut la salvare. `old_status=None` înseamnă comandă nouă."""
    if new_status not in ORDER_STATUSES:
        _reject(f"Status necunoscut: '{new_status}'.")
    if new_status != old_status:
        allowed = {"AVAILABLE", "PREASSIGNED", "VOID"} if old_status is None else SAVE_TRANSITIONS.get(old_status, set())
        if new_status not in allowed:
            _reject(
                f"Statusul nu poate trece din {old_status or 'NEW'} în {new_status} prin salvare. "
                "Folosiți Dispatch Console."
            )
        if has_executed_stops:
            _reject("Comanda are timpi reali înregistrați, deci statusul se schimbă doar din Dispatch Console.")
    if new_status in {"PREASSIGNED", "IN PROGRESS"} and not truck:
        _reject(f"Statusul {new_status} necesită un camion alocat.")


def validate_invoice_status(invoice_status: str, order_status: str) -> None:
    if invoice_status not in INVOICE_STATUSES:
        _reject(f"Status de facturare necunoscut: '{invoice_status}'.")
    if invoice_status != "UNBILLABLE" and order_status != "DELIVERED":
        _reject("Doar o comandă livrată (DELIVERED) poate fi facturată.")


def ensure_no_other_active_trip(db: Session, truck: Optional[str], order_id: int) -> None:
    if not truck:
        return
    active = (
        db.query(models.Order)
        .filter(
            models.Order.truck == truck,
            models.Order.status == "IN PROGRESS",
            models.Order.id != order_id,
        )
        .first()
    )
    if active:
        raise HTTPException(
            status_code=409,
            detail=f"Camionul {truck} are deja cursa activă #{active.order_number}. Finalizați-o mai întâi.",
        )


def schedule_window(stops: Iterable) -> Optional[Window]:
    """Intervalul planificat al cursei. Acceptă opriri din baza de date sau din payload."""

    def read(stop, snake: str, camel: str):
        return getattr(stop, snake, None) or getattr(stop, camel, None)

    starts, ends = [], []
    for stop in stops:
        start = parse_tms_datetime(read(stop, "date_from", "dateFrom"), read(stop, "time_from", "timeFrom"))
        if start is None:
            continue
        till = read(stop, "date_till", "dateTill")
        end = parse_tms_datetime(till, read(stop, "time_till", "timeTill") or "23:59") if till else None
        starts.append(start)
        ends.append(end or start)
    return (min(starts), max(ends)) if starts else None


def ensure_schedule_is_free(db: Session, truck: Optional[str], window: Optional[Window], order_id: Optional[int]) -> None:
    """Refuză suprapunerea cu altă cursă a camionului. Dispecerul o poate confirma cu `force`."""
    if not truck or not window:
        return
    others = (
        db.query(models.Order)
        .options(joinedload(models.Order.stops))
        .filter(models.Order.truck == truck, models.Order.status.in_(["PREASSIGNED", "IN PROGRESS"]))
        .all()
    )
    for other in others:
        other_window = schedule_window(other.stops)
        if other.id == order_id or not other_window:
            continue
        if window[0] < other_window[1] and other_window[0] < window[1]:
            raise HTTPException(
                status_code=409,
                detail={
                    "code": "SCHEDULE_OVERLAP",
                    "message": (
                        f"Camionul {truck} are deja comanda #{other.order_number} între "
                        f"{other_window[0]:%d/%m/%y %H:%M} și {other_window[1]:%d/%m/%y %H:%M}."
                    ),
                },
            )
