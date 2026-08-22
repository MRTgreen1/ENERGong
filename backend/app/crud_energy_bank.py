import uuid
from datetime import datetime, timezone

from sqlmodel import Session, col, select

from app.models import EnergyRequest, EnergyRequestCreate, EnergyRequestStatus


def create_request(
    *, session: Session, requester_id: uuid.UUID, request_in: EnergyRequestCreate
) -> EnergyRequest:
    request = EnergyRequest(
        requester_id=requester_id,
        amount_kwh=request_in.amount_kwh,
        purpose=request_in.purpose,
        urgency=request_in.urgency,
    )
    session.add(request)
    session.commit()
    session.refresh(request)
    return request


def get_request(*, session: Session, request_id: uuid.UUID) -> EnergyRequest | None:
    return session.get(EnergyRequest, request_id)


def list_requests_for_user(
    *, session: Session, user_id: uuid.UUID
) -> list[EnergyRequest]:
    statement = (
        select(EnergyRequest)
        .where(EnergyRequest.requester_id == user_id)
        .order_by(col(EnergyRequest.created_at).desc())
    )
    return list(session.exec(statement).all())


def list_pending_requests(*, session: Session) -> list[EnergyRequest]:
    statement = (
        select(EnergyRequest)
        .where(EnergyRequest.status == EnergyRequestStatus.PENDING)
        .order_by(col(EnergyRequest.created_at).asc())
    )
    return list(session.exec(statement).all())


def approve_request(
    *, session: Session, request: EnergyRequest, reviewer_id: uuid.UUID
) -> EnergyRequest:
    if request.status != EnergyRequestStatus.PENDING:
        raise ValueError("Only a pending request can be approved")
    request.status = EnergyRequestStatus.APPROVED
    request.reviewer_id = reviewer_id
    request.reviewed_at = datetime.now(timezone.utc)
    session.add(request)
    session.commit()
    session.refresh(request)
    return request


def reject_request(
    *,
    session: Session,
    request: EnergyRequest,
    reviewer_id: uuid.UUID,
    rejection_reason: str,
) -> EnergyRequest:
    if request.status != EnergyRequestStatus.PENDING:
        raise ValueError("Only a pending request can be rejected")
    request.status = EnergyRequestStatus.REJECTED
    request.reviewer_id = reviewer_id
    request.reviewed_at = datetime.now(timezone.utc)
    request.rejection_reason = rejection_reason
    session.add(request)
    session.commit()
    session.refresh(request)
    return request
