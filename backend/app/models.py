import enum
import re
import uuid
from datetime import datetime, timezone
from decimal import Decimal
from typing import Literal

from pydantic import EmailStr, field_validator, model_validator
from sqlalchemy import CheckConstraint, DateTime, Numeric
from sqlmodel import Field, SQLModel


def get_datetime_utc() -> datetime:
    return datetime.now(timezone.utc)


# Shared properties
class UserBase(SQLModel):
    email: EmailStr = Field(unique=True, index=True, max_length=255)
    is_active: bool = True
    is_superuser: bool = False
    # NGO/Energy Bank reviewer flag. Same additive pattern as is_superuser —
    # not a full role system, just a second boolean a superuser can grant.
    is_energy_bank: bool = False
    full_name: str | None = Field(default=None, max_length=255)


# Properties to receive via API on creation
class UserCreate(UserBase):
    password: str = Field(min_length=8, max_length=128)


class UserRegister(SQLModel):
    email: EmailStr = Field(max_length=255)
    password: str = Field(min_length=8, max_length=128)
    full_name: str | None = Field(default=None, max_length=255)


# Properties to receive via API on update, all are optional
class UserUpdate(UserBase):
    email: EmailStr | None = Field(default=None, max_length=255)  # type: ignore[assignment]
    password: str | None = Field(default=None, min_length=8, max_length=128)


class UserUpdateMe(SQLModel):
    full_name: str | None = Field(default=None, max_length=255)
    email: EmailStr | None = Field(default=None, max_length=255)


class UpdatePassword(SQLModel):
    current_password: str = Field(min_length=8, max_length=128)
    new_password: str = Field(min_length=8, max_length=128)


# Database model, database table inferred from class name
class User(UserBase, table=True):
    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    hashed_password: str
    created_at: datetime | None = Field(
        default_factory=get_datetime_utc,
        sa_type=DateTime(timezone=True),  # type: ignore
    )


# Properties to return via API, id is always required
class UserPublic(UserBase):
    id: uuid.UUID
    created_at: datetime | None = None


class UsersPublic(SQLModel):
    data: list[UserPublic]
    count: int


# Generic message
class Message(SQLModel):
    message: str


# JSON payload containing access token
class Token(SQLModel):
    access_token: str
    token_type: str = "bearer"


# Contents of JWT token
class TokenPayload(SQLModel):
    sub: str | None = None


class NewPassword(SQLModel):
    token: str
    new_password: str = Field(min_length=8, max_length=128)


# ============================================================================
# EnerGong domain models
#
# These follow the same convention as User above: XBase (shared fields) ->
# XCreate / XUpdate (API input) + XPublic (API output) + X(table=True) (DB
# table). All FKs point at the existing `user` table — there is no second
# identity/user table anywhere below.
# ============================================================================


class PeerType(str, enum.Enum):
    RESIDENTIAL = "RESIDENTIAL"
    COMMERCIAL = "COMMERCIAL"
    INDUSTRIAL = "INDUSTRIAL"
    BATTERY = "BATTERY"


# ---------------------------------------------------------------------------
# Energy Reading — a point-in-time meter/provider snapshot for a user.
# ---------------------------------------------------------------------------


class EnergyReadingSource(str, enum.Enum):
    MOCK = "MOCK"
    LOCALVOLTS = "LOCALVOLTS"
    MANUAL = "MANUAL"


class DataQuality(str, enum.Enum):
    MEASURED = "MEASURED"
    ESTIMATED = "ESTIMATED"
    MISSING = "MISSING"


class EnergyReadingBase(SQLModel):
    user_id: uuid.UUID = Field(foreign_key="user.id", index=True)
    timestamp: datetime = Field(sa_type=DateTime(timezone=True), index=True)  # type: ignore
    generation_kwh: Decimal = Field(sa_type=Numeric(12, 3), ge=0)  # type: ignore
    usage_kwh: Decimal = Field(sa_type=Numeric(12, 3), ge=0)  # type: ignore
    import_kwh: Decimal = Field(sa_type=Numeric(12, 3), ge=0)  # type: ignore
    export_kwh: Decimal = Field(sa_type=Numeric(12, 3), ge=0)  # type: ignore
    reference_price_per_kwh: Decimal | None = Field(
        default=None,
        sa_type=Numeric(12, 4),  # type: ignore
        ge=0,
    )
    source: EnergyReadingSource = Field(default=EnergyReadingSource.MOCK)
    data_quality: DataQuality = Field(default=DataQuality.MEASURED)


