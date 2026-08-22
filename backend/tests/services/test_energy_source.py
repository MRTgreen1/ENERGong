from decimal import Decimal

from sqlmodel import Session

from app import crud_listings
from app.models import EnergyListingCreate, PeerType
from app.services.energy_source import find_energy_source
from tests.utils.user import create_random_user


def test_find_energy_source_falls_back_to_energy_bank(db: Session) -> None:
    result = find_energy_source(session=db, amount_kwh=Decimal("999999"))

    assert result.source == "ENERGY_BANK"
    assert result.listings == []


def test_find_energy_source_finds_marketplace_listing(db: Session) -> None:
    seller = create_random_user(db)
    crud_listings.create_listing(
        session=db,
        seller_id=seller.id,
        listing_in=EnergyListingCreate(
            amount_kwh=Decimal("10"),
            price_per_kwh=Decimal("0.10"),
            peer_type=PeerType.RESIDENTIAL,
            postcode="4000",
        ),
    )

    result = find_energy_source(session=db, amount_kwh=Decimal("5"), postcode="4000")

    assert result.source == "MARKETPLACE"
    assert len(result.listings) >= 1
    assert all(listing.postcode == "4000" for listing in result.listings)
