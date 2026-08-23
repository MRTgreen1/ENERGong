from decimal import Decimal

from fastapi.testclient import TestClient
from sqlmodel import Session, func, select

from app import crud_battery
from app.initial_data import seed_demo_data
from app.models import EnergyListing, User
from app.services.energy_calculations import calculate_deficit, calculate_surplus
from app.services.energy_provider.mock_provider import (
    DEMO_BATTERY_USER_ID,
    DEMO_BUYER_USER_ID,
    DEMO_COMMERCIAL_USER_ID,
    DEMO_INDUSTRIAL_USER_ID,
    DEMO_SOLAR_USER_ID,
    DEMO_WOMBARRA_USER_ID,
    MockEnergyProvider,
)


def test_seed_creates_expected_demo_users(db: Session) -> None:
    seed_demo_data(db)

    for user_id, email in (
        (DEMO_SOLAR_USER_ID, "demo-solar@example.com"),
        (DEMO_BUYER_USER_ID, "demo-buyer@example.com"),
        (DEMO_BATTERY_USER_ID, "demo-battery@example.com"),
        (DEMO_COMMERCIAL_USER_ID, "demo-commercial@example.com"),
        (DEMO_INDUSTRIAL_USER_ID, "demo-industrial@example.com"),
        (DEMO_WOMBARRA_USER_ID, "demo-wombarra@example.com"),
    ):
        user = db.get(User, user_id)
        assert user is not None
        assert user.email == email


def test_solar_readings_produce_positive_daytime_surplus(db: Session) -> None:
    seed_demo_data(db)

    provider = MockEnergyProvider()
    reading = provider.get_current_energy(DEMO_SOLAR_USER_ID)

    surplus = calculate_surplus(reading.generation_kwh, reading.usage_kwh)
    assert surplus > Decimal("0")
    assert reading.generation_kwh > reading.usage_kwh


def test_buyer_readings_produce_a_deficit(db: Session) -> None:
    seed_demo_data(db)

    provider = MockEnergyProvider()
    reading = provider.get_current_energy(DEMO_BUYER_USER_ID)

    deficit = calculate_deficit(reading.generation_kwh, reading.usage_kwh)
    assert deficit > Decimal("0")
    assert reading.usage_kwh > reading.generation_kwh


def test_battery_available_energy_calculated_correctly(db: Session) -> None:
    seed_demo_data(db)

    battery = crud_battery.get_battery_state(session=db, user_id=DEMO_BATTERY_USER_ID)
    assert battery is not None
    # ~9.0 kWh stored minus ~2.0 kWh reserved -> ~7.0 kWh available to trade.
    assert battery.available_storage_kwh == Decimal("7.000")

    listing_remaining = db.exec(
        select(func.coalesce(func.sum(EnergyListing.remaining_kwh), 0)).where(
            EnergyListing.seller_id == DEMO_BATTERY_USER_ID,
            EnergyListing.status == "ACTIVE",
        )
    ).one()
    # Data consistency: what's actively listed must never exceed what's
    # available to trade.
    assert Decimal(listing_remaining) <= battery.available_storage_kwh


def test_seed_is_idempotent(db: Session) -> None:
    seed_demo_data(db)
    user_count_after_first_run = db.exec(
        select(func.count()).select_from(User).where(User.id == DEMO_SOLAR_USER_ID)
    ).one()

    seed_demo_data(db)
    user_count_after_second_run = db.exec(
        select(func.count()).select_from(User).where(User.id == DEMO_SOLAR_USER_ID)
    ).one()

    assert user_count_after_first_run == 1
    assert user_count_after_second_run == 1

    active_listings = db.exec(
        select(func.count())
        .select_from(EnergyListing)
        .where(
            EnergyListing.seller_id == DEMO_SOLAR_USER_ID,
            EnergyListing.status == "ACTIVE",
        )
    ).one()
    assert active_listings == 1


def test_seeded_listings_retrievable_via_marketplace_api(
    client: TestClient, db: Session, superuser_token_headers: dict[str, str]
) -> None:
    seed_demo_data(db)

    response = client.get("/api/v1/marketplace", headers=superuser_token_headers)
    assert response.status_code == 200

    listings = response.json()
    seller_ids = {listing["seller_id"] for listing in listings}
    assert str(DEMO_SOLAR_USER_ID) in seller_ids
    assert str(DEMO_BATTERY_USER_ID) in seller_ids
    assert str(DEMO_COMMERCIAL_USER_ID) in seller_ids

    wombarra_listings = [
        listing
        for listing in listings
        if listing["seller_id"] == str(DEMO_WOMBARRA_USER_ID)
    ]
    assert len(wombarra_listings) == 1
    assert wombarra_listings[0]["postcode"] == "2515"
