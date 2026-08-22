import uuid
from datetime import datetime, timezone
from decimal import Decimal

import pytest
from sqlmodel import Session, select

from app.models import (
    BatteryState,
    EnergyCredit,
    EnergyListingCreate,
    EnergyReadingCreate,
    ListingStatus,
    PeerType,
    TransactionType,
)
from app.services import marketplace
from tests.utils.user import create_random_user


class _FakeSurplusProvider:
    """Deterministic stand-in for the mock provider's hash-based personas."""

    def __init__(self, generation_kwh: Decimal, usage_kwh: Decimal) -> None:
        self._generation_kwh = generation_kwh
        self._usage_kwh = usage_kwh

    def get_current_energy(self, user_id: uuid.UUID) -> EnergyReadingCreate:
        return EnergyReadingCreate(
            user_id=user_id,
            timestamp=datetime.now(timezone.utc),
            generation_kwh=self._generation_kwh,
            usage_kwh=self._usage_kwh,
            export_kwh=max(self._generation_kwh - self._usage_kwh, Decimal("0")),
            import_kwh=max(self._usage_kwh - self._generation_kwh, Decimal("0")),
        )

    def get_energy_history(
        self, user_id: uuid.UUID, days: int = 7
    ) -> list[EnergyReadingCreate]:
        return [self.get_current_energy(user_id) for _ in range(days)]

    def get_market_price(self) -> Decimal:
        return Decimal("0.10")


def _use_fake_surplus(
    monkeypatch: pytest.MonkeyPatch, generation_kwh: Decimal, usage_kwh: Decimal
) -> None:
    provider = _FakeSurplusProvider(generation_kwh, usage_kwh)
    monkeypatch.setattr(marketplace, "get_energy_provider", lambda: provider)


def test_create_listing_valid(db: Session, monkeypatch: pytest.MonkeyPatch) -> None:
    seller = create_random_user(db)
    _use_fake_surplus(monkeypatch, Decimal("20"), Decimal("5"))  # surplus = 15

    listing = marketplace.create_listing(
        session=db,
        seller_id=seller.id,
        listing_in=EnergyListingCreate(
            amount_kwh=Decimal("10"),
            price_per_kwh=Decimal("0.10"),
            peer_type=PeerType.RESIDENTIAL,
            postcode="2000",
        ),
    )

    assert listing.seller_id == seller.id
    assert listing.amount_kwh == Decimal("10")
    assert listing.remaining_kwh == Decimal("10")
    assert listing.status == ListingStatus.ACTIVE


def test_create_listing_invalid_price(
    db: Session, monkeypatch: pytest.MonkeyPatch
) -> None:
    seller = create_random_user(db)
    _use_fake_surplus(monkeypatch, Decimal("20"), Decimal("5"))

    with pytest.raises(ValueError, match="band"):
        marketplace.create_listing(
            session=db,
            seller_id=seller.id,
            listing_in=EnergyListingCreate(
                amount_kwh=Decimal("10"),
                price_per_kwh=Decimal("0.20"),
                peer_type=PeerType.RESIDENTIAL,
                postcode="2000",
            ),
        )


def test_create_listing_rejects_insufficient_surplus(
    db: Session, monkeypatch: pytest.MonkeyPatch
) -> None:
    seller = create_random_user(db)
    _use_fake_surplus(monkeypatch, Decimal("5"), Decimal("5"))  # surplus = 0

    with pytest.raises(ValueError, match="available energy"):
        marketplace.create_listing(
            session=db,
            seller_id=seller.id,
            listing_in=EnergyListingCreate(
                amount_kwh=Decimal("1"),
                price_per_kwh=Decimal("0.10"),
                peer_type=PeerType.RESIDENTIAL,
                postcode="2000",
            ),
        )


def test_purchase_listing_partial(db: Session, monkeypatch: pytest.MonkeyPatch) -> None:
    seller = create_random_user(db)
    buyer = create_random_user(db)
    _use_fake_surplus(monkeypatch, Decimal("20"), Decimal("5"))
    listing = marketplace.create_listing(
        session=db,
        seller_id=seller.id,
        listing_in=EnergyListingCreate(
            amount_kwh=Decimal("10"),
            price_per_kwh=Decimal("0.10"),
            peer_type=PeerType.RESIDENTIAL,
            postcode="2000",
        ),
    )

    transaction = marketplace.purchase_listing(
        session=db, buyer_id=buyer.id, listing_id=listing.id, amount_kwh=Decimal("4")
    )

    assert transaction.transaction_type == TransactionType.PEER_TRADE
    assert transaction.buyer_id == buyer.id
    assert transaction.seller_id == seller.id
    assert transaction.listing_id == listing.id
    assert transaction.energy_cost == Decimal("0.4000")
    assert transaction.network_fee == Decimal("0.05")
    assert transaction.total == Decimal("0.4500")

    db.refresh(listing)
    assert listing.remaining_kwh == Decimal("6")
    assert listing.status == ListingStatus.PARTIALLY_FILLED