class EnergyReadingCreate(EnergyReadingBase):
    pass


class EnergyReadingPublic(EnergyReadingBase):
    id: uuid.UUID
    created_at: datetime


class EnergyReading(EnergyReadingBase, table=True):
    __table_args__ = (
        CheckConstraint(
            "generation_kwh >= 0", name="ck_energyreading_generation_nonneg"
        ),
        CheckConstraint("usage_kwh >= 0", name="ck_energyreading_usage_nonneg"),
        CheckConstraint("import_kwh >= 0", name="ck_energyreading_import_nonneg"),
        CheckConstraint("export_kwh >= 0", name="ck_energyreading_export_nonneg"),
        CheckConstraint(
            "reference_price_per_kwh IS NULL OR reference_price_per_kwh >= 0",
            name="ck_energyreading_reference_price_nonneg",
        ),
    )

    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    created_at: datetime = Field(
        default_factory=get_datetime_utc,
        sa_type=DateTime(timezone=True),  # type: ignore
    )


# ---------------------------------------------------------------------------
# Energy Listing — a seller's offer of surplus or stored energy.
# ---------------------------------------------------------------------------


class ListingStatus(str, enum.Enum):
    ACTIVE = "ACTIVE"
    PARTIALLY_FILLED = "PARTIALLY_FILLED"
    SOLD = "SOLD"
    CANCELLED = "CANCELLED"


class EnergyListingBase(SQLModel):
    seller_id: uuid.UUID = Field(foreign_key="user.id", index=True)
    amount_kwh: Decimal = Field(sa_type=Numeric(12, 3), gt=0)  # type: ignore
    remaining_kwh: Decimal = Field(sa_type=Numeric(12, 3), ge=0)  # type: ignore
    price_per_kwh: Decimal = Field(sa_type=Numeric(12, 4), gt=0)  # type: ignore
    peer_type: PeerType
    postcode: str = Field(max_length=100)
    status: ListingStatus = Field(default=ListingStatus.ACTIVE)


# Seller-supplied fields only; remaining_kwh/status/seller_id are server-set.
class EnergyListingCreate(SQLModel):
    amount_kwh: Decimal = Field(gt=0)
    price_per_kwh: Decimal = Field(gt=0)
    peer_type: PeerType
    postcode: str = Field(max_length=100)


class EnergyListingUpdate(SQLModel):
    remaining_kwh: Decimal | None = Field(default=None, ge=0)
    status: ListingStatus | None = None


class EnergyListingPublic(EnergyListingBase):
    id: uuid.UUID
    created_at: datetime


class EnergyListing(EnergyListingBase, table=True):
    __table_args__ = (
        CheckConstraint("amount_kwh > 0", name="ck_energylisting_amount_positive"),
        CheckConstraint("remaining_kwh >= 0", name="ck_energylisting_remaining_nonneg"),
        CheckConstraint(
            "remaining_kwh <= amount_kwh", name="ck_energylisting_remaining_le_amount"
        ),
        CheckConstraint("price_per_kwh > 0", name="ck_energylisting_price_positive"),
    )

    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    created_at: datetime = Field(
        default_factory=get_datetime_utc,
        sa_type=DateTime(timezone=True),  # type: ignore
    )


# ---------------------------------------------------------------------------
# Transaction — a notional/credit-based trade ledger row. Never physically
# settles electricity; PEER_TRADE requires seller_id + listing_id, GRID_SALE
# must leave both null. `buyer_id` is unconditional per spec: for PEER_TRADE
# it is the purchaser, while for GRID_SALE (no real counterparty) it
# identifies the selling user themself.
# ---------------------------------------------------------------------------


