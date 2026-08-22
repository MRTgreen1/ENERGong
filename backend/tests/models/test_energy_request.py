import uuid
from datetime import datetime, timezone
from decimal import Decimal
from typing import cast

import pytest
from pydantic import ValidationError
from sqlalchemy.exc import IntegrityError
from sqlmodel import Session, select

from app.models import (
    EnergyRequest,
    EnergyRequestCreate,
    EnergyRequestReview,
    EnergyRequestStatus,
    RequestUrgency,
)
from tests.utils.user import create_random_user


def test_create_energy_request_valid(db: Session) -> None:
    requester = create_random_user(db)
    request = EnergyRequest(
        requester_id=requester.id,
        amount_kwh=Decimal("15.000"),
        purpose="Medical equipment power",
        urgency=RequestUrgency.HIGH,
    )
    db.add(request)
    db.commit()
    db.refresh(request)

    assert request.id is not None
    assert request.created_at is not None
    assert request.status == EnergyRequestStatus.PENDING
    assert request.reviewer_id is None
    assert request.reviewed_at is None


@pytest.mark.parametrize(
    "urgency", [RequestUrgency.LOW, RequestUrgency.MEDIUM, RequestUrgency.HIGH]
)
def test_energy_request_accepts_all_urgencies(
    db: Session, urgency: RequestUrgency
) -> None:
    requester = create_random_user(db)
    request = EnergyRequest(
        requester_id=requester.id,
        amount_kwh=Decimal("1"),
        purpose="test",
        urgency=urgency,
    )
    db.add(request)
    db.commit()
    db.refresh(request)
    assert request.urgency == urgency


def test_energy_request_approval_by_reviewer(db: Session) -> None:
    requester = create_random_user(db)
    reviewer = create_random_user(db)
    request = EnergyRequest(
        requester_id=requester.id,
        amount_kwh=Decimal("1"),
        purpose="test",
        urgency=RequestUrgency.LOW,
    )
    db.add(request)
    db.commit()
    db.refresh(request)

    request.status = EnergyRequestStatus.APPROVED
    request.reviewer_id = reviewer.id
    request.reviewed_at = datetime.now(timezone.utc)
    db.add(request)
    db.commit()
    db.refresh(request)

    assert request.status == EnergyRequestStatus.APPROVED
    assert request.reviewer_id == reviewer.id
    assert request.reviewed_at is not None


def test_energy_request_create_rejects_zero_amount() -> None:
    with pytest.raises(ValidationError):
        EnergyRequestCreate(
            amount_kwh=Decimal("0"),
            purpose="test",
            urgency=RequestUrgency.LOW,
        )


def test_energy_request_create_rejects_invalid_urgency() -> None:
    with pytest.raises(ValidationError):
        EnergyRequestCreate(
            amount_kwh=Decimal("1"),
            purpose="test",
            urgency=cast(RequestUrgency, "ASAP"),
        )


def test_energy_request_review_rejects_back_to_pending() -> None:
    with pytest.raises(ValidationError):
        EnergyRequestReview(status=EnergyRequestStatus.PENDING)


def test_energy_request_review_rejects_reject_without_reason() -> None:
    with pytest.raises(ValidationError):
        EnergyRequestReview(status=EnergyRequestStatus.REJECTED)


def test_energy_request_review_accepts_reject_with_reason() -> None:
    review = EnergyRequestReview(
        status=EnergyRequestStatus.REJECTED, rejection_reason="No supply available"
    )
    assert review.status == EnergyRequestStatus.REJECTED


def test_energy_request_review_accepts_approve_without_reason() -> None:
    review = EnergyRequestReview(status=EnergyRequestStatus.APPROVED)
    assert review.rejection_reason is None


def test_energy_request_rejects_negative_amount_at_db_level(db: Session) -> None:
    requester = create_random_user(db)
    request = EnergyRequest(
        requester_id=requester.id,
        amount_kwh=Decimal("-1"),
        purpose="test",
        urgency=RequestUrgency.LOW,
    )
    db.add(request)
    with pytest.raises(IntegrityError):
        db.commit()
    db.rollback()


def test_energy_request_rejects_nonexistent_requester_fk(db: Session) -> None:
    request = EnergyRequest(
        requester_id=uuid.uuid4(),
        amount_kwh=Decimal("1"),
        purpose="test",
        urgency=RequestUrgency.LOW,
    )
    db.add(request)
    with pytest.raises(IntegrityError):
        db.commit()
    db.rollback()


def test_energy_request_rejects_nonexistent_reviewer_fk(db: Session) -> None:
    requester = create_random_user(db)
    request = EnergyRequest(
        requester_id=requester.id,
        amount_kwh=Decimal("1"),
        purpose="test",
        urgency=RequestUrgency.LOW,
        reviewer_id=uuid.uuid4(),
    )
    db.add(request)
    with pytest.raises(IntegrityError):
        db.commit()
    db.rollback()


def test_energy_request_relationship_query_by_requester(db: Session) -> None:
    requester = create_random_user(db)
    other = create_random_user(db)
    request = EnergyRequest(
        requester_id=requester.id,
        amount_kwh=Decimal("1"),
        purpose="test",
        urgency=RequestUrgency.LOW,
    )
    other_request = EnergyRequest(
        requester_id=other.id,
        amount_kwh=Decimal("2"),
        purpose="test",
        urgency=RequestUrgency.LOW,
    )
    db.add(request)
    db.add(other_request)
    db.commit()

    fetched = db.exec(
        select(EnergyRequest).where(EnergyRequest.requester_id == requester.id)
    ).all()
    assert len(fetched) == 1
    assert fetched[0].id == request.id