def test_purchase_listing_full_marks_sold(
    db: Session, monkeypatch: pytest.MonkeyPatch
) -> None:
    seller = create_random_user(db)
    buyer = create_random_user(db)
    _use_fake_surplus(monkeypatch, Decimal("20"), Decimal("5"))
    listing = marketplace.create_listing(
        session=db,
        seller_id=seller.id,
        listing_in=EnergyListingCreate(
            amount_kwh=Decimal("5"),
            price_per_kwh=Decimal("0.10"),
            peer_type=PeerType.RESIDENTIAL,
            postcode="2000",
        ),
    )

    marketplace.purchase_listing(
        session=db, buyer_id=buyer.id, listing_id=listing.id, amount_kwh=Decimal("5")
    )

    db.refresh(listing)
    assert listing.remaining_kwh == Decimal("0")
    assert listing.status == ListingStatus.SOLD


def test_purchase_sold_out_listing_rejected(
    db: Session, monkeypatch: pytest.MonkeyPatch
) -> None:
    seller = create_random_user(db)
    buyer = create_random_user(db)
    _use_fake_surplus(monkeypatch, Decimal("20"), Decimal("5"))
    listing = marketplace.create_listing(
        session=db,
        seller_id=seller.id,
        listing_in=EnergyListingCreate(
            amount_kwh=Decimal("3"),
            price_per_kwh=Decimal("0.10"),
            peer_type=PeerType.RESIDENTIAL,
            postcode="2000",
        ),
    )
    marketplace.purchase_listing(
        session=db, buyer_id=buyer.id, listing_id=listing.id, amount_kwh=Decimal("3")
    )

    with pytest.raises(ValueError, match="not available"):
        marketplace.purchase_listing(
            session=db,
            buyer_id=buyer.id,
            listing_id=listing.id,
            amount_kwh=Decimal("1"),
        )


def test_battery_purchase_reduces_battery_balance(db: Session) -> None:
    seller = create_random_user(db)
    buyer = create_random_user(db)
    battery = BatteryState(user_id=seller.id, available_storage_kwh=Decimal("20"))
    db.add(battery)
    db.commit()

    listing = marketplace.create_listing(
        session=db,
        seller_id=seller.id,
        listing_in=EnergyListingCreate(
            amount_kwh=Decimal("10"),
            price_per_kwh=Decimal("0.10"),
            peer_type=PeerType.BATTERY,
            postcode="2000",
        ),
    )

    marketplace.purchase_listing(
        session=db, buyer_id=buyer.id, listing_id=listing.id, amount_kwh=Decimal("4")
    )

    db.refresh(battery)
    db.refresh(listing)
    assert battery.available_storage_kwh == Decimal("16")
    assert listing.remaining_kwh == Decimal("6")


def test_grid_sale_creates_notional_transaction(db: Session) -> None:
    seller = create_random_user(db)

    transaction = marketplace.create_grid_sale(
        session=db,
        seller_id=seller.id,
        amount_kwh=Decimal("5"),
        price_per_kwh=Decimal("0.10"),
    )

    assert transaction.transaction_type == TransactionType.GRID_SALE
    assert transaction.buyer_id == seller.id
    assert transaction.seller_id is None
    assert transaction.listing_id is None
    assert transaction.energy_cost == Decimal("0.5000")
    assert transaction.total == Decimal("0.5500")


def test_purchase_creates_energy_credit_for_buyer(
    db: Session, monkeypatch: pytest.MonkeyPatch
) -> None:
    seller = create_random_user(db)
    buyer = create_random_user(db)
    _use_fake_surplus(monkeypatch, Decimal("20"), Decimal("5"))
    listing = marketplace.create_listing(
        session=db,
        seller_id=seller.id,
        listing_in=EnergyListingCreate(
            amount_kwh=Decimal("6"),
            price_per_kwh=Decimal("0.10"),
            peer_type=PeerType.RESIDENTIAL,
            postcode="2000",
        ),
    )

    transaction = marketplace.purchase_listing(
        session=db, buyer_id=buyer.id, listing_id=listing.id, amount_kwh=Decimal("6")
    )

    credit = db.exec(
        select(EnergyCredit).where(EnergyCredit.transaction_id == transaction.id)
    ).first()
    assert credit is not None
    assert credit.owner_id == buyer.id
    assert credit.amount_kwh == Decimal("6")
