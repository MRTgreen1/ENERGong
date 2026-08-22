import uuid
from decimal import Decimal

from app.services.energy_provider.mock_provider import MockEnergyProvider


def test_mock_provider_returns_current_energy() -> None:
    provider = MockEnergyProvider()
    user_id = uuid.uuid4()

    reading = provider.get_current_energy(user_id)

    assert reading.user_id == user_id
    assert reading.generation_kwh >= Decimal("0")
    assert reading.usage_kwh >= Decimal("0")
    assert reading.reference_price_per_kwh == Decimal("0.10")


def test_mock_provider_is_deterministic_per_user() -> None:
    provider = MockEnergyProvider()
    user_id = uuid.uuid4()

    first = provider.get_current_energy(user_id)
    second = provider.get_current_energy(user_id)

    assert first.generation_kwh == second.generation_kwh
    assert first.usage_kwh == second.usage_kwh


def test_mock_provider_covers_all_five_personas() -> None:
    provider = MockEnergyProvider()
    # Sample enough random users that all 5 deterministic personas show up.
    seen = {
        (r.generation_kwh, r.usage_kwh)
        for r in (provider.get_current_energy(uuid.uuid4()) for _ in range(100))
    }
    assert len(seen) == 5


def test_mock_provider_history_returns_requested_days() -> None:
    provider = MockEnergyProvider()
    history = provider.get_energy_history(uuid.uuid4(), days=5)

    assert len(history) == 5
    assert all(r.source.value == "MOCK" for r in history)


def test_mock_provider_market_price_matches_reference() -> None:
    provider = MockEnergyProvider()
    assert provider.get_market_price() == Decimal("0.10")
