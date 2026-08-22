import uuid
from datetime import datetime, timezone
from decimal import Decimal

from fastapi.testclient import TestClient
from sqlmodel import Session

import app.api.routes.marketplace as marketplace_routes
from app import crud
from app.core.config import settings
from app.models import (
    BatteryState,
    EnergyListingCreate,
    EnergyReadingCreate,
    PeerType,
    UserCreate,
)
from app.services import marketplace
from tests.utils.user import user_authentication_headers
from tests.utils.utils import random_email, random_lower_string


class _FakeDeficitProvider:
    """A buyer with a deficit, regardless of user_id — isolates the route
    test from the hash-based mock personas."""

    def get_current_energy(self, user_id: uuid.UUID) -> EnergyReadingCreate:
        return EnergyReadingCreate(
            user_id=user_id,
            timestamp=datetime.now(timezone.utc),
            generation_kwh=Decimal("1"),
            usage_kwh=Decimal("5"),
            export_kwh=Decimal("0"),
            import_kwh=Decimal("4"),
        )

    def get_energy_history(
        self, user_id: uuid.UUID, days: int = 7
    ) -> list[EnergyReadingCreate]:
        return [self.get_current_energy(user_id) for _ in range(days)]

    def get_market_price(self) -> Decimal:
        return Decimal("0.10")


def test_marketplace_priority_requires_auth(client: TestClient) -> None:
    response = client.get(f"{settings.API_V1_STR}/marketplace/priority")
    assert response.status_code == 401


def test_marketplace_still_works_without_priority_mode(client: TestClient) -> None:
    """The existing, unauthenticated listing endpoint is untouched."""
    response = client.get(f"{settings.API_V1_STR}/marketplace")
    assert response.status_code == 200
    assert isinstance(response.json(), list)


def test_marketplace_priority_scores_listings_and_price_stays_visible(
    client: TestClient, db: Session, monkeypatch
) -> None:
    monkeypatch.setattr(
        marketplace_routes, "get_energy_provider", lambda: _FakeDeficitProvider()
    )

    # A battery listing sidesteps needing to fake the seller's own
    # generation/usage — battery availability comes from BatteryState, not
    # the energy provider.
    seller = crud.create_user(
        session=db,
        user_create=UserCreate(email=random_email(), password=random_lower_string()),
    )
    db.add(BatteryState(user_id=seller.id, available_storage_kwh=Decimal("10")))
    db.commit()
    listing = marketplace.create_listing(
        session=db,
        seller_id=seller.id,
        listing_in=EnergyListingCreate(
            amount_kwh=Decimal("5"),
            price_per_kwh=Decimal("0.11"),
            peer_type=PeerType.BATTERY,
            postcode="2500",
        ),
    )

    email = random_email()
    password = random_lower_string()
    crud.create_user(session=db, user_create=UserCreate(email=email, password=password))
    headers = user_authentication_headers(client=client, email=email, password=password)

    priority_response = client.get(
        f"{settings.API_V1_STR}/marketplace/priority", headers=headers
    )
    assert priority_response.status_code == 200
    scores = {row["listing_id"]: row for row in priority_response.json()}
    assert str(listing.id) in scores
    scored = scores[str(listing.id)]
    assert scored["score"] > 0
    assert "ENERGY_DEFICIT" in scored["reasons"]
    assert len(scored["reasons"]) > 0

    # The buyer can still see price/source/location/amount on the base
    # listing endpoint — priority mode never hides them.
    listings_response = client.get(f"{settings.API_V1_STR}/marketplace")
    base_listing = next(
        row for row in listings_response.json() if row["id"] == str(listing.id)
    )
    assert base_listing["price_per_kwh"] == "0.1100"
    assert base_listing["peer_type"] == "BATTERY"
    assert base_listing["postcode"] == "2500"
    assert base_listing["remaining_kwh"] == "5.000"
