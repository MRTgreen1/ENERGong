import logging
import uuid
from decimal import Decimal

from sqlmodel import Session

from app import crud, crud_battery, crud_energy_bank, crud_listings
from app.core.db import engine, init_db
from app.models import (
    BatteryState,
    EnergyListingCreate,
    EnergyRequestCreate,
    PeerType,
    RequestUrgency,
    User,
    UserCreate,
)

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Demo accounts only — not a real credential, fine to keep in source.
DEMO_PASSWORD = "demopassword123"


def _get_or_create_demo_user(
    session: Session, *, email: str, full_name: str, is_energy_bank: bool = False
) -> User:
    user = crud.get_user_by_email(session=session, email=email)
    if user:
        return user
    return crud.create_user(
        session=session,
        user_create=UserCreate(
            email=email,
            password=DEMO_PASSWORD,
            full_name=full_name,
            is_energy_bank=is_energy_bank,
        ),
    )


def _seed_listing_if_none(
    session: Session,
    *,
    seller_id: uuid.UUID,
    amount_kwh: Decimal,
    price_per_kwh: Decimal,
    peer_type: PeerType,
    postcode: str,
) -> None:
    if crud_listings.list_active_listings_for_seller(
        session=session, seller_id=seller_id
    ):
        return
    crud_listings.create_listing(
        session=session,
        seller_id=seller_id,
        listing_in=EnergyListingCreate(
            amount_kwh=amount_kwh,
            price_per_kwh=price_per_kwh,
            peer_type=peer_type,
            postcode=postcode,
        ),
    )


def seed_demo_data(session: Session) -> None:
    """Deterministic demo fixtures for a hackathon walkthrough.

    Safe to call on every startup: each step checks whether its row(s)
    already exist and skips if so, rather than tracking a migration-style
    seed history.
    """
    solar_seller = _get_or_create_demo_user(
        session, email="solar-seller@example.com", full_name="Solar Seller"
    )
    buyer = _get_or_create_demo_user(
        session, email="buyer@example.com", full_name="Demo Buyer"
    )
    commercial_seller = _get_or_create_demo_user(
        session, email="commercial-seller@example.com", full_name="Commercial Seller"
    )
    industrial_seller = _get_or_create_demo_user(
        session, email="industrial-seller@example.com", full_name="Industrial Seller"
    )
    battery_user = _get_or_create_demo_user(
        session, email="battery-user@example.com", full_name="Battery User"
    )
    _get_or_create_demo_user(
        session,
        email="ngo@example.com",
        full_name="Energy Bank Reviewer",
        is_energy_bank=True,
    )

    if not crud_battery.get_battery_state(session=session, user_id=battery_user.id):
        session.add(
            BatteryState(user_id=battery_user.id, available_storage_kwh=Decimal("20"))
        )
        session.commit()

    _seed_listing_if_none(
        session,
        seller_id=solar_seller.id,
        amount_kwh=Decimal("10"),
        price_per_kwh=Decimal("0.10"),
        peer_type=PeerType.RESIDENTIAL,
        postcode="2000",
    )
    _seed_listing_if_none(
        session,
        seller_id=commercial_seller.id,
        amount_kwh=Decimal("50"),
        price_per_kwh=Decimal("0.10"),
        peer_type=PeerType.COMMERCIAL,
        postcode="2000",
    )
    _seed_listing_if_none(
        session,
        seller_id=industrial_seller.id,
        amount_kwh=Decimal("200"),
        price_per_kwh=Decimal("0.09"),
        peer_type=PeerType.INDUSTRIAL,
        postcode="2010",
    )
    _seed_listing_if_none(
        session,
        seller_id=battery_user.id,
        amount_kwh=Decimal("5"),
        price_per_kwh=Decimal("0.11"),
        peer_type=PeerType.BATTERY,
        postcode="2000",
    )

    if not crud_energy_bank.list_requests_for_user(session=session, user_id=buyer.id):
        crud_energy_bank.create_request(
            session=session,
            requester_id=buyer.id,
            request_in=EnergyRequestCreate(
                amount_kwh=Decimal("15"),
                purpose="Medical fridge power during an outage",
                urgency=RequestUrgency.HIGH,
            ),
        )


def init() -> None:
    with Session(engine) as session:
        init_db(session)
        seed_demo_data(session)


def main() -> None:
    logger.info("Creating initial data")
    init()
    logger.info("Initial data created")


if __name__ == "__main__":
    main()
