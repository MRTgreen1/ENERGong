import uuid
from decimal import Decimal

from sqlmodel import Session, col, func, select

from app.models import EnergyListing, EnergyListingCreate, ListingStatus, PeerType

_ACTIVE_STATUSES = (ListingStatus.ACTIVE, ListingStatus.PARTIALLY_FILLED)


def create_listing(
    *, session: Session, seller_id: uuid.UUID, listing_in: EnergyListingCreate
) -> EnergyListing:
    listing = EnergyListing(
        seller_id=seller_id,
        amount_kwh=listing_in.amount_kwh,
        remaining_kwh=listing_in.amount_kwh,
        price_per_kwh=listing_in.price_per_kwh,
        peer_type=listing_in.peer_type,
        postcode=listing_in.postcode,
    )
    session.add(listing)
    session.commit()
    session.refresh(listing)
    return listing


def get_listing(*, session: Session, listing_id: uuid.UUID) -> EnergyListing | None:
    return session.get(EnergyListing, listing_id)


def list_active_listings(
    *, session: Session, skip: int = 0, limit: int = 100
) -> list[EnergyListing]:
    statement = (
        select(EnergyListing)
        .where(col(EnergyListing.status).in_(_ACTIVE_STATUSES))
        .order_by(col(EnergyListing.created_at).desc())
        .offset(skip)
        .limit(limit)
    )
    return list(session.exec(statement).all())


def cancel_listing(*, session: Session, listing: EnergyListing) -> EnergyListing:
    listing.status = ListingStatus.CANCELLED
    session.add(listing)
    session.commit()
    session.refresh(listing)
    return listing


def list_active_listings_for_seller(
    *, session: Session, seller_id: uuid.UUID
) -> list[EnergyListing]:
    statement = (
        select(EnergyListing)
        .where(
            EnergyListing.seller_id == seller_id,
            col(EnergyListing.status).in_(_ACTIVE_STATUSES),
        )
        .order_by(col(EnergyListing.created_at).desc())
    )
    return list(session.exec(statement).all())


def find_suitable_listings(
    *, session: Session, amount_kwh: Decimal, postcode: str | None = None
) -> list[EnergyListing]:
    """Active listings that alone could cover amount_kwh, cheapest first."""
    statement = select(EnergyListing).where(
        col(EnergyListing.status).in_(_ACTIVE_STATUSES),
        EnergyListing.remaining_kwh >= amount_kwh,
    )
    if postcode:
        statement = statement.where(EnergyListing.postcode == postcode)
    statement = statement.order_by(col(EnergyListing.price_per_kwh).asc())
    return list(session.exec(statement).all())


def sum_active_remaining_kwh(
    *, session: Session, seller_id: uuid.UUID, battery: bool
) -> Decimal:
    """Total remaining_kwh already committed to the seller's own active listings.

    Scoped to the battery pool (peer_type == BATTERY) or the solar pool
    (everything else) since those draw from different energy sources.
    """
    statement = select(func.coalesce(func.sum(EnergyListing.remaining_kwh), 0)).where(
        EnergyListing.seller_id == seller_id,
        col(EnergyListing.status).in_(_ACTIVE_STATUSES),
    )
    if battery:
        statement = statement.where(EnergyListing.peer_type == PeerType.BATTERY)
    else:
        statement = statement.where(EnergyListing.peer_type != PeerType.BATTERY)
    return Decimal(session.exec(statement).one())
