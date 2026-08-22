import uuid
from decimal import Decimal
from typing import cast

import pytest
from pydantic import ValidationError
from sqlalchemy.exc import IntegrityError
from sqlmodel import Session, select

from app.models import EnergyListing, EnergyListingCreate, ListingStatus, PeerType
from tests.utils.user import create_random_user


def test_create_energy_listing_valid(db: Session) -> None:
    user = create_random_user(db)
    listing = EnergyListing(
        seller_id=user.id,
        amount_kwh=Decimal("10.000"),
        remaining_kwh=Decimal("10.000"),
        price_per_kwh=Decimal("0.1000"),
        peer_type=PeerType.RESIDENTIAL,
        postcode="2000",
    )
    db.add(listing)
    db.commit()
    db.refresh(listing)

    assert listing.id is not None
    assert listing.created_at is not None
    assert listing.status == ListingStatus.ACTIVE


@pytest.mark.parametrize(
    "peer_type",
    [PeerType.RESIDENTIAL, PeerType.COMMERCIAL, PeerType.INDUSTRIAL, PeerType.BATTERY],
)
def test_energy_listing_accepts_all_peer_types(
    db: Session, peer_type: PeerType
) -> None:
    user = create_random_user(db)
    listing = EnergyListing(
        seller_id=user.id,
        amount_kwh=Decimal("5"),
        remaining_kwh=Decimal("5"),
        price_per_kwh=Decimal("0.10"),
        peer_type=peer_type,
        postcode="3000",
    )
    db.add(listing)
    db.commit()
    db.refresh(listing)
    assert listing.peer_type == peer_type


def test_energy_listing_create_rejects_zero_amount() -> None:
    with pytest.raises(ValidationError):
        EnergyListingCreate(
            amount_kwh=Decimal("0"),
            price_per_kwh=Decimal("0.10"),
            peer_type=PeerType.RESIDENTIAL,
            postcode="2000",
        )


def test_energy_listing_create_rejects_zero_price() -> None:
    with pytest.raises(ValidationError):
        EnergyListingCreate(
            amount_kwh=Decimal("10"),
            price_per_kwh=Decimal("0"),
            peer_type=PeerType.RESIDENTIAL,
            postcode="2000",
        )


def test_energy_listing_create_rejects_invalid_peer_type() -> None:
    with pytest.raises(ValidationError):
        EnergyListingCreate(
            amount_kwh=Decimal("10"),
            price_per_kwh=Decimal("0.10"),
            peer_type=cast(PeerType, "SPACESHIP"),
            postcode="2000",
        )


def test_energy_listing_rejects_negative_amount_at_db_level(db: Session) -> None:
    user = create_random_user(db)
    listing = EnergyListing(
        seller_id=user.id,
        amount_kwh=Decimal("-5"),
        remaining_kwh=Decimal("0"),
        price_per_kwh=Decimal("0.10"),
        peer_type=PeerType.RESIDENTIAL,
        postcode="2000",
    )
    db.add(listing)
    with pytest.raises(IntegrityError):
        db.commit()
    db.rollback()


def test_energy_listing_rejects_negative_remaining_at_db_level(db: Session) -> None:
    user = create_random_user(db)
    listing = EnergyListing(
        seller_id=user.id,
        amount_kwh=Decimal("5"),
        remaining_kwh=Decimal("-1"),
        price_per_kwh=Decimal("0.10"),
        peer_type=PeerType.RESIDENTIAL,
        postcode="2000",
    )
    db.add(listing)
    with pytest.raises(IntegrityError):
        db.commit()
    db.rollback()


def test_energy_listing_rejects_remaining_greater_than_amount(db: Session) -> None:
    user = create_random_user(db)
    listing = EnergyListing(
        seller_id=user.id,
        amount_kwh=Decimal("5"),
        remaining_kwh=Decimal("10"),
        price_per_kwh=Decimal("0.10"),
        peer_type=PeerType.RESIDENTIAL,
        postcode="2000",
    )
    db.add(listing)
    with pytest.raises(IntegrityError):
        db.commit()
    db.rollback()


def test_energy_listing_rejects_nonpositive_price_at_db_level(db: Session) -> None:
    user = create_random_user(db)
    listing = EnergyListing(
        seller_id=user.id,
        amount_kwh=Decimal("5"),
        remaining_kwh=Decimal("5"),
        price_per_kwh=Decimal("0"),
        peer_type=PeerType.RESIDENTIAL,
        postcode="2000",
    )
    db.add(listing)
    with pytest.raises(IntegrityError):
        db.commit()
    db.rollback()


def test_energy_listing_rejects_nonexistent_seller_fk(db: Session) -> None:
    listing = EnergyListing(
        seller_id=uuid.uuid4(),
        amount_kwh=Decimal("5"),
        remaining_kwh=Decimal("5"),
        price_per_kwh=Decimal("0.10"),
        peer_type=PeerType.RESIDENTIAL,
        postcode="2000",
    )
    db.add(listing)
    with pytest.raises(IntegrityError):
        db.commit()
    db.rollback()


def test_energy_listing_relationship_query_by_seller(db: Session) -> None:
    user = create_random_user(db)
    other_user = create_random_user(db)
    listing = EnergyListing(
        seller_id=user.id,
        amount_kwh=Decimal("5"),
        remaining_kwh=Decimal("5"),
        price_per_kwh=Decimal("0.10"),
        peer_type=PeerType.RESIDENTIAL,
        postcode="2000",
    )
    other_listing = EnergyListing(
        seller_id=other_user.id,
        amount_kwh=Decimal("7"),
        remaining_kwh=Decimal("7"),
        price_per_kwh=Decimal("0.10"),
        peer_type=PeerType.RESIDENTIAL,
        postcode="2000",
    )
    db.add(listing)
    db.add(other_listing)
    db.commit()

    fetched = db.exec(
        select(EnergyListing).where(EnergyListing.seller_id == user.id)
    ).all()
    assert len(fetched) == 1
    assert fetched[0].id == listing.id


def test_energy_listing_monetary_precision_preserved(db: Session) -> None:
    user = create_random_user(db)
    price = Decimal("0.1199")
    listing = EnergyListing(
        seller_id=user.id,
        amount_kwh=Decimal("123.456"),
        remaining_kwh=Decimal("123.456"),
        price_per_kwh=price,
        peer_type=PeerType.RESIDENTIAL,
        postcode="2000",
    )
    db.add(listing)
    db.commit()
    db.refresh(listing)

    assert listing.price_per_kwh == price
    assert isinstance(listing.price_per_kwh, Decimal)
    assert listing.amount_kwh == Decimal("123.456")
