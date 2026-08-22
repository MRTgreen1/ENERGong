import uuid
from decimal import Decimal

import pytest
from pydantic import ValidationError
from sqlalchemy.exc import IntegrityError
from sqlmodel import Session, select

from app.models import BatteryState, BatteryStateCreate
from tests.utils.user import create_random_user


def test_create_battery_state_valid(db: Session) -> None:
    user = create_random_user(db)
    battery = BatteryState(
        user_id=user.id,
        available_storage_kwh=Decimal("12.500"),
    )
    db.add(battery)
    db.commit()
    db.refresh(battery)

    assert battery.id is not None
    assert battery.updated_at is not None
    assert battery.available_storage_kwh == Decimal("12.500")


def test_create_battery_state_zero_storage_is_valid(db: Session) -> None:
    user = create_random_user(db)
    battery = BatteryState(
        user_id=user.id,
        available_storage_kwh=Decimal("0"),
    )
    db.add(battery)
    db.commit()
    db.refresh(battery)
    assert battery.available_storage_kwh == Decimal("0")


def test_battery_state_create_rejects_negative_storage() -> None:
    with pytest.raises(ValidationError):
        BatteryStateCreate(available_storage_kwh=Decimal("-1"))


def test_battery_state_rejects_negative_storage_at_db_level(db: Session) -> None:
    user = create_random_user(db)
    battery = BatteryState(
        user_id=user.id,
        available_storage_kwh=Decimal("-5"),
    )
    db.add(battery)
    with pytest.raises(IntegrityError):
        db.commit()
    db.rollback()


def test_battery_state_rejects_nonexistent_user_fk(db: Session) -> None:
    battery = BatteryState(
        user_id=uuid.uuid4(),
        available_storage_kwh=Decimal("1"),
    )
    db.add(battery)
    with pytest.raises(IntegrityError):
        db.commit()
    db.rollback()


def test_battery_state_enforces_one_per_user(db: Session) -> None:
    user = create_random_user(db)
    first = BatteryState(user_id=user.id, available_storage_kwh=Decimal("5"))
    db.add(first)
    db.commit()

    duplicate = BatteryState(user_id=user.id, available_storage_kwh=Decimal("3"))
    db.add(duplicate)
    with pytest.raises(IntegrityError):
        db.commit()
    db.rollback()


def test_battery_state_relationship_query_by_user(db: Session) -> None:
    user = create_random_user(db)
    battery = BatteryState(user_id=user.id, available_storage_kwh=Decimal("8"))
    db.add(battery)
    db.commit()

    fetched = db.exec(
        select(BatteryState).where(BatteryState.user_id == user.id)
    ).first()
    assert fetched is not None
    assert fetched.id == battery.id


def test_battery_state_monetary_precision_preserved(db: Session) -> None:
    user = create_random_user(db)
    amount = Decimal("7.333")
    battery = BatteryState(user_id=user.id, available_storage_kwh=amount)
    db.add(battery)
    db.commit()
    db.refresh(battery)

    assert battery.available_storage_kwh == amount
    assert isinstance(battery.available_storage_kwh, Decimal)
