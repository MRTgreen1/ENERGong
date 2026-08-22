from fastapi.testclient import TestClient

from app.models import EnergyRequestStatus


def test_user_can_create_energy_bank_request(
    client: TestClient, normal_user_token_headers: dict[str, str]
) -> None:
    response = client.post(
        "/api/v1/energy-bank/requests",
        headers=normal_user_token_headers,
        json={
            "amount_kwh": "12.5",
            "purpose": "Keep the fridge running during an outage",
            "urgency": "HIGH",
        },
    )
    assert response.status_code == 200

    data = response.json()
    assert data["status"] == EnergyRequestStatus.PENDING.value
    assert data["amount_kwh"] == "12.5" or float(data["amount_kwh"]) == 12.5


def test_create_energy_bank_request_requires_auth(client: TestClient) -> None:
    response = client.post(
        "/api/v1/energy-bank/requests",
        json={"amount_kwh": "1", "purpose": "test", "urgency": "LOW"},
    )
    assert response.status_code == 401