class TransactionType(str, enum.Enum):
    PEER_TRADE = "PEER_TRADE"
    GRID_SALE = "GRID_SALE"


class TransactionStatus(str, enum.Enum):
    PENDING = "PENDING"
    COMPLETED = "COMPLETED"
    FAILED = "FAILED"


class TransactionBase(SQLModel):
    buyer_id: uuid.UUID = Field(foreign_key="user.id", index=True)
    seller_id: uuid.UUID | None = Field(default=None, foreign_key="user.id", index=True)
    listing_id: uuid.UUID | None = Field(
        default=None, foreign_key="energylisting.id", index=True
    )
    transaction_type: TransactionType
    amount_kwh: Decimal = Field(sa_type=Numeric(12, 3), gt=0)  # type: ignore
    price_per_kwh: Decimal = Field(sa_type=Numeric(12, 4), gt=0)  # type: ignore
    energy_cost: Decimal = Field(sa_type=Numeric(12, 4), ge=0)  # type: ignore
    network_fee: Decimal = Field(sa_type=Numeric(12, 4), ge=0)  # type: ignore
    total: Decimal = Field(sa_type=Numeric(12, 4), ge=0)  # type: ignore
    status: TransactionStatus = Field(default=TransactionStatus.COMPLETED)

    @model_validator(mode="after")
    def _validate_peer_trade_fields(self) -> "TransactionBase":
        if self.transaction_type == TransactionType.PEER_TRADE:
            if self.seller_id is None or self.listing_id is None:
                raise ValueError("Peer trades require seller_id and listing_id")
        else:
            if self.seller_id is not None or self.listing_id is not None:
                raise ValueError("Grid sales must not set seller_id or listing_id")
        return self


class TransactionCreate(TransactionBase):
    pass


class PurchaseRequest(SQLModel):
    """Body for POST /transactions — buy some (or all) of a listing."""

    listing_id: uuid.UUID
    amount_kwh: Decimal = Field(gt=0)


class GridSaleCreate(SQLModel):
    amount_kwh: Decimal = Field(gt=0)
    price_per_kwh: Decimal = Field(gt=0)


class TransactionPublic(TransactionBase):
    id: uuid.UUID
    created_at: datetime


class Transaction(TransactionBase, table=True):
    __table_args__ = (
        CheckConstraint("amount_kwh > 0", name="ck_transaction_amount_positive"),
        CheckConstraint("price_per_kwh > 0", name="ck_transaction_price_positive"),
        CheckConstraint("energy_cost >= 0", name="ck_transaction_energy_cost_nonneg"),
        CheckConstraint("network_fee >= 0", name="ck_transaction_network_fee_nonneg"),
        CheckConstraint("total >= 0", name="ck_transaction_total_nonneg"),
        CheckConstraint(
            "(transaction_type = 'PEER_TRADE' AND seller_id IS NOT NULL "
            "AND listing_id IS NOT NULL) OR "
            "(transaction_type = 'GRID_SALE' AND seller_id IS NULL "
            "AND listing_id IS NULL)",
            name="ck_transaction_peer_trade_fields",
        ),
    )

    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    created_at: datetime = Field(
        default_factory=get_datetime_utc,
        sa_type=DateTime(timezone=True),  # type: ignore
    )


# ---------------------------------------------------------------------------
# Energy Credit — a redeemable credit issued to a transaction's beneficiary.
# ---------------------------------------------------------------------------


class EnergyCreditStatus(str, enum.Enum):
    ACTIVE = "ACTIVE"
    REDEEMED = "REDEEMED"
    EXPIRED = "EXPIRED"


class EnergyCreditBase(SQLModel):
    transaction_id: uuid.UUID = Field(foreign_key="transaction.id", index=True)
    owner_id: uuid.UUID = Field(foreign_key="user.id", index=True)
    amount_kwh: Decimal = Field(sa_type=Numeric(12, 3), gt=0)  # type: ignore
    status: EnergyCreditStatus = Field(default=EnergyCreditStatus.ACTIVE)


class EnergyCreditCreate(EnergyCreditBase):
    pass


