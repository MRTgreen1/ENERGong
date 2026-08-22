import uuid
from typing import Any

from fastapi import APIRouter, Depends, HTTPException

from app import crud_energy_bank
from app.api.deps import CurrentUser, SessionDep, get_current_energy_bank_reviewer
from app.models import EnergyRequestPublic, EnergyRequestRejectBody

router = APIRouter(
    prefix="/ngo",
    tags=["ngo"],
    dependencies=[Depends(get_current_energy_bank_reviewer)],
)


@router.get("/requests", response_model=list[EnergyRequestPublic])
def list_pending_requests(session: SessionDep) -> Any:
    """
    The Energy Bank review queue (pending requests only).
    """
    return crud_energy_bank.list_pending_requests(session=session)


@router.post("/requests/{request_id}/approve", response_model=EnergyRequestPublic)
def approve_request(
    request_id: uuid.UUID, session: SessionDep, current_user: CurrentUser
) -> Any:
    request = crud_energy_bank.get_request(session=session, request_id=request_id)
    if not request:
        raise HTTPException(status_code=404, detail="Request not found")
    try:
        return crud_energy_bank.approve_request(
            session=session, request=request, reviewer_id=current_user.id
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@router.post("/requests/{request_id}/reject", response_model=EnergyRequestPublic)
def reject_request(
    request_id: uuid.UUID,
    body: EnergyRequestRejectBody,
    session: SessionDep,
    current_user: CurrentUser,
) -> Any:
    request = crud_energy_bank.get_request(session=session, request_id=request_id)
    if not request:
        raise HTTPException(status_code=404, detail="Request not found")
    try:
        return crud_energy_bank.reject_request(
            session=session,
            request=request,
            reviewer_id=current_user.id,
            rejection_reason=body.rejection_reason,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
