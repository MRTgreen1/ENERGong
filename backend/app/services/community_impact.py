from decimal import Decimal

from sqlmodel import Session, col, func, select

from app.models import (
    CommunityEnergyStats,
    EnergyListing,
    EnergyRequest,
    ListingStatus,
    PeerType,
    PostcodeActivity,
    Transaction,
    TransactionStatus,
    TransactionType,
    UserProfile,
)

_ACTIVE_LISTING_STATUSES = (ListingStatus.ACTIVE, ListingStatus.PARTIALLY_FILLED)


def _energy_traded_kwh(session: Session) -> Decimal:
    statement = select(func.coalesce(func.sum(Transaction.amount_kwh), 0)).where(
        Transaction.status == TransactionStatus.COMPLETED
    )
    return Decimal(session.exec(statement).one())


def _households_participating(session: Session) -> int:
    """Distinct users who bought or sold on a completed transaction."""
    buyers = select(Transaction.buyer_id).where(
        Transaction.status == TransactionStatus.COMPLETED
    )
    sellers = select(Transaction.seller_id).where(
        Transaction.status == TransactionStatus.COMPLETED,
        col(Transaction.seller_id).is_not(None),
    )
    buyer_ids = set(session.exec(buyers).all())
    seller_ids = set(session.exec(sellers).all())
    return len(buyer_ids | seller_ids)


def _residential_buyers_without_solar(session: Session) -> int:
    statement = (
        select(func.count(func.distinct(Transaction.buyer_id)))
        .select_from(Transaction)
        .join(UserProfile, UserProfile.user_id == Transaction.buyer_id)  # type: ignore[arg-type]
        .where(
            Transaction.status == TransactionStatus.COMPLETED,
            col(UserProfile.has_rooftop_solar).is_(False),
        )
    )
    return session.exec(statement).one()


def _battery_energy_shared_kwh(session: Session) -> Decimal:
    statement = (
        select(func.coalesce(func.sum(Transaction.amount_kwh), 0))
        .select_from(Transaction)
        .join(EnergyListing, EnergyListing.id == Transaction.listing_id)  # type: ignore[arg-type]
        .where(
            Transaction.status == TransactionStatus.COMPLETED,
            Transaction.transaction_type == TransactionType.PEER_TRADE,
            EnergyListing.peer_type == PeerType.BATTERY,
        )
    )
    return Decimal(session.exec(statement).one())


def _energy_bank_requests(session: Session) -> int:
    return session.exec(select(func.count()).select_from(EnergyRequest)).one()


def _highest_supply_postcode(session: Session) -> PostcodeActivity | None:
    statement = (
        select(
            EnergyListing.postcode,
            func.sum(EnergyListing.remaining_kwh).label("total_kwh"),
        )
        .where(col(EnergyListing.status).in_(_ACTIVE_LISTING_STATUSES))
        .group_by(EnergyListing.postcode)
        .order_by(func.sum(EnergyListing.remaining_kwh).desc())
        .limit(1)
    )
    row = session.exec(statement).first()
    if row is None:
        return None
    postcode, total_kwh = row
    return PostcodeActivity(postcode=postcode, total_kwh=Decimal(total_kwh))


def _highest_demand_postcode(session: Session) -> PostcodeActivity | None:
    statement = (
        select(
            UserProfile.postcode,
            func.sum(Transaction.amount_kwh).label("total_kwh"),
        )
        .select_from(Transaction)
        .join(UserProfile, UserProfile.user_id == Transaction.buyer_id)  # type: ignore[arg-type]
        .where(
            Transaction.status == TransactionStatus.COMPLETED,
            Transaction.transaction_type == TransactionType.PEER_TRADE,
        )
        .group_by(UserProfile.postcode)
        .order_by(func.sum(Transaction.amount_kwh).desc())
        .limit(1)
    )
    row = session.exec(statement).first()
    if row is None:
        return None
    postcode, total_kwh = row
    return PostcodeActivity(postcode=postcode, total_kwh=Decimal(total_kwh))


def get_community_energy_stats(*, session: Session) -> CommunityEnergyStats:
    """Plain count/sum/group-by over existing tables — no modeling.

    Reviewer-facing impact summary for the Energy Bank "Community Energy"
    tab. See app/api/routes/community.py.
    """
    return CommunityEnergyStats(
        energy_traded_kwh=_energy_traded_kwh(session),
        households_participating=_households_participating(session),
        residential_buyers_without_solar=_residential_buyers_without_solar(session),
        battery_energy_shared_kwh=_battery_energy_shared_kwh(session),
        energy_bank_requests=_energy_bank_requests(session),
        highest_demand_postcode=_highest_demand_postcode(session),
        highest_supply_postcode=_highest_supply_postcode(session),
    )
