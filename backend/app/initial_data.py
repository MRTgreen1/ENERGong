import json
import logging
import math
import random
import uuid
from datetime import date, datetime, timedelta, timezone
from decimal import Decimal
from pathlib import Path

from sqlmodel import Session, func, select

from app import (
    crud,
    crud_battery,
    crud_energy_bank,
    crud_listings,
    crud_postcode_stats,
    crud_user_profile,
)
from app.core.db import engine, init_db
from app.core.security import get_password_hash
from app.models import (
    BatteryState,
    DataQuality,
    EnergyListingCreate,
    EnergyReading,
    EnergyReadingSource,
    EnergyRequestCreate,
    EnergySourceType,
    HousingType,
    PeerType,
    PostcodeEnergyStatsBase,
    RequestUrgency,
    Transaction,
    TransactionType,
    User,
    UserCreate,
    UserProfileCreate,
)
from app.services import marketplace
from app.services.energy_provider.mock_provider import (
    DEMO_BATTERY_USER_ID,
    DEMO_BUYER_USER_ID,
    DEMO_COMMERCIAL_USER_ID,
    DEMO_INDUSTRIAL_USER_ID,
    DEMO_SOLAR_USER_ID,
    DEMO_WOMBARRA_USER_ID,
)
from app.services.pricing import get_reference_price

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Demo accounts only — not a real credential, fine to keep in source.
DEMO_PASSWORD = "demopassword123"

# Fixed calendar day the smart-meter readings are generated for. Deterministic
# on purpose — reseeding never adds a second day of readings for the same
# user (see `_seed_readings_if_none`), so this doesn't need to track "today".
DEMO_READING_DATE = date(2026, 1, 15)

# Generated once by scripts/extract_postcode_energy_stats.py from the source
# spreadsheet — the running app never reads the spreadsheet itself.
POSTCODE_ENERGY_STATS_JSON = (
    Path(__file__).parent / "seed" / "postcode_energy_stats.json"
)

# Most demo listings sit in Wollongong (2500); the buyer/industrial personas
# (postcode 2530, Dapto's real postcode) never sell, so no listing postcode
# is needed for them — their Community Profile still records it, though
# (see `_seed_profile_if_none`). 2530 is also one of the 19 postcodes in the
# imported Wollongong LGA community energy dataset, so those two personas
# get real Local Energy Context data too, not just the 2500 accounts.
_POSTCODE_WOLLONGONG = "2500"
_SUBURB_WOLLONGONG = "Wollongong"
_POSTCODE_DAPTO = "2530"
_SUBURB_DAPTO = "Dapto"

# Wombarra — covers the area the Community Energy Map's extracted source
# data (data/wombarra.html) is drawn from. Also one of the 19 postcodes in
# the imported Wollongong LGA dataset, so this persona gets real Local
# Energy Context too, and their listing gives the map's "EnerGong live
# data" panel something non-empty to show.
_POSTCODE_WOMBARRA = "2515"
_SUBURB_WOMBARRA = "Wombarra"


def _get_or_create_demo_user(
    session: Session,
    *,
    user_id: uuid.UUID,
    email: str,
    full_name: str,
    is_energy_bank: bool = False,
) -> User:
    """Get-or-create a demo user with a pinned id.

    A pinned id (rather than the usual `uuid4()` default) is what lets
    `MockEnergyProvider` recognize these five accounts and hand back their
    scripted generation/usage numbers instead of a random persona.
    """
    existing = session.get(User, user_id)
    if existing:
        return existing
    user = User(
        id=user_id,
        email=email,
        full_name=full_name,
        is_energy_bank=is_energy_bank,
        hashed_password=get_password_hash(DEMO_PASSWORD),
    )
    session.add(user)
    session.commit()
    session.refresh(user)
    return user


