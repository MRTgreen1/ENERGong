import uuid

from sqlmodel import Session, select

from app.models import UserProfile, UserProfileCreate


def get_user_profile(*, session: Session, user_id: uuid.UUID) -> UserProfile | None:
    statement = select(UserProfile).where(UserProfile.user_id == user_id)
    return session.exec(statement).first()


def upsert_user_profile(
    *, session: Session, user_id: uuid.UUID, profile_in: UserProfileCreate
) -> UserProfile:
    profile = get_user_profile(session=session, user_id=user_id)
    if profile is None:
        profile = UserProfile(user_id=user_id, **profile_in.model_dump())
    else:
        profile.sqlmodel_update(profile_in.model_dump())
    session.add(profile)
    session.commit()
    session.refresh(profile)
    return profile
