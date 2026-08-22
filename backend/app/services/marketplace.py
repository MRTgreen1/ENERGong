import uuid
from decimal import Decimal

from sqlmodel import Session, select

from app import crud_battery, crud_energy_credits, crud_listings
from app.models import (
    EnergyListing,
    EnergyListingCreate,
    ListingStatus,
    PeerType,
    Transaction,
    TransactionType,
)
from app.services.energy_calculations import (
    calculate_surplus,
    get_available_energy_to_trade,
)
from app.services.energy_provider import get_energy_provider
from app.services.pricing import get_network_fee, validate_price

_PURCHASABLE_STATUSES = (ListingStatus.ACTIVE, ListingStatus.PARTIALLY_FILLED)


def get_available_energy_for_seller(
    *, session: Session, seller_id: uuid.UUID, peer_type: PeerType
) -> Decimal:
    """How much a seller can still list, for the pool implied by peer_type.

    Battery listings draw from BatteryState.available_storage_kwh; every
    other peer type draws from current solar surplus. Either way it's the
    raw source minus whatever the seller already has actively listed.
    """
    is_battery = peer_type == PeerType.BATTERY
    active_kwh = crud_listings.sum_active_remaining_kwh(
        session=session, seller_id=seller_id, battery=is_battery
    )
    if is_battery:
        battery_state = crud_battery.get_battery_state(
            session=session, user_id=seller_id
        )
        source_kwh = (
            battery_state.available_storage_kwh if battery_state else Decimal("0")
        )
    else:
        reading = get_energy_provider().get_current_energy(seller_id)
        source_kwh = calculate_surplus(reading.generation_kwh, reading.usage_kwh)
    return get_available_energy_to_trade(source_kwh, active_kwh)


def create_listing(
    *, session: Session, seller_id: uuid.UUID, listing_in: EnergyListingCreate
) -> EnergyListing:
    if not validate_price(listing_in.price_per_kwh):
        raise ValueError("Price is outside the allowed band")

    available = get_available_energy_for_seller(
        session=session, seller_id=seller_id, peer_type=listing_in.peer_type
    )
    if listing_in.amount_kwh > available:
        raise ValueError("Not enough available energy to list that amount")

    return crud_listings.create_listing(
        session=session, seller_id=seller_id, listing_in=listing_in
    )


def purchase_listing(
    *, session: Session, buyer_id: uuid.UUID, listing_id: uuid.UUID, amount_kwh: Decimal
) -> Transaction:
    listing = session.exec(
        select(EnergyListing).where(EnergyListing.id == listing_id).with_for_update()
    ).first()
    if listing is None:
        raise LookupError("Listing not found")
    if listing.status not in _PURCHASABLE_STATUSES:
        raise ValueError("Listing is not available for purchase")
    if amount_kwh > listing.remaining_kwh:
        raise ValueError("Not enough energy remaining on this listing")

    battery_state = None
    if listing.peer_type == PeerType.BATTERY:
        battery_state = crud_battery.get_battery_state(
            session=session, user_id=listing.seller_id
        )
        available = (
            battery_state.available_storage_kwh if battery_state else Decimal("0")
        )
        if amount_kwh > available:
            raise ValueError("Seller does not have enough stored battery energy")

    # Validation is done — everything from here on mutates the session and
    # is committed together as one atomic purchase.
    energy_cost = (listing.price_per_kwh * amount_kwh).quantize(Decimal("0.0001"))
    network_fee = get_network_fee()

    transaction = Transaction(
        buyer_id=buyer_id,
        seller_id=listing.seller_id,
        listing_id=listing.id,
        transaction_type=TransactionType.PEER_TRADE,
        amount_kwh=amount_kwh,
        price_per_kwh=listing.price_per_kwh,
        energy_cost=energy_cost,
        network_fee=network_fee,
        total=energy_cost + network_fee,
    )
    session.add(transaction)

    listing.remaining_kwh -= amount_kwh
    listing.status = (
        ListingStatus.SOLD
        if listing.remaining_kwh == 0
        else ListingStatus.PARTIALLY_FILLED
    )
    session.add(listing)

    if battery_state is not None:
        battery_state.available_storage_kwh -= amount_kwh
        session.add(battery_state)

    # No ORM relationship() links EnergyCredit.transaction_id to Transaction,
    # so autoflush ordering can't infer the dependency — flush explicitly to
    # guarantee the transaction row exists before the credit references it.
    session.flush()

    crud_energy_credits.create_energy_credit(
        session=session,
        transaction_id=transaction.id,
        owner_id=buyer_id,
        amount_kwh=amount_kwh,
    )

    session.commit()
    session.refresh(transaction)
    return transaction


def create_grid_sale(
    *,
    session: Session,
    seller_id: uuid.UUID,
    amount_kwh: Decimal,
    price_per_kwh: Decimal,
) -> Transaction:
    if not validate_price(price_per_kwh):
        raise ValueError("Price is outside the allowed band")

    energy_cost = (price_per_kwh * amount_kwh).quantize(Decimal("0.0001"))
    network_fee = get_network_fee()

    transaction = Transaction(
        buyer_id=seller_id,
        transaction_type=TransactionType.GRID_SALE,
        amount_kwh=amount_kwh,
        price_per_kwh=price_per_kwh,
        energy_cost=energy_cost,
        network_fee=network_fee,
        total=energy_cost + network_fee,
    )
    session.add(transaction)
    session.flush()

    crud_energy_credits.create_energy_credit(
        session=session,
        transaction_id=transaction.id,
        owner_id=seller_id,
        amount_kwh=amount_kwh,
    )

    session.commit()
    session.refresh(transaction)
    return transaction