class EnergyCreditPublic(EnergyCreditBase):
    id: uuid.UUID
    created_at: datetime


class EnergyCredit(EnergyCreditBase, table=True):
    __table_args__ = (
        CheckConstraint("amount_kwh > 0", name="ck_energycredit_amount_positive"),
    )

    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    created_at: datetime = Field(
        default_factory=get_datetime_utc,
        sa_type=DateTime(timezone=True),  # type: ignore
    )


# ---------------------------------------------------------------------------
# Energy Request — a request for Energy Bank/NGO support when no suitable
# marketplace supply exists.
# ---------------------------------------------------------------------------


class RequestUrgency(str, enum.Enum):
    LOW = "LOW"
    MEDIUM = "MEDIUM"
    HIGH = "HIGH"


class EnergyRequestStatus(str, enum.Enum):
    PENDING = "PENDING"
    APPROVED = "APPROVED"
    REJECTED = "REJECTED"


class EnergyRequestBase(SQLModel):
    requester_id: uuid.UUID = Field(foreign_key="user.id", index=True)
    amount_kwh: Decimal = Field(sa_type=Numeric(12, 3), gt=0)  # type: ignore
    purpose: str = Field(max_length=500)
    urgency: RequestUrgency
    status: EnergyRequestStatus = Field(default=EnergyRequestStatus.PENDING)
    # Named `reviewer_id` (not the spec's bare `reviewer`) to match this
    # codebase's `_id` suffix convention for every other FK column here.
    reviewer_id: uuid.UUID | None = Field(
        default=None, foreign_key="user.id", index=True
    )
    reviewed_at: datetime | None = Field(default=None, sa_type=DateTime(timezone=True))  # type: ignore
    rejection_reason: str | None = Field(default=None, max_length=500)


class EnergyRequestCreate(SQLModel):
    amount_kwh: Decimal = Field(gt=0)
    purpose: str = Field(max_length=500)
    urgency: RequestUrgency


class EnergyRequestRejectBody(SQLModel):
    rejection_reason: str = Field(max_length=500)


class EnergyRequestReview(SQLModel):
    status: EnergyRequestStatus
    rejection_reason: str | None = Field(default=None, max_length=500)

    @model_validator(mode="after")
    def _validate_review(self) -> "EnergyRequestReview":
        if self.status == EnergyRequestStatus.PENDING:
            raise ValueError("Cannot review a request back to PENDING")
        if self.status == EnergyRequestStatus.REJECTED and not self.rejection_reason:
            raise ValueError("rejection_reason is required when rejecting a request")
        return self


class EnergyRequestPublic(EnergyRequestBase):
    id: uuid.UUID
    created_at: datetime


class EnergyRequest(EnergyRequestBase, table=True):
    __table_args__ = (
        CheckConstraint("amount_kwh > 0", name="ck_energyrequest_amount_positive"),
    )

    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    created_at: datetime = Field(
        default_factory=get_datetime_utc,
        sa_type=DateTime(timezone=True),  # type: ignore
    )


# ---------------------------------------------------------------------------
# Battery State — the minimum representation of "stored energy available for
# sharing" for a BATTERY peer. Deliberately not a battery-control model: no
# charge/discharge rate, no state-of-charge %, no hardware fields. One row
# per user; reused rather than duplicated into EnergyReading because it is
# mutable running state (reserved/released by listings), not an immutable
# time-series log entry.
# ---------------------------------------------------------------------------


class BatteryStateBase(SQLModel):
    user_id: uuid.UUID = Field(foreign_key="user.id", unique=True, index=True)
    available_storage_kwh: Decimal = Field(sa_type=Numeric(12, 3), ge=0)  # type: ignore


class BatteryStateCreate(SQLModel):
    available_storage_kwh: Decimal = Field(ge=0)


class BatteryStateUpdate(SQLModel):
    available_storage_kwh: Decimal = Field(ge=0)


class BatteryStatePublic(BatteryStateBase):
    id: uuid.UUID
    updated_at: datetime


