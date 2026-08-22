import uuid
from datetime import datetime
from decimal import Decimal, InvalidOperation
from typing import Any

import httpx

from app.core.config import settings
from app.models import DataQuality, EnergyReadingCreate, EnergyReadingSource
from app.services.pricing import get_reference_price


class LocalvoltsUnavailableError(Exception):
    """Localvolts could not be reached, or returned something we can't parse.

    Callers should catch this and fall back to MockEnergyProvider rather than
    let it crash the request — Localvolts is optional infrastructure.
    """


class LocalvoltsProvider:
    """Thin adapter over the Localvolts API.

    All Localvolts-specific HTTP and response-parsing details are isolated
    here. Nothing outside this module knows Localvolts' request/response
    shape, and credentials never leave this module (not returned, not
    logged).
    """

    def __init__(self) -> None:
        self._base_url = settings.LOCALVOLTS_BASE_URL.rstrip("/")
        self._api_key = settings.LOCALVOLTS_API_KEY
        self._partner_id = settings.LOCALVOLTS_PARTNER_ID
        self._timeout = settings.LOCALVOLTS_TIMEOUT_SECONDS

    def get_current_energy(self, user_id: uuid.UUID) -> EnergyReadingCreate:
        payload = self._get(
            f"{self._base_url}/energy/current", {"userId": str(user_id)}
        )
        return self._parse_reading(user_id, payload)

    def get_energy_history(
        self, user_id: uuid.UUID, days: int = 7
    ) -> list[EnergyReadingCreate]:
        payload = self._get(
            f"{self._base_url}/energy/history",
            {"userId": str(user_id), "days": days},
        )
        readings = payload.get("readings", [])
        if not isinstance(readings, list):
            raise LocalvoltsUnavailableError("Malformed Localvolts history response")
        return [self._parse_reading(user_id, item) for item in readings]

    def get_market_price(self) -> Decimal:
        # No confirmed live market-price endpoint in the (2024) API guide —
        # fall back to the same reference price the rest of EnerGong uses.
        return get_reference_price()

    def _headers(self) -> dict[str, str]:
        return {
            "Authorization": f"Bearer {self._api_key}",
            "X-Partner-Id": self._partner_id or "",
        }

    def _get(self, url: str, params: dict[str, Any]) -> dict[str, Any]:
        try:
            response = httpx.get(
                url, params=params, headers=self._headers(), timeout=self._timeout
            )
            response.raise_for_status()
            payload: dict[str, Any] = response.json()
        except httpx.HTTPError as exc:
            raise LocalvoltsUnavailableError("Localvolts is unavailable") from exc
        except ValueError as exc:
            raise LocalvoltsUnavailableError(
                "Localvolts returned invalid JSON"
            ) from exc
        return payload

    def _parse_reading(
        self, user_id: uuid.UUID, payload: dict[str, Any]
    ) -> EnergyReadingCreate:
        try:
            price = payload.get("pricePerKwh")
            return EnergyReadingCreate(
                user_id=user_id,
                timestamp=datetime.fromisoformat(payload["timestamp"]),
                generation_kwh=Decimal(str(payload["generationKwh"])),
                usage_kwh=Decimal(str(payload["usageKwh"])),
                export_kwh=Decimal(str(payload.get("exportKwh", 0))),
                import_kwh=Decimal(str(payload.get("importKwh", 0))),
                reference_price_per_kwh=Decimal(str(price))
                if price is not None
                else None,
                source=EnergyReadingSource.LOCALVOLTS,
                data_quality=DataQuality.MEASURED,
            )
        except (KeyError, TypeError, ValueError, InvalidOperation) as exc:
            raise LocalvoltsUnavailableError("Malformed Localvolts response") from exc
