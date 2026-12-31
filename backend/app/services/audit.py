from sqlalchemy.orm import Session
from app import models


def log_order_event(
    db: Session,
    order_id: int,
    action: str,
    details: str,
    category: str = "SYSTEM",
    user: str = "Admin",
    user_role: str = "Dispatcher",
) -> models.OrderLog:
    entry = models.OrderLog(
        order_id=order_id,
        user=user or "Admin",
        user_role=user_role or "Dispatcher",
        category=category,
        action=action,
        details=details,
    )
    db.add(entry)
    return entry
