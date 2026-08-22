from decimal import Decimal

from app.core.config import settings


def get_reference_price() -> Decimal:
    return settings.REFERENCE_ENERGY_PRICE


def get_price_band() -> tuple[Decimal, Decimal]:
    """Return the (minimum, maximum) price per kWh allowed around the reference price."""
    reference = get_reference_price()
    band = reference * settings.PRICE_BAND_PERCENTAGE
    return reference - band, reference + band


def validate_price(price: Decimal) -> bool:
    minimum, maximum = get_price_band()
    return minimum <= price <= maximum


def get_network_fee() -> Decimal:
    return settings.NETWORK_FEE
