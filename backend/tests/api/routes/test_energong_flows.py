"""End-to-end integration tests exercising full EnerGong flows over HTTP.

These verify the pieces built across prior sessions (marketplace, purchases,
battery, grid sale, Energy Bank + NGO review, and the marketplace/Energy Bank
fallback) actually work together through the real API, not just in isolation.
"""

import uuid
from datetime import datetime, timezone
from decimal import Decimal

import pytest
from fastapi.testclient import TestClient
from sqlmodel import Session, select

from app import crud
from app.models import (
    BatteryState,
    EnergyCredit,
    EnergyReadingCreate,
    User,
    UserCreate,
)
from app.services import marketplace
from app.services.energy_source import find_energy_source
from tests.utils.user import user_authentication_headers
from tests.utils.utils import random_email, random_lower_string


def _create_user_with_headers(
    client: TestClient, db: Session, *, is_energy_bank: bool = False
) -> tuple[User, dict[str, str]]:
    email = random_email()
    password = random_lower_string()
    user = crud.create_user(
        session=db,
        user_create=UserCreate(
            email=email, password=password, is_energy_bank=is_energy_bank
        ),
    )
    headers = user_authentication_headers(client=client, email=email, password=password)
    return user, headers


class _FakeSurplusProvider:
    """Deterministic stand-in so listing tests don't depend on mock persona hashing."""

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


# ---------------------------------------------------------------------------
# FLOW 1: solar user -> listing -> buyer sees it -> purchase -> transaction
# -> listing quantity decreases -> energy credit created
# ---------------------------------------------------------------------------


def test_flow_solar_listing_purchase_and_credit(
    client: TestClient, db: Session, monkeypatch: pytest.MonkeyPatch
) -> None:
    seller, seller_headers = _create_user_with_headers(client, db)
    buyer, buyer_headers = _create_user_with_headers(client, db)
    _use_fake_surplus(monkeypatch, Decimal("20"), Decimal("5"))  # surplus = 15

    create_resp = client.post(
        "/api/v1/marketplace/listings",
        headers=seller_headers,
        json={
            "amount_kwh": "10",
            "price_per_kwh": "0.10",
            "peer_type": "RESIDENTIAL",
            "postcode": "2000",
        },
    )
    assert create_resp.status_code == 200
    listing_id = create_resp.json()["id"]

    browse_resp = client.get("/api/v1/marketplace/listings", headers=buyer_headers)
    assert browse_resp.status_code == 200
    assert any(listing["id"] == listing_id for listing in browse_resp.json())

    purchase_resp = client.post(
        f"/api/v1/marketplace/listings/{listing_id}/purchase",
        headers=buyer_headers,
        json={"amount_kwh": "4"},
    )
    assert purchase_resp.status_code == 200
    transaction = purchase_resp.json()
    assert transaction["transaction_type"] == "PEER_TRADE"
    assert transaction["buyer_id"] == str(buyer.id)
    assert transaction["seller_id"] == str(seller.id)
    assert transaction["listing_id"] == listing_id

    updated_resp = client.get(f"/api/v1/marketplace/listings/{listing_id}")
    assert updated_resp.status_code == 200
    updated_listing = updated_resp.json()
    assert Decimal(str(updated_listing["remaining_kwh"])) == Decimal("6")
    assert updated_listing["status"] == "PARTIALLY_FILLED"

    credit = db.exec(
        select(EnergyCredit).where(
            EnergyCredit.transaction_id == uuid.UUID(transaction["id"])
        )
    ).first()
    assert credit is not None
    assert credit.owner_id == buyer.id
    assert credit.amount_kwh == Decimal("4")


# ---------------------------------------------------------------------------
# FLOW 2: battery user -> battery listing -> purchase -> battery balance
# decreases -> transaction created
# ---------------------------------------------------------------------------


