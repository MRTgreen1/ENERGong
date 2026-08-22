from app.models import (
    CommunityPriorityReason,
    CommunityPriorityTier,
    EnergyListing,
    EnergyReadingCreate,
    ListingCommunityPriority,
    PeerType,
    UserProfile,
)
from app.services.energy_calculations import calculate_deficit

_HIGH_THRESHOLD = 5
_MEDIUM_THRESHOLD = 3

# Points are fixed and enumerable on purpose — this is a prototype equity
# mechanism, not a scored/weighted model. Anyone can read this function and
# know exactly why a listing ranked where it did.
_NO_ROOFTOP_SOLAR_POINTS = 3
_ENERGY_DEFICIT_POINTS = 2
_LOCAL_POSTCODE_POINTS = 2
_COMMUNITY_SOURCE_POINTS = 1

_COMMUNITY_SOURCE_TYPES = (PeerType.RESIDENTIAL, PeerType.BATTERY)


def score_listing(
    *,
    listing: EnergyListing,
    buyer_profile: UserProfile | None,
    buyer_reading: EnergyReadingCreate,
) -> ListingCommunityPriority:
    """A transparent, additive Community Priority score for one buyer/listing pair.

    A buyer without a Community Profile yet simply scores 0 on the two
    profile-dependent factors rather than erroring — the feature degrades
    gracefully instead of requiring the profile to be filled in.
    """
    reasons: list[CommunityPriorityReason] = []
    score = 0

    if buyer_profile is not None and not buyer_profile.has_rooftop_solar:
        score += _NO_ROOFTOP_SOLAR_POINTS
        reasons.append(CommunityPriorityReason.NO_ROOFTOP_SOLAR)

    if calculate_deficit(buyer_reading.generation_kwh, buyer_reading.usage_kwh) > 0:
        score += _ENERGY_DEFICIT_POINTS
        reasons.append(CommunityPriorityReason.ENERGY_DEFICIT)

    if buyer_profile is not None and buyer_profile.postcode == listing.postcode:
        score += _LOCAL_POSTCODE_POINTS
        reasons.append(CommunityPriorityReason.LOCAL_POSTCODE)

    if listing.peer_type in _COMMUNITY_SOURCE_TYPES:
        score += _COMMUNITY_SOURCE_POINTS
        reasons.append(CommunityPriorityReason.COMMUNITY_SOURCE)

    if score >= _HIGH_THRESHOLD:
        tier = CommunityPriorityTier.HIGH
    elif score >= _MEDIUM_THRESHOLD:
        tier = CommunityPriorityTier.MEDIUM
    else:
        tier = CommunityPriorityTier.STANDARD

    return ListingCommunityPriority(
        listing_id=listing.id, score=score, tier=tier, reasons=reasons
    )
