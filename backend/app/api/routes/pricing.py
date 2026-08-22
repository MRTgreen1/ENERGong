from typing import Any

from fastapi import APIRouter

from app.models import PricingBand, PricingReference
from app.services import pricing

router = APIRouter(prefix="/pricing", tags=["pricing"])


@router.get("/reference", response_model=PricingReference)
def read_reference_price() -> Any:
    """
    The reference price per kWh used to validate listing/grid-sale prices.
    """
    return PricingReference(reference_price_per_kwh=pricing.get_reference_price())


@router.get("/band", response_model=PricingBand)
def read_price_band() -> Any:
    """
    The allowed price-per-kWh band around the reference price.
    """
    minimum, maximum = pricing.get_price_band()
    return PricingBand(minimum_price_per_kwh=minimum, maximum_price_per_kwh=maximum)
