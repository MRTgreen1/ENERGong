import uuid
from datetime import timedelta

from sqlmodel import Session, col, func, select

from app.models import EnergyReading


def get_latest_day_readings(
    *, session: Session, user_id: uuid.UUID
) -> list[EnergyReading]:
    """The most recent single day of readings for a user, oldest first.

    "Most recent day with data" rather than literally today — demo accounts
    are seeded against a fixed historical date, and a real smart meter feed
    may lag by a day, so pinning to the calendar date would silently return
    nothing for both cases.
    """
    latest_timestamp = session.exec(
        select(func.max(EnergyReading.timestamp)).where(
            EnergyReading.user_id == user_id
        )
    ).one()
    if latest_timestamp is None:
        return []

    day_start = latest_timestamp.replace(hour=0, minute=0, second=0, microsecond=0)
    day_end = day_start + timedelta(days=1)
    statement = (
        select(EnergyReading)
        .where(
            EnergyReading.user_id == user_id,
            EnergyReading.timestamp >= day_start,
            EnergyReading.timestamp < day_end,
        )
        .order_by(col(EnergyReading.timestamp).asc())
    )
    return list(session.exec(statement).all())
