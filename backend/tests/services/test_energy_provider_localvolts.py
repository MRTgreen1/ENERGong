import uuid
from decimal import Decimal
from typing import Any

import httpx
import pytest

from app.services.energy_provider.localvolts_provider import (
    LocalvoltsProvider,
    LocalvoltsUnavailableError,
)


class _FakeResponse:
    def __init__(self, json_data: dict[str, Any]) -> None:
        self._json = json_data

    def raise_for_status(self) -> None:
        pass

    def json(self) -> dict[str, Any]:
        return self._json


def test_localvolts_provider_parses_mocked_response(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    user_id = uuid.uuid4()
    payload = {
        "timestamp": "2026-01-01T00:00:00+00:00",
        "generationKwh": "5.5",
        "usageKwh": "2.0",
        "exportKwh": "3.5",
        "importKwh": "0",
        "pricePerKwh": "0.11",
    }

    def fake_get(_url: str, **_kwargs: Any) -> _FakeResponse:
        return _FakeResponse(payload)

    monkeypatch.setattr(httpx, "get", fake_get)

    reading = LocalvoltsProvider().get_current_energy(user_id)

    assert reading.user_id == user_id
    assert reading.generation_kwh == Decimal("5.5")
    assert reading.usage_kwh == Decimal("2.0")
    assert reading.reference_price_per_kwh == Decimal("0.11")
    assert reading.source.value == "LOCALVOLTS"


def test_localvolts_provider_raises_gracefully_when_unavailable(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    def fake_get(_url: str, **_kwargs: Any) -> _FakeResponse:
        raise httpx.ConnectError("connection refused")

    monkeypatch.setattr(httpx, "get", fake_get)

    with pytest.raises(LocalvoltsUnavailableError):
        LocalvoltsProvider().get_current_energy(uuid.uuid4())


def test_localvolts_provider_raises_on_malformed_response(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    def fake_get(_url: str, **_kwargs: Any) -> _FakeResponse:
        return _FakeResponse({"unexpected": "shape"})

    monkeypatch.setattr(httpx, "get", fake_get)

    with pytest.raises(LocalvoltsUnavailableError):
        LocalvoltsProvider().get_current_energy(uuid.uuid4())
