import uuid

from sqlmodel import Session

from app import crud_battery, crud_energy_credits, crud_listings, crud_transactions
from app.models import (
    DashboardSummary,
    EnergyListingPublic,
    PeerType,
    TransactionPublic,
)
from app.services.energy_calculations import calculate_deficit, calculate_surplus
from app.services.energy_provider import get_energy_provider
from app.services.marketplace import get_available_energy_for_seller


def get_dashboard_summary(*, session: Session, user_id: uuid.UUID) -> DashboardSummary:
    reading = get_energy_provider().get_current_energy(user_id)
    surplus = calculate_surplus(reading.generation_kwh, reading.usage_kwh)
    deficit = calculate_deficit(reading.generation_kwh, reading.usage_kwh)
    # Any non-BATTERY peer_type is equivalent here — it only selects the
    # solar pool rather than the battery pool.
    available = get_available_energy_for_seller(
        session=session, seller_id=user_id, peer_type=PeerType.RESIDENTIAL
    )

    active_listings = crud_listings.list_active_listings_for_seller(
        session=session, seller_id=user_id
    )
    recent_transactions = crud_transactions.list_user_transactions(
        session=session, user_id=user_id, limit=10
    )
    energy_balance = crud_energy_credits.get_energy_balance(
        session=session, owner_id=user_id
    )

    battery = crud_battery.get_battery_state(session=session, user_id=user_id)
    stored_energy_kwh = None
    available_stored_energy_kwh = None
    if battery is not None:
        stored_energy_kwh = battery.available_storage_kwh
        available_stored_energy_kwh = get_available_energy_for_seller(
            session=session, seller_id=user_id, peer_type=PeerType.BATTERY
        )

    return DashboardSummary(
        generation_kwh=reading.generation_kwh,
        export_kwh=reading.export_kwh,
        usage_kwh=reading.usage_kwh,
        import_kwh=reading.import_kwh,
        surplus_kwh=surplus,
        deficit_kwh=deficit,
        available_energy_kwh=available,
        energy_balance_kwh=energy_balance,
        active_listings=[
            EnergyListingPublic.model_validate(listing) for listing in active_listings
        ],
        recent_transactions=[
            TransactionPublic.model_validate(txn) for txn in recent_transactions
        ],
        stored_energy_kwh=stored_energy_kwh,
        available_stored_energy_kwh=available_stored_energy_kwh,
    )