class BatteryState(BatteryStateBase, table=True):
    __table_args__ = (
        CheckConstraint(
            "available_storage_kwh >= 0", name="ck_batterystate_storage_nonneg"
        ),
    )

    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    updated_at: datetime = Field(
        default_factory=get_datetime_utc,
        sa_type=DateTime(timezone=True),  # type: ignore
    )


# ---------------------------------------------------------------------------
# User Profile — a simple, optional "Community Profile" grounding an account
# in a Wollongong suburb: location, housing type, and energy access. One row
# per user (same one-row-per-user shape as BatteryState above), created only
# once a user fills it in — there is nothing to backfill for existing users.
# ---------------------------------------------------------------------------


class HousingType(str, enum.Enum):
    HOUSE = "HOUSE"
    APARTMENT = "APARTMENT"
    TOWNHOUSE = "TOWNHOUSE"
    OTHER = "OTHER"


class EnergySourceType(str, enum.Enum):
    SOLAR = "SOLAR"
    BATTERY = "BATTERY"
    GRID_ONLY = "GRID_ONLY"
    SOLAR_AND_BATTERY = "SOLAR_AND_BATTERY"


_AU_POSTCODE_RE = re.compile(r"^\d{4}$")


class UserProfileBase(SQLModel):
    user_id: uuid.UUID = Field(foreign_key="user.id", unique=True, index=True)
    postcode: str = Field(max_length=4)
    suburb: str = Field(max_length=100)
    housing_type: HousingType
    energy_source: EnergySourceType
    has_rooftop_solar: bool = False
    has_battery: bool = False
    preferred_energy_source: EnergySourceType | None = None
    willing_to_share_energy: bool | None = None


