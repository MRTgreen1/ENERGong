import uuid
from datetime import datetime, timezone
from decimal import Decimal
from typing import cast

import pytest
from pydantic import ValidationError
from sqlalchemy.exc import IntegrityError
from sqlmodel import Session, select

from app.models import (
    DataQuality,
    EnergyReading,
    EnergyReadingCreate,
    EnergyReadingSource,
)
from tests.utils.user import create_random_user


def test_create_energy_reading_valid(db: Session) -> None:
    user = create_random_user(db)
    reading = EnergyReading(
        user_id=user.id,
        timestamp=datetime.now(timezone.utc),
        generation_kwh=Decimal("5.500"),
        usage_kwh=Decimal("3.250"),
        import_kwh=Decimal("0.000"),
        export_kwh=Decimal("2.250"),
        reference_price_per_kwh=Decimal("0.1000"),
        source=EnergyReadingSource.MOCK,
        data_quality=DataQuality.MEASURED,
    )
    db.add(reading)
    db.commit()
    db.refresh(reading)

    assert reading.id is not None
    assert reading.created_at is not None
    assert reading.user_id == user.id
    assert reading.generation_kwh == Decimal("5.500")
    assert reading.source == EnergyReadingSource.MOCK
    assert reading.data_quality == DataQuality.MEASURED


def test_energy_reading_defaults(db: Session) -> None:
    user = create_random_user(db)
    reading = EnergyReading(
        user_id=user.id,
        timestamp=datetime.now(timezone.utc),
        generation_kwh=Decimal("1"),
        usage_kwh=Decimal("1"),
        import_kwh=Decimal("0"),
        export_kwh=Decimal("0"),
    )
    db.add(reading)
    db.commit()
    db.refresh(reading)

    assert reading.reference_price_per_kwh is None
    assert reading.source == EnergyReadingSource.MOCK
    assert reading.data_quality == DataQuality.MEASURED


def test_energy_reading_create_rejects_negative_generation() -> None:
    with pytest.raises(ValidationError):
        EnergyReadingCreate(
            user_id=uuid.uuid4(),
            timestamp=datetime.now(timezone.utc),
            generation_kwh=Decimal("-1"),
            usage_kwh=Decimal("1"),
            import_kwh=Decimal("0"),
            export_kwh=Decimal("0"),
        )


def test_energy_reading_create_rejects_negative_reference_price() -> None:
    with pytest.raises(ValidationError):
        EnergyReadingCreate(
            user_id=uuid.uuid4(),
            timestamp=datetime.now(timezone.utc),
            generation_kwh=Decimal("1"),
            usage_kwh=Decimal("1"),
            import_kwh=Decimal("0"),
            export_kwh=Decimal("0"),
            reference_price_per_kwh=Decimal("-0.01"),
        )


def test_energy_reading_create_rejects_invalid_source_enum() -> None:
    with pytest.raises(ValidationError):
        EnergyReadingCreate(
            user_id=uuid.uuid4(),
            timestamp=datetime.now(timezone.utc),
            generation_kwh=Decimal("1"),
            usage_kwh=Decimal("1"),
            import_kwh=Decimal("0"),
            export_kwh=Decimal("0"),
            source=cast(EnergyReadingSource, "SATELLITE"),
        )


def test_energy_reading_create_rejects_invalid_data_quality_enum() -> None:
    with pytest.raises(ValidationError):
        EnergyReadingCreate(
            user_id=uuid.uuid4(),
            timestamp=datetime.now(timezone.utc),
            generation_kwh=Decimal("1"),
            usage_kwh=Decimal("1"),
            import_kwh=Decimal("0"),
            export_kwh=Decimal("0"),
            data_quality=cast(DataQuality, "PERFECT"),
        )


def test_energy_reading_rejects_negative_generation_at_db_level(db: Session) -> None:
    user = create_random_user(db)
    reading = EnergyReading(
        user_id=user.id,
        timestamp=datetime.now(timezone.utc),
        generation_kwh=Decimal("-1"),
        usage_kwh=Decimal("1"),
        import_kwh=Decimal("0"),
        export_kwh=Decimal("0"),
    )
    db.add(reading)
    with pytest.raises(IntegrityError):
        db.commit()
    db.rollback()


