from decimal import Decimal

from sqlmodel import Session

from app import crud_listings
from app.models import EnergyListingPublic, EnergySourceResult


def find_energy_source(
    *, session: Session, amount_kwh: Decimal, postcode: str | None = None
) -> EnergySourceResult:
    """Search the marketplace first; only report Energy Bank as a fallback.

    Never creates an Energy Bank request itself — just tells the caller
    whether marketplace supply exists, or whether Energy Bank support is
    available so a user can decide to request it.
    """
    listings = crud_listings.find_suitable_listings(
        session=session, amount_kwh=amount_kwh, postcode=postcode
    )
    if listings:
        return EnergySourceResult(
            source="MARKETPLACE",
            listings=[
                EnergyListingPublic.model_validate(listing) for listing in listings
            ],
            message=f"Found {len(listings)} suitable marketplace listing(s).",
        )
    return EnergySourceResult(
        source="ENERGY_BANK",
        listings=[],
        message=(
            "No suitable marketplace supply found. Energy Bank support is "
            "available — submit a request if needed."
        ),
    )