# Client-input schema only — no user_id (injected server-side from
# CurrentUser, same convention as BatteryStateCreate). Used for both
# first-time creation and later edits via a single upsert PUT: the required
# fields are always required together, so "suburb cannot be empty if
# postcode is provided" is structurally guaranteed rather than needing a
# separate cross-field check.
class UserProfileCreate(SQLModel):
    postcode: str = Field(max_length=4)
    suburb: str = Field(max_length=100)
    housing_type: HousingType
    energy_source: EnergySourceType
    has_rooftop_solar: bool = False
    has_battery: bool = False
    preferred_energy_source: EnergySourceType | None = None
    willing_to_share_energy: bool | None = None

    @field_validator("postcode")
    @classmethod
    def _validate_postcode(cls, v: str) -> str:
        if not _AU_POSTCODE_RE.match(v):
            raise ValueError("Postcode must be a 4-digit Australian postcode")
        return v

    @field_validator("suburb")
    @classmethod
    def _validate_suburb(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("Suburb cannot be empty")
        return v.strip()


class UserProfilePublic(UserProfileBase):
    id: uuid.UUID
    updated_at: datetime


class UserProfile(UserProfileBase, table=True):
    __table_args__ = (
        CheckConstraint(
            "char_length(postcode) = 4", name="ck_userprofile_postcode_len"
        ),
    )

    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    updated_at: datetime = Field(
        default_factory=get_datetime_utc,
        sa_type=DateTime(timezone=True),  # type: ignore
    )


# ---------------------------------------------------------------------------
# Postcode Energy Stats — community-level (NOT individual smart-meter)
# electricity consumption and customer counts, imported once from a council
# spreadsheet (see backend/scripts/extract_postcode_energy_stats.py). No
# Create/Update schema: this table is only ever written by the import
# script, never through a user-facing route.
# ---------------------------------------------------------------------------


class PostcodeEnergyStatsBase(SQLModel):
    postcode: str = Field(max_length=4, unique=True, index=True)
    period: str = Field(default="2021/22", max_length=20)
    total_mwh: Decimal = Field(sa_type=Numeric(14, 3), ge=0)  # type: ignore
    domestic_mwh: Decimal = Field(sa_type=Numeric(14, 3), ge=0)  # type: ignore
    controlled_load_mwh: Decimal = Field(sa_type=Numeric(14, 3), ge=0)  # type: ignore
    commercial_mwh: Decimal = Field(sa_type=Numeric(14, 3), ge=0)  # type: ignore
    industrial_mwh: Decimal = Field(sa_type=Numeric(14, 3), ge=0)  # type: ignore
    total_customers: int = Field(ge=0)
    domestic_customers: int = Field(ge=0)
    controlled_load_customers: int = Field(ge=0)
    commercial_customers: int = Field(ge=0)
    industrial_customers: int = Field(ge=0)


class PostcodeEnergyStatsPublic(PostcodeEnergyStatsBase):
    id: uuid.UUID


class PostcodeEnergyStats(PostcodeEnergyStatsBase, table=True):
    __table_args__ = (
        CheckConstraint("total_mwh >= 0", name="ck_postcodeenergystats_total_nonneg"),
    )

    id: uuid.UUID = Field(default_factory=uuid.uuid4, primary_key=True)
    imported_at: datetime = Field(
        default_factory=get_datetime_utc,
        sa_type=DateTime(timezone=True),  # type: ignore
    )


# Response-only — computed at request time from a PostcodeEnergyStats row,
# never stored, so there's no risk of the derived numbers drifting from the
# raw ones. See app/services/postcode_stats.py.
class PostcodeEnergyContext(PostcodeEnergyStatsPublic):
    mwh_per_customer: Decimal
    domestic_share: Decimal
    commercial_share: Decimal
    industrial_share: Decimal


# ---------------------------------------------------------------------------
# Response-only schemas: dashboard summary and the marketplace/Energy-Bank
# fallback search. Neither backs a table.
# ---------------------------------------------------------------------------


class DashboardSummary(SQLModel):
    generation_kwh: Decimal
    export_kwh: Decimal
    usage_kwh: Decimal
    import_kwh: Decimal
    surplus_kwh: Decimal
    deficit_kwh: Decimal
    available_energy_kwh: Decimal
    energy_balance_kwh: Decimal
    active_listings: list[EnergyListingPublic]
    recent_transactions: list[TransactionPublic]
    # Only present for users with a BatteryState row.
    stored_energy_kwh: Decimal | None = None
    available_stored_energy_kwh: Decimal | None = None


class EnergySourceResult(SQLModel):
    source: Literal["MARKETPLACE", "ENERGY_BANK"]
    listings: list[EnergyListingPublic] = []
    message: str


class PricingReference(SQLModel):
    reference_price_per_kwh: Decimal


class PricingBand(SQLModel):
    minimum_price_per_kwh: Decimal
    maximum_price_per_kwh: Decimal


# ---------------------------------------------------------------------------
# Community Priority — a small, transparent, additive equity signal for the
# marketplace. Every point is enumerable via `reasons`; there is no hidden
# weighting or model. See app/services/community_priority.py.
# ---------------------------------------------------------------------------


class CommunityPriorityReason(str, enum.Enum):
    NO_ROOFTOP_SOLAR = "NO_ROOFTOP_SOLAR"
    ENERGY_DEFICIT = "ENERGY_DEFICIT"
    LOCAL_POSTCODE = "LOCAL_POSTCODE"
    COMMUNITY_SOURCE = "COMMUNITY_SOURCE"


class CommunityPriorityTier(str, enum.Enum):
    HIGH = "HIGH"
    MEDIUM = "MEDIUM"
    STANDARD = "STANDARD"


class ListingCommunityPriority(SQLModel):
    listing_id: uuid.UUID
    score: int
    tier: CommunityPriorityTier
    reasons: list[CommunityPriorityReason]


# ---------------------------------------------------------------------------
# Community Energy — reviewer-facing aggregate impact stats. Plain
# count/sum/group-by over existing tables; see app/services/community_impact.py.
# ---------------------------------------------------------------------------


class PostcodeActivity(SQLModel):
    postcode: str
    total_kwh: Decimal


class CommunityEnergyStats(SQLModel):
    energy_traded_kwh: Decimal
    households_participating: int
    residential_buyers_without_solar: int
    battery_energy_shared_kwh: Decimal
    energy_bank_requests: int
    highest_demand_postcode: PostcodeActivity | None
    highest_supply_postcode: PostcodeActivity | None
