from fastapi.testclient import TestClient


def test_dashboard_returns_expected_data(
    client: TestClient, normal_user_token_headers: dict[str, str]
) -> None:
    response = client.get("/api/v1/dashboard", headers=normal_user_token_headers)
    assert response.status_code == 200

    data = response.json()
    for field in (
        "generation_kwh",
        "export_kwh",
        "usage_kwh",
        "import_kwh",
        "surplus_kwh",
        "deficit_kwh",
        "available_energy_kwh",
        "energy_balance_kwh",
        "active_listings",
        "recent_transactions",
    ):
        assert field in data

    assert isinstance(data["active_listings"], list)
    assert isinstance(data["recent_transactions"], list)


def test_dashboard_requires_auth(client: TestClient) -> None:
    response = client.get("/api/v1/dashboard")
    assert response.status_code == 401
