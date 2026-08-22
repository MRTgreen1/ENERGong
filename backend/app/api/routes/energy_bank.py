import uuid
from typing import Any

from fastapi import APIRouter, HTTPException

from app import crud_energy_bank
from app.api.deps import CurrentUser, SessionDep
from app.models import EnergyRequestCreate, EnergyRequestPublic

router = APIRouter(tags=["energy-bank"])


@router.post("/energy-bank/requests", response_model=EnergyRequestPublic)
def create_energy_bank_request(
    *, session: SessionDep, current_user: CurrentUser, request_in: EnergyRequestCreate
) -> Any:
    """
    Request support from the Energy Bank when no suitable marketplace supply exists.
    """
    return crud_energy_bank.create_request(
        session=session, requester_id=current_user.id, request_in=request_in
    )


@router.get("/energy-bank/requests/{request_id}", response_model=EnergyRequestPublic)
def read_energy_bank_request(
    request_id: uuid.UUID, session: SessionDep, current_user: CurrentUser
) -> Any:
    """
    Get a single Energy Bank request you made (or any, if reviewer/superuser).
    """
    request = crud_energy_bank.get_request(session=session, request_id=request_id)
    if not request:
        raise HTTPException(status_code=404, detail="Request not found")
    if (
        request.requester_id != current_user.id
        and not current_user.is_energy_bank
        and not current_user.is_superuser
    ):
        raise HTTPException(status_code=403, detail="Not your request")
    return request


@router.get(
    "/users/{user_id}/energy-bank/requests", response_model=list[EnergyRequestPublic]
)
def read_user_energy_bank_requests(
    user_id: uuid.UUID, session: SessionDep, current_user: CurrentUser
) -> Any:
    """
    A user's own Energy Bank requests (self, reviewer, or superuser only).
    """
    if (
        user_id != current_user.id
        and not current_user.is_energy_bank
        and not current_user.is_superuser
    ):
        raise HTTPException(status_code=403, detail="Not your requests")
    return crud_energy_bank.list_requests_for_user(session=session, user_id=user_id)
