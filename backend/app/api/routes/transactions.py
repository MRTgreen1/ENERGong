import uuid
from typing import Any

from fastapi import APIRouter, HTTPException

from app import crud_transactions
from app.api.deps import CurrentUser, SessionDep
from app.models import PurchaseRequest, TransactionPublic
from app.services import marketplace

router = APIRouter(tags=["transactions"])


@router.post("/transactions", response_model=TransactionPublic)
def create_transaction(
    *, session: SessionDep, current_user: CurrentUser, body: PurchaseRequest
) -> Any:
    """
    Buy some (or all) of a listing's remaining energy.
    """
    try:
        return marketplace.purchase_listing(
            session=session,
            buyer_id=current_user.id,
            listing_id=body.listing_id,
            amount_kwh=body.amount_kwh,
        )
    except LookupError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@router.get("/transactions/{transaction_id}", response_model=TransactionPublic)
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


@router.get("/users/{user_id}/transactions", response_model=list[TransactionPublic])
def read_user_transactions(
    user_id: uuid.UUID,
    session: SessionDep,
    current_user: CurrentUser,
    skip: int = 0,
    limit: int = 100,
) -> Any:
    """
    A user's transaction history, as buyer or seller (self or superuser only).
    """
    if user_id != current_user.id and not current_user.is_superuser:
        raise HTTPException(status_code=403, detail="Not your transactions")
    return crud_transactions.list_user_transactions(
        session=session, user_id=user_id, skip=skip, limit=limit
    )