def _seed_listing_if_none(
    session: Session,
    *,
    seller_id: uuid.UUID,
    amount_kwh: Decimal,
    price_per_kwh: Decimal,
    peer_type: PeerType,
    postcode: str,
) -> None:
    """Create the seller's one active demo listing, unless they already have one.

    Goes through `services.marketplace.create_listing` (not the raw CRUD
    helper) so the seed data has to pass the same price-band and
    available-energy validation a real listing would. Falls back to
    whatever's actually available rather than crashing the whole seed run
    if earlier demo purchases (through the real UI/API) have permanently
    used up some of a seller's surplus or battery charge — reseeding must
    stay safe to run repeatedly regardless of how much of the demo has
    already been played through.
    """
    if crud_listings.list_active_listings_for_seller(
        session=session, seller_id=seller_id
    ):
        return
    available = marketplace.get_available_energy_for_seller(
        session=session, seller_id=seller_id, peer_type=peer_type
    )
    if available <= 0:
        return
    marketplace.create_listing(
        session=session,
        seller_id=seller_id,
        listing_in=EnergyListingCreate(
            amount_kwh=min(amount_kwh, available),
            price_per_kwh=price_per_kwh,
            peer_type=peer_type,
            postcode=postcode,
        ),
    )


def _seed_profile_if_none(
    session: Session,
    *,
    user_id: uuid.UUID,
    postcode: str,
    suburb: str,
    housing_type: HousingType,
    energy_source: EnergySourceType,
    has_rooftop_solar: bool,
    has_battery: bool,
    willing_to_share_energy: bool,
) -> None:
    """Give a demo persona a Community Profile, unless they already have one."""
    if crud_user_profile.get_user_profile(session=session, user_id=user_id):
        return
    crud_user_profile.upsert_user_profile(
        session=session,
        user_id=user_id,
        profile_in=UserProfileCreate(
            postcode=postcode,
            suburb=suburb,
            housing_type=housing_type,
            energy_source=energy_source,
            has_rooftop_solar=has_rooftop_solar,
            has_battery=has_battery,
            willing_to_share_energy=willing_to_share_energy,
        ),
    )


def _has_demo_transaction_history(session: Session, *, buyer_id: uuid.UUID) -> bool:
    statement = (
        select(func.count())
        .select_from(Transaction)
        .where(
            Transaction.buyer_id == buyer_id,
            Transaction.transaction_type == TransactionType.PEER_TRADE,
        )
    )
    return bool(session.exec(statement).one())


def _seed_transaction_history(
    session: Session,
    *,
    solar_seller_id: uuid.UUID,
    battery_seller_id: uuid.UUID,
    buyer_id: uuid.UUID,
) -> None:
    """A small, deterministic trade history: solar sale, battery sale, grid sale.

    Runs once (guarded by `_has_demo_transaction_history`) and *before* the
    three headline active listings are created, so these one-off purchases
    can't eat into the amounts those listings are supposed to show.
    """
    if _has_demo_transaction_history(session, buyer_id=buyer_id):
        return

    solar_listing = marketplace.create_listing(
        session=session,
        seller_id=solar_seller_id,
        listing_in=EnergyListingCreate(
            amount_kwh=Decimal("3.0"),
            price_per_kwh=Decimal("0.11"),
            peer_type=PeerType.RESIDENTIAL,
            postcode=_POSTCODE_WOLLONGONG,
        ),
    )
    marketplace.purchase_listing(
        session=session,
        buyer_id=buyer_id,
        listing_id=solar_listing.id,
        amount_kwh=Decimal("3.0"),
    )

    battery_listing = marketplace.create_listing(
        session=session,
        seller_id=battery_seller_id,
        listing_in=EnergyListingCreate(
            amount_kwh=Decimal("1.0"),
            price_per_kwh=Decimal("0.12"),
            peer_type=PeerType.BATTERY,
            postcode=_POSTCODE_WOLLONGONG,
        ),
    )
    marketplace.purchase_listing(
        session=session,
        buyer_id=buyer_id,
        listing_id=battery_listing.id,
        amount_kwh=Decimal("1.0"),
    )

    marketplace.create_grid_sale(
        session=session,
        seller_id=solar_seller_id,
        amount_kwh=Decimal("2.0"),
        price_per_kwh=Decimal("0.10"),
    )


def _solar_weight(hour: float, *, has_solar: bool) -> float:
    """0 outside ~06:00-19:00; a smooth bell curve peaking near midday."""
    if not has_solar or hour < 6 or hour > 19:
        return 0.0
    x = (hour - 6) / (19 - 6) * math.pi
    return max(math.sin(x), 0.0)


