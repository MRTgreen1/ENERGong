from decimal import Decimal

import pytest
from sqlalchemy.exc import IntegrityError
from sqlmodel import Session

from app.models import PostcodeEnergyStats


def _valid_stats_kwargs(postcode: str = "9999") -> dict:
    return {
        "postcode": postcode,
        "period": "2021/22",
        "total_mwh": Decimal("100.000"),
        "domestic_mwh": Decimal("60.000"),
        "controlled_load_mwh": Decimal("10.000"),
        "commercial_mwh": Decimal("20.000"),
        "industrial_mwh": Decimal("10.000"),
        "total_customers": 50,
        "domestic_customers": 40,
        "controlled_load_customers": 5,
        "commercial_customers": 4,
        "industrial_customers": 1,
    }


def test_create_postcode_energy_stats_valid(db: Session) -> None:
    stats = PostcodeEnergyStats(**_valid_stats_kwargs())
    db.add(stats)
    db.commit()
    db.refresh(stats)

    assert stats.id is not None
    assert stats.imported_at is not None
    assert stats.postcode == "9999"
    assert stats.total_mwh == Decimal("100.000")


def test_postcode_energy_stats_enforces_unique_postcode(db: Session) -> None:
    first = PostcodeEnergyStats(**_valid_stats_kwargs(postcode="9998"))
    db.add(first)
    db.commit()

    duplicate = PostcodeEnergyStats(**_valid_stats_kwargs(postcode="9998"))
    db.add(duplicate)
    with pytest.raises(IntegrityError):
        db.commit()
    db.rollback()
