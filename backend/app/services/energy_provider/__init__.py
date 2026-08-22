from app.core.config import settings

from .base import EnergyProvider
from .localvolts_provider import LocalvoltsProvider, LocalvoltsUnavailableError
from .mock_provider import MockEnergyProvider

__all__ = [
    "EnergyProvider",
    "LocalvoltsProvider",
    "LocalvoltsUnavailableError",
    "MockEnergyProvider",
    "get_energy_provider",
]


def get_energy_provider() -> EnergyProvider:
    """Return the configured provider. Mock unless ENERGY_PROVIDER=localvolts."""
    if settings.ENERGY_PROVIDER == "localvolts":
        return LocalvoltsProvider()
    return MockEnergyProvider()
