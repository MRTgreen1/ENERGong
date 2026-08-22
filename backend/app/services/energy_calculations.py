from decimal import Decimal

_ZERO = Decimal("0")


def calculate_surplus(generation_kwh: Decimal, usage_kwh: Decimal) -> Decimal:
    """Energy left over after own usage. Never negative."""
    return max(generation_kwh - usage_kwh, _ZERO)


def calculate_deficit(generation_kwh: Decimal, usage_kwh: Decimal) -> Decimal:
    """Energy short of own usage. Never negative."""
    return max(usage_kwh - generation_kwh, _ZERO)


def get_available_energy_to_trade(
    source_kwh: Decimal, active_listings_kwh: Decimal
) -> Decimal:
    """Energy still free to list, given what's already listed.

    Same formula for both sources: solar surplus minus active listings, or
    battery stored energy minus active listings. Never negative.
    """
    return max(source_kwh - active_listings_kwh, _ZERO)
