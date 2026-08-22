from fastapi.testclient import TestClient

from app.core.config import settings

_VALID_PROFILE = {
    "postcode": "2500",
    "suburb": "Wollongong",
    "housing_type": "HOUSE",
    "energy_source": "SOLAR",
    "has_rooftop_solar": True,
    "has_battery": False,
}


def test_read_profile_requires_auth(client: TestClient) -> None:
    response = client.get(f"{settings.API_V1_STR}/profile/me")
    assert response.status_code == 401


def test_read_profile_returns_null_before_creation(
    client: TestClient, normal_user_token_headers: dict[str, str]
) -> None:
    response = client.get(
        f"{settings.API_V1_STR}/profile/me", headers=normal_user_token_headers
    )
    assert response.status_code == 200
    assert response.json() is None


def test_put_profile_creates_then_updates(
    client: TestClient, normal_user_token_headers: dict[str, str]
) -> None:
    create_response = client.put(
        f"{settings.API_V1_STR}/profile/me",
        headers=normal_user_token_headers,
        json=_VALID_PROFILE,
    )
    assert create_response.status_code == 200
    created = create_response.json()
    assert created["postcode"] == "2500"
    assert created["suburb"] == "Wollongong"
    assert created["housing_type"] == "HOUSE"
    assert created["energy_source"] == "SOLAR"

    update_response = client.put(
        f"{settings.API_V1_STR}/profile/me",
        headers=normal_user_token_headers,
        json={**_VALID_PROFILE, "suburb": "Dapto", "postcode": "2512"},
    )
    assert update_response.status_code == 200
    updated = update_response.json()
    # Same row updated in place, not a second one.
    assert updated["id"] == created["id"]
    assert updated["suburb"] == "Dapto"
    assert updated["postcode"] == "2512"

    read_response = client.get(
        f"{settings.API_V1_STR}/profile/me", headers=normal_user_token_headers
    )
    assert read_response.json()["suburb"] == "Dapto"


def test_put_profile_rejects_invalid_postcode(
    client: TestClient, normal_user_token_headers: dict[str, str]
) -> None:
    response = client.put(
        f"{settings.API_V1_STR}/profile/me",
        headers=normal_user_token_headers,
        json={**_VALID_PROFILE, "postcode": "not-a-postcode"},
    )
    assert response.status_code == 422


def test_user_without_profile_can_still_use_dashboard(
    client: TestClient, superuser_token_headers: dict[str, str]
) -> None:
    """A user with no Community Profile row must not break other endpoints."""
    response = client.get(
        f"{settings.API_V1_STR}/dashboard", headers=superuser_token_headers
    )
    assert response.status_code == 200

    me_response = client.get(
        f"{settings.API_V1_STR}/users/me", headers=superuser_token_headers
    )
    assert me_response.status_code == 200
