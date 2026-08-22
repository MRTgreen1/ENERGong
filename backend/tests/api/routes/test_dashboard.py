from datetime import datetime, timezone
from decimal import Decimal

from fastapi.testclient import TestClient
from sqlmodel import Session

from app import crud
from app.models import EnergyReading, UserCreate
from tests.utils.user import user_authentication_headers
from tests.utils.utils import random_email, random_lower_string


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


def test_dashboard_history_requires_auth(client: TestClient) -> None:
    response = client.get("/api/v1/dashboard/history")
    assert response.status_code == 401


def test_dashboard_history_empty_for_user_with_no_readings(
    client: TestClient, normal_user_token_headers: dict[str, str]
) -> None:
    response = client.get(
        "/api/v1/dashboard/history", headers=normal_user_token_headers
    )
    assert response.status_code == 200
    assert response.json() == []


def test_dashboard_history_returns_latest_day_in_order(
    client: TestClient, db: Session
) -> None:
    email = random_email()
    password = random_lower_string()
    user = crud.create_user(
        session=db, user_create=UserCreate(email=email, password=password)
    )
    headers = user_authentication_headers(client=client, email=email, password=password)

    # An older day that must NOT be returned, plus three readings from the
    # most recent day, seeded out of order to prove the endpoint sorts them.
    db.add_all(
        [
            EnergyReading(
                user_id=user.id,
                timestamp=datetime(2026, 1, 14, 12, 0, tzinfo=timezone.utc),
                generation_kwh=Decimal("9"),
                usage_kwh=Decimal("9"),
                import_kwh=Decimal("0"),
                export_kwh=Decimal("0"),
            ),
            EnergyReading(
                user_id=user.id,
                timestamp=datetime(2026, 1, 15, 12, 0, tzinfo=timezone.utc),
                generation_kwh=Decimal("5.2"),
                usage_kwh=Decimal("1.1"),
                import_kwh=Decimal("0"),
                export_kwh=Decimal("4.1"),
            ),
            EnergyReading(
                user_id=user.id,
                timestamp=datetime(2026, 1, 15, 6, 0, tzinfo=timezone.utc),
                generation_kwh=Decimal("0.1"),
                usage_kwh=Decimal("0.8"),
                import_kwh=Decimal("0.7"),
                export_kwh=Decimal("0"),
            ),
            EnergyReading(
                user_id=user.id,
                timestamp=datetime(2026, 1, 15, 18, 0, tzinfo=timezone.utc),
                generation_kwh=Decimal("0.5"),
                usage_kwh=Decimal("1.4"),
                import_kwh=Decimal("0.9"),
                export_kwh=Decimal("0"),
            ),
        ]
    )
    db.commit()

    response = client.get("/api/v1/dashboard/history", headers=headers)
    assert response.status_code == 200

    data = response.json()
    assert len(data) == 3
    timestamps = [row["timestamp"] for row in data]
    assert timestamps == sorted(timestamps)
    assert data[0]["generation_kwh"] == "0.100"
    assert data[1]["generation_kwh"] == "5.200"
