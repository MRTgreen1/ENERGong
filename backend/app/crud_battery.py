import uuid

from sqlmodel import Session, select

from app.models import BatteryState


def get_battery_state(*, session: Session, user_id: uuid.UUID) -> BatteryState | None:
    statement = select(BatteryState).where(BatteryState.user_id == user_id)
    return session.exec(statement).first()
