import uuid
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from decimal import Decimal

from app.models import DataQuality, EnergyReadingCreate, EnergyReadingSource, PeerType
from app.services.pricing import get_reference_price


@dataclass(frozen=True)
class _MockProfile:
    peer_type: PeerType
    generation_kwh: Decimal
    usage_kwh: Decimal
    battery_storage_kwh: Decimal


# Five deterministic personas covering every peer type plus a battery holder.
# Order matters: a user_id is pinned to one of these by a stable hash below.
_PROFILES: list[_MockProfile] = [
    # residential solar producer, generation > usage -> surplus
    _MockProfile(PeerType.RESIDENTIAL, Decimal("12.0"), Decimal("5.0"), Decimal("0")),
    # residential buyer, usage > generation -> deficit
    _MockProfile(PeerType.RESIDENTIAL, Decimal("1.0"), Decimal("8.0"), Decimal("0")),
    # commercial producer
    _MockProfile(PeerType.COMMERCIAL, Decimal("80.0"), Decimal("30.0"), Decimal("0")),
    # industrial producer
    _MockProfile(PeerType.INDUSTRIAL, Decimal("500.0"), Decimal("200.0"), Decimal("0")),
    # battery holder with stored energy available to share
    _MockProfile(PeerType.BATTERY, Decimal("0"), Decimal("3.0"), Decimal("20.0")),
]


# ---------------------------------------------------------------------------
# Fixed identities for the hackathon demo cast (see app/initial_data.py).
# Pinned here — rather than left to the hash below — so the seed script can
# create users with these exact ids and know in advance which persona (and
# therefore which surplus/deficit numbers) each one will resolve to. Checked
# before the hash fallback; every other user_id is unaffected.
# ---------------------------------------------------------------------------

DEMO_SOLAR_USER_ID = uuid.UUID("d0000000-0000-4000-8000-000000000001")
DEMO_BUYER_USER_ID = uuid.UUID("d0000000-0000-4000-8000-000000000002")
DEMO_BATTERY_USER_ID = uuid.UUID("d0000000-0000-4000-8000-000000000003")
DEMO_COMMERCIAL_USER_ID = uuid.UUID("d0000000-0000-4000-8000-000000000004")
DEMO_INDUSTRIAL_USER_ID = uuid.UUID("d0000000-0000-4000-8000-000000000005")
DEMO_WOMBARRA_USER_ID = uuid.UUID("d0000000-0000-4000-8000-000000000006")

_DEMO_PROFILES: dict[uuid.UUID, _MockProfile] = {
    # Alice Solar — high daytime generation, comfortable surplus.
    DEMO_SOLAR_USER_ID: _MockProfile(
        PeerType.RESIDENTIAL, Decimal("18.0"), Decimal("6.5"), Decimal("0")
    ),
    # Bob Energy — little/no solar, higher usage -> frequent deficit.
    DEMO_BUYER_USER_ID: _MockProfile(
        PeerType.RESIDENTIAL, Decimal("0.8"), Decimal("14.0"), Decimal("0")
    ),
    # Wollongong Community Battery — no generation/usage of its own; storage
    # lives in BatteryState, not here (battery_storage_kwh is unused below).
    DEMO_BATTERY_USER_ID: _MockProfile(
        PeerType.BATTERY, Decimal("0"), Decimal("0"), Decimal("0")
    ),
    # Wollongong Solar Business — bigger surplus than the residential seller.
    DEMO_COMMERCIAL_USER_ID: _MockProfile(
        PeerType.COMMERCIAL, Decimal("45.0"), Decimal("14.0"), Decimal("0")
    ),
    # Wollongong Industry — large, consistent consumption, little generation.
    DEMO_INDUSTRIAL_USER_ID: _MockProfile(
        PeerType.INDUSTRIAL, Decimal("2.0"), Decimal("60.0"), Decimal("0")
    ),
    # Wombarra Community Solar — postcode 2515, feeds the Community Energy
    # Map's "EnerGong live data" panel with a real (non-empty) listing.
    DEMO_WOMBARRA_USER_ID: _MockProfile(
        PeerType.RESIDENTIAL, Decimal("9.0"), Decimal("3.5"), Decimal("0")
    ),
}


def _profile_for(user_id: uuid.UUID) -> _MockProfile:
    demo_profile = _DEMO_PROFILES.get(user_id)
    if demo_profile is not None:
        return demo_profile
    index = sum(user_id.bytes) % len(_PROFILES)
    return _PROFILES[index]


class MockEnergyProvider:
    """Deterministic, offline energy data. The default provider."""

    def get_current_energy(self, user_id: uuid.UUID) -> EnergyReadingCreate:
        return self._reading_for(user_id, datetime.now(timezone.utc))

    def get_energy_history(
        self, user_id: uuid.UUID, days: int = 7
    ) -> list[EnergyReadingCreate]:
        now = datetime.now(timezone.utc)
        return [
            self._reading_for(user_id, now - timedelta(days=offset))
            for offset in range(days)
        ]

    def get_market_price(self) -> Decimal:
        return get_reference_price()

    def get_mock_battery_storage(self, user_id: uuid.UUID) -> Decimal:
        """Deterministic stored-energy seed for the battery persona.

        Not part of the EnergyProvider interface — battery storage is
        tracked in BatteryState, not in energy readings. This just gives
        callers (e.g. a seed script) a number to seed BatteryState with.
        """
        return _profile_for(user_id).battery_storage_kwh

    def _reading_for(
        self, user_id: uuid.UUID, timestamp: datetime
    ) -> EnergyReadingCreate:
        profile = _profile_for(user_id)
        export_kwh = max(profile.generation_kwh - profile.usage_kwh, Decimal("0"))
        import_kwh = max(profile.usage_kwh - profile.generation_kwh, Decimal("0"))
        return EnergyReadingCreate(
            user_id=user_id,
            timestamp=timestamp,
            generation_kwh=profile.generation_kwh,
            usage_kwh=profile.usage_kwh,
            export_kwh=export_kwh,
            import_kwh=import_kwh,
            reference_price_per_kwh=get_reference_price(),
            source=EnergyReadingSource.MOCK,
            data_quality=DataQuality.ESTIMATED,
        )
