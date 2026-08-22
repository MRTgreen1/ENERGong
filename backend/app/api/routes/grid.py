from typing import Any

from fastapi import APIRouter, HTTPException

from app.api.deps import CurrentUser, SessionDep
from app.models import GridSaleCreate, TransactionPublic
from app.services import marketplace

router = APIRouter(prefix="/grid", tags=["grid"])


@router.post("/sell", response_model=TransactionPublic)
def sell_to_grid(
    body: GridSaleCreate, session: SessionDep, current_user: CurrentUser
) -> Any:
    """
    Notional sale of surplus energy to the grid (not a real electricity settlement).
    """
    try:
        return marketplace.create_grid_sale(
            session=session,
            seller_id=current_user.id,
            amount_kwh=body.amount_kwh,
            price_per_kwh=body.price_per_kwh,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