def test_energy_reading_rejects_negative_usage_at_db_level(db: Session) -> None:
    user = create_random_user(db)
    reading = EnergyReading(
        user_id=user.id,
        timestamp=datetime.now(timezone.utc),
        generation_kwh=Decimal("1"),
        usage_kwh=Decimal("-1"),
        import_kwh=Decimal("0"),
        export_kwh=Decimal("0"),
    )
    db.add(reading)
    with pytest.raises(IntegrityError):
        db.commit()
    db.rollback()


def test_energy_reading_rejects_negative_import_at_db_level(db: Session) -> None:
    user = create_random_user(db)
    reading = EnergyReading(
        user_id=user.id,
        timestamp=datetime.now(timezone.utc),
        generation_kwh=Decimal("1"),
        usage_kwh=Decimal("1"),
        import_kwh=Decimal("-1"),
        export_kwh=Decimal("0"),
    )
    db.add(reading)
    with pytest.raises(IntegrityError):
        db.commit()
    db.rollback()


def test_energy_reading_rejects_negative_export_at_db_level(db: Session) -> None:
    user = create_random_user(db)
    reading = EnergyReading(
        user_id=user.id,
        timestamp=datetime.now(timezone.utc),
        generation_kwh=Decimal("1"),
        usage_kwh=Decimal("1"),
        import_kwh=Decimal("0"),
        export_kwh=Decimal("-1"),
    )
    db.add(reading)
    with pytest.raises(IntegrityError):
        db.commit()
    db.rollback()


def test_energy_reading_rejects_negative_reference_price_at_db_level(
    db: Session,
) -> None:
    user = create_random_user(db)
    reading = EnergyReading(
        user_id=user.id,
        timestamp=datetime.now(timezone.utc),
        generation_kwh=Decimal("1"),
        usage_kwh=Decimal("1"),
        import_kwh=Decimal("0"),
        export_kwh=Decimal("0"),
        reference_price_per_kwh=Decimal("-0.01"),
    )
    db.add(reading)
    with pytest.raises(IntegrityError):
        db.commit()
    db.rollback()


def test_energy_reading_rejects_nonexistent_user_fk(db: Session) -> None:
    reading = EnergyReading(
        user_id=uuid.uuid4(),
        timestamp=datetime.now(timezone.utc),
        generation_kwh=Decimal("1"),
        usage_kwh=Decimal("1"),
        import_kwh=Decimal("0"),
        export_kwh=Decimal("0"),
    )
    db.add(reading)
    with pytest.raises(IntegrityError):
        db.commit()
    db.rollback()


def test_energy_reading_relationship_query_by_user(db: Session) -> None:
    user = create_random_user(db)
    other_user = create_random_user(db)
    reading = EnergyReading(
        user_id=user.id,
        timestamp=datetime.now(timezone.utc),
        generation_kwh=Decimal("1"),
        usage_kwh=Decimal("1"),
        import_kwh=Decimal("0"),
        export_kwh=Decimal("0"),
    )
    other_reading = EnergyReading(
        user_id=other_user.id,
        timestamp=datetime.now(timezone.utc),
        generation_kwh=Decimal("2"),
        usage_kwh=Decimal("1"),
        import_kwh=Decimal("0"),
        export_kwh=Decimal("0"),
    )
    db.add(reading)
    db.add(other_reading)
    db.commit()

    fetched = db.exec(
        select(EnergyReading).where(EnergyReading.user_id == user.id)
    ).all()
    assert len(fetched) == 1
    assert fetched[0].user_id == user.id
    assert fetched[0].id == reading.id


def test_energy_reading_monetary_precision_preserved(db: Session) -> None:
    user = create_random_user(db)
    price = Decimal("0.1025")
    reading = EnergyReading(
        user_id=user.id,
        timestamp=datetime.now(timezone.utc),
        generation_kwh=Decimal("1.234"),
        usage_kwh=Decimal("0"),
        import_kwh=Decimal("0"),
        export_kwh=Decimal("0"),
        reference_price_per_kwh=price,
    )
    db.add(reading)
    db.commit()
    db.refresh(reading)

    assert reading.reference_price_per_kwh == price
    assert isinstance(reading.reference_price_per_kwh, Decimal)
    assert reading.generation_kwh == Decimal("1.234")
    assert isinstance(reading.generation_kwh, Decimal)
