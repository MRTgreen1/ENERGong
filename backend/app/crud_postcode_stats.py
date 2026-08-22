from sqlmodel import Session, select

from app.models import PostcodeEnergyStats, PostcodeEnergyStatsBase


def get_by_postcode(*, session: Session, postcode: str) -> PostcodeEnergyStats | None:
    statement = select(PostcodeEnergyStats).where(
        PostcodeEnergyStats.postcode == postcode
    )
    return session.exec(statement).first()


def list_all(*, session: Session) -> list[PostcodeEnergyStats]:
    statement = select(PostcodeEnergyStats).order_by(PostcodeEnergyStats.postcode)
    return list(session.exec(statement).all())


def upsert(*, session: Session, data: PostcodeEnergyStatsBase) -> PostcodeEnergyStats:
    """Get-or-update by postcode — the import script's idempotency guarantee."""
    stats = get_by_postcode(session=session, postcode=data.postcode)
    if stats is None:
        stats = PostcodeEnergyStats(**data.model_dump())
    else:
        stats.sqlmodel_update(data.model_dump())
    session.add(stats)
    session.commit()
    session.refresh(stats)
    return stats
