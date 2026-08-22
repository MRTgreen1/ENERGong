from decimal import Decimal

from fastapi.testclient import TestClient
from sqlmodel import Session

from app import crud
from app.core.config import settings
from app.initial_data import seed_postcode_energy_stats
from app.models import BatteryState, EnergyListingCreate, PeerType, UserCreate
from app.services import marketplace
from tests.utils.utils import random_email, random_lower_string

# The full set of postcodes in the source spreadsheet — used to check the
# import loaded everything, without asserting an exact row count (the `db`
# fixture's table is shared for the whole test session, so other tests in
# this suite may add their own postcode rows to it).
_ALL_SPREADSHEET_POSTCODES = {
    "2500",
    "2502",
    "2505",
    "2506",
    "2508",
    "2515",
    "2516",
    "2517",
    "2518",
    "2519",
    "2520",
    "2521",
    "2522",
    "2525",
    "2526",
    "2527",
    "2528",
    "2529",
    "2530",
}


def test_list_postcodes_returns_seeded_data(client: TestClient, db: Session) -> None:
    seed_postcode_energy_stats(db)

    response = client.get(f"{settings.API_V1_STR}/community/postcodes")
    assert response.status_code == 200

    postcodes = {row["postcode"] for row in response.json()}
    assert _ALL_SPREADSHEET_POSTCODES <= postcodes


def test_read_known_postcode_returns_expected_data(
    client: TestClient, db: Session
) -> None:
    seed_postcode_energy_stats(db)

    response = client.get(f"{settings.API_V1_STR}/community/postcodes/2500")
    assert response.status_code == 200

    data = response.json()
    assert data["postcode"] == "2500"
    assert data["period"] == "2021/22"
    assert Decimal(data["total_mwh"]) == Decimal("436081.581")
    assert Decimal(data["domestic_mwh"]) == Decimal("80467.539")
    assert Decimal(data["commercial_mwh"]) == Decimal("58974.633")
    assert Decimal(data["industrial_mwh"]) == Decimal("288324.597")
    assert data["total_customers"] == 23385
    assert data["domestic_customers"] == 20289
    assert data["commercial_customers"] == 2905
    assert data["industrial_customers"] == 191

    # Simple, transparent derived metrics: plain division against the raw
    # figures above. Note domestic/commercial/industrial don't sum to 1 on
    # their own — "controlled load" is a real fourth category (kept as its
    # own raw field, `controlled_load_mwh`) that the brief's requested
    # metrics list doesn't include a share for.
    tolerance = Decimal("0.0001")
    assert abs(Decimal(data["domestic_share"]) - Decimal("0.1845")) < tolerance
    assert abs(Decimal(data["commercial_share"]) - Decimal("0.1352")) < tolerance
    assert abs(Decimal(data["industrial_share"]) - Decimal("0.6612")) < tolerance
    assert abs(Decimal(data["mwh_per_customer"]) - Decimal("18.6479")) < tolerance


def test_read_unknown_postcode_returns_404(client: TestClient, db: Session) -> None:
    seed_postcode_energy_stats(db)

    response = client.get(f"{settings.API_V1_STR}/community/postcodes/0000")
    assert response.status_code == 404


def test_read_postcode_with_zero_data_does_not_error(
    client: TestClient, db: Session
) -> None:
    """2520/2521/2522 are present in the source data with all-zero figures —
    a real (if empty) row, not a missing one, and must not divide by zero."""
    seed_postcode_energy_stats(db)

    response = client.get(f"{settings.API_V1_STR}/community/postcodes/2520")
    assert response.status_code == 200

    data = response.json()
    assert data["total_customers"] == 0
    assert Decimal(data["mwh_per_customer"]) == Decimal("0")
    assert Decimal(data["domestic_share"]) == Decimal("0")


def test_community_impact_requires_auth(client: TestClient) -> None:
    response = client.get(f"{settings.API_V1_STR}/community/impact")
    assert response.status_code == 401


def test_community_impact_forbidden_for_non_reviewer(
    client: TestClient, normal_user_token_headers: dict[str, str]
) -> None:
    response = client.get(
        f"{settings.API_V1_STR}/community/impact", headers=normal_user_token_headers
    )
    assert response.status_code == 403


def test_community_impact_reflects_a_new_battery_trade(
    client: TestClient, db: Session, superuser_token_headers: dict[str, str]
) -> None:
    before = client.get(
        f"{settings.API_V1_STR}/community/impact", headers=superuser_token_headers
    ).json()

    seller = crud.create_user(
        session=db,
        user_create=UserCreate(email=random_email(), password=random_lower_string()),
    )
    buyer = crud.create_user(
        session=db,
        user_create=UserCreate(email=random_email(), password=random_lower_string()),
    )
    db.add(BatteryState(user_id=seller.id, available_storage_kwh=Decimal("10")))
    db.commit()
    listing = marketplace.create_listing(
        session=db,
        seller_id=seller.id,
        listing_in=EnergyListingCreate(
            amount_kwh=Decimal("3"),
            price_per_kwh=Decimal("0.11"),
            peer_type=PeerType.BATTERY,
            postcode="2500",
        ),
    )
    marketplace.purchase_listing(
        session=db, buyer_id=buyer.id, listing_id=listing.id, amount_kwh=Decimal("3")
    )

    after = client.get(
        f"{settings.API_V1_STR}/community/impact", headers=superuser_token_headers
    ).json()

    assert Decimal(after["energy_traded_kwh"]) == Decimal(
        before["energy_traded_kwh"]
    ) + Decimal("3")
    assert Decimal(after["battery_energy_shared_kwh"]) == Decimal(
        before["battery_energy_shared_kwh"]
    ) + Decimal("3")
    assert after["households_participating"] >= before["households_participating"]
