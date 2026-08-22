import uuid
from datetime import datetime, timezone
from decimal import Decimal

from app.models import (
    CommunityPriorityReason,
    CommunityPriorityTier,
    EnergyListing,
    EnergyReadingCreate,
    EnergySourceType,
    HousingType,
    ListingStatus,
    PeerType,
    UserProfile,
)
from app.services.community_priority import score_listing


def _listing(
    peer_type: PeerType = PeerType.RESIDENTIAL, postcode: str = "2500"
) -> EnergyListing:
    return EnergyListing(
        id=uuid.uuid4(),
        seller_id=uuid.uuid4(),
        amount_kwh=Decimal("5"),
        remaining_kwh=Decimal("5"),
        price_per_kwh=Decimal("0.11"),
        peer_type=peer_type,
        postcode=postcode,
        status=ListingStatus.ACTIVE,
    )


def _profile(has_rooftop_solar: bool, postcode: str = "2500") -> UserProfile:
    return UserProfile(
        id=uuid.uuid4(),
        user_id=uuid.uuid4(),
        postcode=postcode,
        suburb="Wollongong",
        housing_type=HousingType.HOUSE,
        energy_source=EnergySourceType.GRID_ONLY,
        has_rooftop_solar=has_rooftop_solar,
        has_battery=False,
    )


def _reading(generation: str, usage: str) -> EnergyReadingCreate:
    return EnergyReadingCreate(
        user_id=uuid.uuid4(),
        timestamp=datetime.now(timezone.utc),
        generation_kwh=Decimal(generation),
        usage_kwh=Decimal(usage),
        export_kwh=Decimal("0"),
        import_kwh=Decimal("0"),
    )


def test_buyer_without_solar_scores_higher_than_buyer_with_solar() -> None:
    listing = _listing()
    reading = _reading("10", "5")  # surplus -> isolates the solar factor

    without_solar = score_listing(
        listing=listing,
        buyer_profile=_profile(has_rooftop_solar=False),
        buyer_reading=reading,
    )
    with_solar = score_listing(
        listing=listing,
        buyer_profile=_profile(has_rooftop_solar=True),
        buyer_reading=reading,
    )

    assert without_solar.score > with_solar.score
    assert CommunityPriorityReason.NO_ROOFTOP_SOLAR in without_solar.reasons
    assert CommunityPriorityReason.NO_ROOFTOP_SOLAR not in with_solar.reasons


def test_buyer_with_solar_still_participates() -> None:
    listing = _listing()
    reading = _reading("10", "5")

    result = score_listing(
        listing=listing,
        buyer_profile=_profile(has_rooftop_solar=True),
        buyer_reading=reading,
    )

    assert result.listing_id == listing.id
    assert result.score >= 0
    assert result.tier in (
        CommunityPriorityTier.HIGH,
        CommunityPriorityTier.MEDIUM,
        CommunityPriorityTier.STANDARD,
    )


def test_reasons_match_score_for_full_match() -> None:
    listing = _listing(peer_type=PeerType.BATTERY, postcode="2500")
    reading = _reading("1", "5")  # deficit
    profile = _profile(has_rooftop_solar=False, postcode="2500")

    result = score_listing(
        listing=listing, buyer_profile=profile, buyer_reading=reading
    )

    assert result.reasons == [
        CommunityPriorityReason.NO_ROOFTOP_SOLAR,
        CommunityPriorityReason.ENERGY_DEFICIT,
        CommunityPriorityReason.LOCAL_POSTCODE,
        CommunityPriorityReason.COMMUNITY_SOURCE,
    ]
    assert result.score == 3 + 2 + 2 + 1
    assert result.tier == CommunityPriorityTier.HIGH


def test_buyer_without_profile_degrades_gracefully() -> None:
    listing = _listing()
    reading = _reading("1", "5")  # deficit

    result = score_listing(listing=listing, buyer_profile=None, buyer_reading=reading)

    assert CommunityPriorityReason.ENERGY_DEFICIT in result.reasons
    assert CommunityPriorityReason.NO_ROOFTOP_SOLAR not in result.reasons
    assert CommunityPriorityReason.LOCAL_POSTCODE not in result.reasons
