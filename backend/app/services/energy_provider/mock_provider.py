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


def _profile_for(user_id: uuid.UUID) -> _MockProfile:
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
