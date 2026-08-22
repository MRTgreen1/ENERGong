from decimal import Decimal

from fastapi.testclient import TestClient
from sqlmodel import Session

from app import crud, crud_energy_bank
from app.models import (
    EnergyRequestCreate,
    EnergyRequestStatus,
    RequestUrgency,
    UserCreate,
)
from tests.utils.user import create_random_user, user_authentication_headers
from tests.utils.utils import random_email, random_lower_string


def _create_ngo_headers(client: TestClient, db: Session) -> dict[str, str]:
    email = random_email()
    password = random_lower_string()
    crud.create_user(
        session=db,
        user_create=UserCreate(email=email, password=password, is_energy_bank=True),
    )
    return user_authentication_headers(client=client, email=email, password=password)


def _create_pending_request_id(db: Session) -> str:
    requester = create_random_user(db)
    request = crud_energy_bank.create_request(
        session=db,
        requester_id=requester.id,
        request_in=EnergyRequestCreate(
            amount_kwh=Decimal("5"), purpose="test", urgency=RequestUrgency.LOW
        ),
    )
    return str(request.id)


def test_ngo_can_approve_request(client: TestClient, db: Session) -> None:
    ngo_headers = _create_ngo_headers(client, db)
    request_id = _create_pending_request_id(db)

    response = client.post(
        f"/api/v1/ngo/requests/{request_id}/approve", headers=ngo_headers
    )

    assert response.status_code == 200
    assert response.json()["status"] == EnergyRequestStatus.APPROVED.value


def test_normal_user_cannot_approve(
    client: TestClient, db: Session, normal_user_token_headers: dict[str, str]
) -> None:
    request_id = _create_pending_request_id(db)

    response = client.post(
        f"/api/v1/ngo/requests/{request_id}/approve",
        headers=normal_user_token_headers,
    )

    assert response.status_code == 403


def test_ngo_can_reject_request(client: TestClient, db: Session) -> None:
    ngo_headers = _create_ngo_headers(client, db)
    request_id = _create_pending_request_id(db)

    response = client.post(
        f"/api/v1/ngo/requests/{request_id}/reject",
        headers=ngo_headers,
        json={"rejection_reason": "No supply available in this area"},
    )

    assert response.status_code == 200
    data = response.json()
    assert data["status"] == EnergyRequestStatus.REJECTED.value
    assert data["rejection_reason"] == "No supply available in this area"


def test_normal_user_cannot_reject(
    client: TestClient, db: Session, normal_user_token_headers: dict[str, str]
) -> None:
    request_id = _create_pending_request_id(db)

    response = client.post(
        f"/api/v1/ngo/requests/{request_id}/reject",
        headers=normal_user_token_headers,
        json={"rejection_reason": "test"},
    )

    assert response.status_code == 403