def _usage_weight(hour: float) -> float:
    """Gentle variation around a flat baseline — present all day, never zero."""
    return 1.0 + 0.25 * math.sin((hour - 7) / 24 * 2 * math.pi)


def _generate_smart_meter_readings(
    *,
    user_id: uuid.UUID,
    daily_generation_kwh: Decimal,
    daily_usage_kwh: Decimal,
    has_solar: bool,
    rng_seed: int,
) -> list[EnergyReading]:
    """One deterministic day of 30-minute smart-meter readings for a user.

    Interval weights are normalized so the day's readings sum to
    (approximately, once jitter is applied) the same daily totals
    `MockEnergyProvider` reports live for this user — the persisted history
    and the live dashboard numbers tell the same story.
    """
    rng = random.Random(rng_seed)
    reference_price = get_reference_price()
    slots = 48  # 24h * 2 (30-minute intervals)

    raw_solar = [_solar_weight(i * 0.5, has_solar=has_solar) for i in range(slots)]
    raw_usage = [_usage_weight(i * 0.5) for i in range(slots)]
    solar_total = sum(raw_solar) or 1.0
    usage_total = sum(raw_usage)

    day_start = datetime(
        DEMO_READING_DATE.year,
        DEMO_READING_DATE.month,
        DEMO_READING_DATE.day,
        tzinfo=timezone.utc,
    )

    readings: list[EnergyReading] = []
    for i in range(slots):
        jitter_generation = 1 + rng.uniform(-0.08, 0.08)
        jitter_usage = 1 + rng.uniform(-0.15, 0.15)

        generation = (
            Decimal(
                str(
                    raw_solar[i]
                    / solar_total
                    * float(daily_generation_kwh)
                    * jitter_generation
                )
            )
            if raw_solar[i] > 0
            else Decimal("0")
        )
        usage = Decimal(
            str(raw_usage[i] / usage_total * float(daily_usage_kwh) * jitter_usage)
        )
        export_kwh = max(generation - usage, Decimal("0"))
        import_kwh = max(usage - generation, Decimal("0"))

        readings.append(
            EnergyReading(
                user_id=user_id,
                timestamp=day_start + timedelta(minutes=30 * i),
                generation_kwh=generation.quantize(Decimal("0.001")),
                usage_kwh=usage.quantize(Decimal("0.001")),
                export_kwh=export_kwh.quantize(Decimal("0.001")),
                import_kwh=import_kwh.quantize(Decimal("0.001")),
                reference_price_per_kwh=reference_price,
                source=EnergyReadingSource.MOCK,
                data_quality=DataQuality.ESTIMATED,
            )
        )
    return readings


def _seed_readings_if_none(
    session: Session,
    *,
    user_id: uuid.UUID,
    daily_generation_kwh: Decimal,
    daily_usage_kwh: Decimal,
    has_solar: bool,
    rng_seed: int,
) -> None:
    already_seeded = session.exec(
        select(func.count())
        .select_from(EnergyReading)
        .where(EnergyReading.user_id == user_id)
    ).one()
    if already_seeded:
        return
    readings = _generate_smart_meter_readings(
        user_id=user_id,
        daily_generation_kwh=daily_generation_kwh,
        daily_usage_kwh=daily_usage_kwh,
        has_solar=has_solar,
        rng_seed=rng_seed,
    )
    session.add_all(readings)
    session.commit()


