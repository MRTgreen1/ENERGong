import uuid

from sqlmodel import Session, col, or_, select

from app.models import Transaction


def get_transaction(
    *, session: Session, transaction_id: uuid.UUID
) -> Transaction | None:
    return session.get(Transaction, transaction_id)


def list_user_transactions(
    *, session: Session, user_id: uuid.UUID, skip: int = 0, limit: int = 100
) -> list[Transaction]:
    statement = (
        select(Transaction)
        .where(or_(Transaction.buyer_id == user_id, Transaction.seller_id == user_id))
        .order_by(col(Transaction.created_at).desc())
        .offset(skip)
        .limit(limit)
    )
    return list(session.exec(statement).all())
