from decimal import Decimal

from app.services.energy_calculations import (
    calculate_deficit,
    calculate_surplus,
    get_available_energy_to_trade,
)


def test_calculate_surplus_when_generation_exceeds_usage() -> None:
    assert calculate_surplus(Decimal("10"), Decimal("4")) == Decimal("6")


def test_calculate_surplus_floors_at_zero() -> None:
    assert calculate_surplus(Decimal("2"), Decimal("5")) == Decimal("0")


def test_calculate_deficit_when_usage_exceeds_generation() -> None:
    assert calculate_deficit(Decimal("2"), Decimal("5")) == Decimal("3")


def test_calculate_deficit_floors_at_zero() -> None:
    assert calculate_deficit(Decimal("10"), Decimal("4")) == Decimal("0")


def test_solar_available_energy_to_trade_subtracts_active_listings() -> None:
    surplus = calculate_surplus(Decimal("15"), Decimal("5"))  # 10
    available = get_available_energy_to_trade(surplus, Decimal("3"))
    assert available == Decimal("7")


def test_battery_available_energy_to_trade_subtracts_active_listings() -> None:
    stored = Decimal("20")
    available = get_available_energy_to_trade(stored, Decimal("12"))
    assert available == Decimal("8")


def test_available_energy_to_trade_never_negative() -> None:
    stored = Decimal("20")
    available = get_available_energy_to_trade(stored, Decimal("25"))
    assert available == Decimal("0")
