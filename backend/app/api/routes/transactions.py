import uuid
from typing import Any

from fastapi import APIRouter, HTTPException

from app import crud_transactions
from app.api.deps import CurrentUser, SessionDep
from app.models import TransactionPublic

router = APIRouter(prefix="/transactions", tags=["transactions"])


@router.get("/me", response_model=list[TransactionPublic])
def read_my_transactions(
    session: SessionDep, current_user: CurrentUser, skip: int = 0, limit: int = 100
) -> Any:
    """
    Your transaction history, as buyer or seller.
    """
    return crud_transactions.list_user_transactions(
        session=session, user_id=current_user.id, skip=skip, limit=limit
    )


@router.get("/{transaction_id}", response_model=TransactionPublic)
def read_transaction(
    transaction_id: uuid.UUID, session: SessionDep, current_user: CurrentUser
) -> Any:
    """
    Get a single transaction you're party to.
    """
    transaction = crud_transactions.get_transaction(
        session=session, transaction_id=transaction_id
    )
    if not transaction:
        raise HTTPException(status_code=404, detail="Transaction not found")
    if (
        transaction.buyer_id != current_user.id
        and transaction.seller_id != current_user.id
        and not current_user.is_superuser
    ):
        raise HTTPException(status_code=403, detail="Not your transaction")
    return transaction
