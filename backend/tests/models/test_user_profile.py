import uuid
from typing import Any

import pytest
from pydantic import ValidationError
from sqlalchemy.exc import IntegrityError
from sqlmodel import Session

from app.models import EnergySourceType, HousingType, UserProfile, UserProfileCreate
from tests.utils.user import create_random_user


def _valid_profile_kwargs() -> dict[str, Any]:
    return {
        "postcode": "2500",
        "suburb": "Wollongong",
        "housing_type": HousingType.HOUSE,
        "energy_source": EnergySourceType.SOLAR,
        "has_rooftop_solar": True,
        "has_battery": False,
    }


def test_create_user_profile_valid(db: Session) -> None:
    user = create_random_user(db)
    profile = UserProfile(user_id=user.id, **_valid_profile_kwargs())
    db.add(profile)
    db.commit()
    db.refresh(profile)

    assert profile.id is not None
    assert profile.updated_at is not None
    assert profile.postcode == "2500"
    assert profile.suburb == "Wollongong"
    assert profile.preferred_energy_source is None
    assert profile.willing_to_share_energy is None


def test_user_profile_create_rejects_invalid_postcode() -> None:
    with pytest.raises(ValidationError):
        UserProfileCreate(**{**_valid_profile_kwargs(), "postcode": "abcd"})


def test_user_profile_create_rejects_short_postcode() -> None:
    with pytest.raises(ValidationError):
        UserProfileCreate(**{**_valid_profile_kwargs(), "postcode": "250"})


def test_user_profile_create_rejects_empty_suburb() -> None:
    with pytest.raises(ValidationError):
        UserProfileCreate(**{**_valid_profile_kwargs(), "suburb": "   "})


def test_user_profile_create_accepts_valid_housing_type() -> None:
    profile_in = UserProfileCreate(
        **{**_valid_profile_kwargs(), "housing_type": HousingType.APARTMENT}
    )
    assert profile_in.housing_type == HousingType.APARTMENT


def test_user_profile_create_rejects_invalid_housing_type() -> None:
    with pytest.raises(ValidationError):
        UserProfileCreate(**{**_valid_profile_kwargs(), "housing_type": "CASTLE"})


def test_user_profile_create_accepts_valid_energy_source() -> None:
    profile_in = UserProfileCreate(
        **{
            **_valid_profile_kwargs(),
            "energy_source": EnergySourceType.SOLAR_AND_BATTERY,
        }
    )
    assert profile_in.energy_source == EnergySourceType.SOLAR_AND_BATTERY


def test_user_profile_create_rejects_invalid_energy_source() -> None:
    with pytest.raises(ValidationError):
        UserProfileCreate(**{**_valid_profile_kwargs(), "energy_source": "NUCLEAR"})


def test_user_profile_enforces_one_per_user(db: Session) -> None:
    user = create_random_user(db)
    first = UserProfile(user_id=user.id, **_valid_profile_kwargs())
    db.add(first)
    db.commit()

    duplicate = UserProfile(user_id=user.id, **_valid_profile_kwargs())
    db.add(duplicate)
    with pytest.raises(IntegrityError):
        db.commit()
    db.rollback()


def test_user_profile_rejects_nonexistent_user_fk(db: Session) -> None:
    profile = UserProfile(user_id=uuid.uuid4(), **_valid_profile_kwargs())
    db.add(profile)
    with pytest.raises(IntegrityError):
        db.commit()
    db.rollback()
