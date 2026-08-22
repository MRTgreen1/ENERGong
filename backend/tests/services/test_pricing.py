from decimal import Decimal

from app.services.pricing import get_price_band, get_reference_price, validate_price


def test_get_reference_price() -> None:
    assert get_reference_price() == Decimal("0.10")


def test_get_price_band_is_plus_minus_twenty_percent() -> None:
    minimum, maximum = get_price_band()
    assert minimum == Decimal("0.08")
    assert maximum == Decimal("0.12")


def test_validate_price_accepts_reference_and_band_edges() -> None:
    assert validate_price(Decimal("0.10")) is True
    assert validate_price(Decimal("0.08")) is True
    assert validate_price(Decimal("0.12")) is True


def test_validate_price_rejects_outside_band() -> None:
    assert validate_price(Decimal("0.07")) is False
    assert validate_price(Decimal("0.13")) is False