def seed_demo_data(session: Session) -> None:
    """Deterministic demo fixtures for a hackathon walkthrough.

    Safe to call on every startup: each step checks whether its row(s)
    already exist and skips if so, rather than tracking a migration-style
    seed history. Order matters — user/battery setup, then transaction
    history, then the three headline active listings — see the docstrings
    on `_seed_transaction_history` and `BatteryState` below for why.
    """
    solar = _get_or_create_demo_user(
        session,
        user_id=DEMO_SOLAR_USER_ID,
        email="demo-solar@example.com",
        full_name="Alice Solar",
    )
    buyer = _get_or_create_demo_user(
        session,
        user_id=DEMO_BUYER_USER_ID,
        email="demo-buyer@example.com",
        full_name="Bob Energy",
    )
    battery = _get_or_create_demo_user(
        session,
        user_id=DEMO_BATTERY_USER_ID,
        email="demo-battery@example.com",
        full_name="Wollongong Community Battery",
    )
    commercial = _get_or_create_demo_user(
        session,
        user_id=DEMO_COMMERCIAL_USER_ID,
        email="demo-commercial@example.com",
        full_name="Wollongong Solar Business",
    )
    industrial = _get_or_create_demo_user(
        session,
        user_id=DEMO_INDUSTRIAL_USER_ID,
        email="demo-industrial@example.com",
        full_name="Wollongong Industry",
    )
    wombarra = _get_or_create_demo_user(
        session,
        user_id=DEMO_WOMBARRA_USER_ID,
        email="demo-wombarra@example.com",
        full_name="Wombarra Community Solar",
    )
    if crud.get_user_by_email(session=session, email="ngo@example.com") is None:
        crud.create_user(
            session=session,
            user_create=UserCreate(
                email="ngo@example.com",
                password=DEMO_PASSWORD,
                full_name="Energy Bank Reviewer",
                is_energy_bank=True,
            ),
        )

    # Community Profiles — grounds each demo persona in a real Wollongong-area
    # suburb. Bob's APARTMENT housing type is a deliberate, honest illustration
    # of the equity angle (apartment dwellers often can't get rooftop solar),
    # not an arbitrary choice.
    _seed_profile_if_none(
        session,
        user_id=solar.id,
        postcode=_POSTCODE_WOLLONGONG,
        suburb=_SUBURB_WOLLONGONG,
        housing_type=HousingType.HOUSE,
        energy_source=EnergySourceType.SOLAR,
        has_rooftop_solar=True,
        has_battery=False,
        willing_to_share_energy=True,
    )
    _seed_profile_if_none(
        session,
        user_id=buyer.id,
        postcode=_POSTCODE_DAPTO,
        suburb=_SUBURB_DAPTO,
        housing_type=HousingType.APARTMENT,
        energy_source=EnergySourceType.GRID_ONLY,
        has_rooftop_solar=False,
        has_battery=False,
        willing_to_share_energy=False,
    )
    _seed_profile_if_none(
        session,
        user_id=battery.id,
        postcode=_POSTCODE_WOLLONGONG,
        suburb=_SUBURB_WOLLONGONG,
        housing_type=HousingType.OTHER,
        energy_source=EnergySourceType.BATTERY,
        has_rooftop_solar=False,
        has_battery=True,
        willing_to_share_energy=True,
    )
    _seed_profile_if_none(
        session,
        user_id=commercial.id,
        postcode=_POSTCODE_WOLLONGONG,
        suburb=_SUBURB_WOLLONGONG,
        housing_type=HousingType.OTHER,
        energy_source=EnergySourceType.SOLAR,
        has_rooftop_solar=True,
        has_battery=False,
        willing_to_share_energy=True,
    )
    _seed_profile_if_none(
        session,
        user_id=industrial.id,
        postcode=_POSTCODE_DAPTO,
        suburb=_SUBURB_DAPTO,
        housing_type=HousingType.OTHER,
        energy_source=EnergySourceType.GRID_ONLY,
        has_rooftop_solar=False,
        has_battery=False,
        willing_to_share_energy=False,
    )
    _seed_profile_if_none(
        session,
        user_id=wombarra.id,
        postcode=_POSTCODE_WOMBARRA,
        suburb=_SUBURB_WOMBARRA,
        housing_type=HousingType.HOUSE,
        energy_source=EnergySourceType.SOLAR,
        has_rooftop_solar=True,
        has_battery=False,
        willing_to_share_energy=True,
    )

    # Battery state: 13.5 kWh capacity isn't modeled (BatteryState only
    # tracks what's available to trade), so we seed straight to ~9.0 stored
    # minus ~2.0 reserved = 7.0 kWh available. The transaction-history step
    # below sells 1.0 kWh of it, so we start one kWh higher and let that
    # purchase bring it down to the target — see `_seed_transaction_history`.
    if crud_battery.get_battery_state(session=session, user_id=battery.id) is None:
        session.add(
            BatteryState(user_id=battery.id, available_storage_kwh=Decimal("8.0"))
        )
        session.commit()

    _seed_transaction_history(
        session,
        solar_seller_id=solar.id,
        battery_seller_id=battery.id,
        buyer_id=buyer.id,
    )

    _seed_listing_if_none(
        session,
        seller_id=solar.id,
        amount_kwh=Decimal("5.0"),
        price_per_kwh=Decimal("0.11"),
        peer_type=PeerType.RESIDENTIAL,
        postcode=_POSTCODE_WOLLONGONG,
    )
    _seed_listing_if_none(
        session,
        seller_id=battery.id,
        amount_kwh=Decimal("4.0"),
        price_per_kwh=Decimal("0.12"),
        peer_type=PeerType.BATTERY,
        postcode=_POSTCODE_WOLLONGONG,
    )
    _seed_listing_if_none(
        session,
        seller_id=commercial.id,
        amount_kwh=Decimal("10.0"),
        price_per_kwh=Decimal("0.10"),
        peer_type=PeerType.COMMERCIAL,
        postcode=_POSTCODE_WOLLONGONG,
    )
    _seed_listing_if_none(
        session,
        seller_id=wombarra.id,
        amount_kwh=Decimal("4.0"),
        price_per_kwh=Decimal("0.11"),
        peer_type=PeerType.RESIDENTIAL,
        postcode=_POSTCODE_WOMBARRA,
    )

    if not crud_energy_bank.list_requests_for_user(session=session, user_id=buyer.id):
        crud_energy_bank.create_request(
            session=session,
            requester_id=buyer.id,
            request_in=EnergyRequestCreate(
                amount_kwh=Decimal("5.0"),
                purpose="Essential household electricity",
                urgency=RequestUrgency.HIGH,
            ),
        )

    # Smart-meter history: 30-minute readings for one deterministic day,
    # for every user whose generation/usage the mock provider drives (not
    # the battery — its storage lives in BatteryState, not readings).
    _seed_readings_if_none(
        session,
        user_id=solar.id,
        daily_generation_kwh=Decimal("18.0"),
        daily_usage_kwh=Decimal("6.5"),
        has_solar=True,
        rng_seed=1,
    )
    _seed_readings_if_none(
        session,
        user_id=buyer.id,
        daily_generation_kwh=Decimal("0.8"),
        daily_usage_kwh=Decimal("14.0"),
        has_solar=False,
        rng_seed=2,
    )
    _seed_readings_if_none(
        session,
        user_id=commercial.id,
        daily_generation_kwh=Decimal("45.0"),
        daily_usage_kwh=Decimal("14.0"),
        has_solar=True,
        rng_seed=3,
    )
    _seed_readings_if_none(
        session,
        user_id=industrial.id,
        daily_generation_kwh=Decimal("2.0"),
        daily_usage_kwh=Decimal("60.0"),
        has_solar=False,
        rng_seed=4,
    )
    _seed_readings_if_none(
        session,
        user_id=wombarra.id,
        daily_generation_kwh=Decimal("9.0"),
        daily_usage_kwh=Decimal("3.5"),
        has_solar=True,
        rng_seed=5,
    )


def seed_postcode_energy_stats(session: Session) -> None:
    """Import the (already-extracted) Wollongong LGA community energy dataset.

    Upserts by postcode — safe to call every startup, never duplicates, and
    picks up a re-extracted JSON (e.g. a corrected spreadsheet) on rerun.
    """
    rows = json.loads(POSTCODE_ENERGY_STATS_JSON.read_text())
    for row in rows:
        crud_postcode_stats.upsert(session=session, data=PostcodeEnergyStatsBase(**row))


def init() -> None:
    with Session(engine) as session:
        init_db(session)
        seed_demo_data(session)
        seed_postcode_energy_stats(session)


def main() -> None:
    logger.info("Creating initial data")
    init()
    logger.info("Initial data created")


if __name__ == "__main__":
    main()
