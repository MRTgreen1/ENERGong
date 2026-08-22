from typing import Any

from fastapi import APIRouter

from app import crud_user_profile
from app.api.deps import CurrentUser, SessionDep
from app.models import UserProfileCreate, UserProfilePublic

router = APIRouter(prefix="/profile", tags=["profile"])


@router.get("/me", response_model=UserProfilePublic | None)
def read_my_profile(session: SessionDep, current_user: CurrentUser) -> Any:
    """
    The logged-in user's Community Profile, or null if they haven't set one
    up yet — no separate "not found" handling required on the client.
    """
    return crud_user_profile.get_user_profile(session=session, user_id=current_user.id)


@router.put("/me", response_model=UserProfilePublic)
def upsert_my_profile(
    session: SessionDep, current_user: CurrentUser, profile_in: UserProfileCreate
) -> Any:
    """
    Create or replace the logged-in user's Community Profile.
    """
    return crud_user_profile.upsert_user_profile(
        session=session, user_id=current_user.id, profile_in=profile_in
    )
