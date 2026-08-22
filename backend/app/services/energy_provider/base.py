import uuid
from decimal import Decimal
from typing import Protocol

from app.models import EnergyReadingCreate


class EnergyProvider(Protocol):
    """Normalized interface for wherever a user's energy data comes from.

    The rest of EnerGong talks to this interface only — never to a specific
    provider (e.g. Localvolts) directly.
    """

    def get_current_energy(self, user_id: uuid.UUID) -> EnergyReadingCreate: ...

    def get_energy_history(
        self, user_id: uuid.UUID, days: int = 7
    ) -> list[EnergyReadingCreate]: ...

    def get_market_price(self) -> Decimal: ...
