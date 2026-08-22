import uuid
from decimal import Decimal

from sqlmodel import Session, col, func, select

from app.models import EnergyCredit, EnergyCreditStatus


def create_energy_credit(
    *,
    session: Session,
    transaction_id: uuid.UUID,
    owner_id: uuid.UUID,
    amount_kwh: Decimal,
) -> EnergyCredit:
    """Add a credit to the session without committing.

    Callers own the commit boundary — this is meant to be part of a larger
    atomic purchase/grid-sale transaction, not a standalone write.
    """
    credit = EnergyCredit(
        transaction_id=transaction_id, owner_id=owner_id, amount_kwh=amount_kwh
    )
    session.add(credit)
    return credit


def get_energy_balance(*, session: Session, owner_id: uuid.UUID) -> Decimal:
    statement = select(func.coalesce(func.sum(EnergyCredit.amount_kwh), 0)).where(
        EnergyCredit.owner_id == owner_id,
        EnergyCredit.status == EnergyCreditStatus.ACTIVE,
    )
    return Decimal(session.exec(statement).one())


def get_credit_history(*, session: Session, owner_id: uuid.UUID) -> list[EnergyCredit]:
    statement = (
        select(EnergyCredit)
        .where(EnergyCredit.owner_id == owner_id)
        .order_by(col(EnergyCredit.created_at).desc())
    )
    return list(session.exec(statement).all())