def test_flow_battery_listing_purchase_reduces_balance(
    client: TestClient, db: Session
) -> None:
    seller, seller_headers = _create_user_with_headers(client, db)
    _buyer, buyer_headers = _create_user_with_headers(client, db)

    battery = BatteryState(user_id=seller.id, available_storage_kwh=Decimal("20"))
    db.add(battery)
    db.commit()

    create_resp = client.post(
        "/api/v1/marketplace/listings",
        headers=seller_headers,
        json={
            "amount_kwh": "10",
            "price_per_kwh": "0.10",
            "peer_type": "BATTERY",
            "postcode": "2000",
        },
    )
    assert create_resp.status_code == 200
    listing_id = create_resp.json()["id"]

    purchase_resp = client.post(
        f"/api/v1/marketplace/listings/{listing_id}/purchase",
        headers=buyer_headers,
        json={"amount_kwh": "4"},
    )
    assert purchase_resp.status_code == 200
    assert purchase_resp.json()["transaction_type"] == "PEER_TRADE"

    db.refresh(battery)
    assert battery.available_storage_kwh == Decimal("16")


# ---------------------------------------------------------------------------
# FLOW 3: no suitable marketplace supply -> Energy Bank fallback -> user
# creates a request -> NGO approves it
# ---------------------------------------------------------------------------


def test_flow_energy_bank_fallback_request_and_approval(
    client: TestClient, db: Session
) -> None:
    requester, requester_headers = _create_user_with_headers(client, db)
    _ngo, ngo_headers = _create_user_with_headers(client, db, is_energy_bank=True)

    fallback = find_energy_source(session=db, amount_kwh=Decimal("999999"))
    assert fallback.source == "ENERGY_BANK"

    create_resp = client.post(
        "/api/v1/energy-bank/requests",
        headers=requester_headers,
        json={
            "amount_kwh": "15",
            "purpose": "No marketplace supply available",
            "urgency": "HIGH",
        },
    )
    assert create_resp.status_code == 200
    request_data = create_resp.json()
    assert request_data["status"] == "PENDING"
    request_id = request_data["id"]

    approve_resp = client.post(
        f"/api/v1/ngo/requests/{request_id}/approve", headers=ngo_headers
    )
    assert approve_resp.status_code == 200
    assert approve_resp.json()["status"] == "APPROVED"

    listed_resp = client.get(
        f"/api/v1/users/{requester.id}/energy-bank/requests",
        headers=requester_headers,
    )
    assert listed_resp.status_code == 200
    assert any(r["id"] == request_id for r in listed_resp.json())


# ---------------------------------------------------------------------------
# FLOW 4: seller tries an invalid price -> listing rejected
# ---------------------------------------------------------------------------


def test_flow_invalid_price_listing_rejected(
    client: TestClient, db: Session, monkeypatch: pytest.MonkeyPatch
) -> None:
    _seller, seller_headers = _create_user_with_headers(client, db)
    _use_fake_surplus(monkeypatch, Decimal("20"), Decimal("5"))

    resp = client.post(
        "/api/v1/marketplace/listings",
        headers=seller_headers,
        json={
            "amount_kwh": "10",
            "price_per_kwh": "0.50",  # well outside the $0.08-$0.12 band
            "peer_type": "RESIDENTIAL",
            "postcode": "2000",
        },
    )
    assert resp.status_code == 400


# ---------------------------------------------------------------------------
# FLOW 5: solar user performs a notional grid sale -> transaction created
# ---------------------------------------------------------------------------


def test_flow_grid_sale_creates_transaction(client: TestClient, db: Session) -> None:
    seller, seller_headers = _create_user_with_headers(client, db)

    resp = client.post(
        "/api/v1/grid/sell",
        headers=seller_headers,
        json={"amount_kwh": "5", "price_per_kwh": "0.10"},
    )
    assert resp.status_code == 200
    transaction = resp.json()
    assert transaction["transaction_type"] == "GRID_SALE"
    assert transaction["buyer_id"] == str(seller.id)
    assert transaction["seller_id"] is None
    assert transaction["listing_id"] is None
