import uuid
from typing import Any

from fastapi import APIRouter, HTTPException

from app import crud_listings
from app.api.deps import CurrentUser, SessionDep
from app.models import (
    EnergyListingCreate,
    EnergyListingPublic,
    ListingPurchaseRequest,
    Message,
    TransactionPublic,
)
from app.services import marketplace

router = APIRouter(prefix="/marketplace", tags=["marketplace"])


@router.get("/listings", response_model=list[EnergyListingPublic])
def list_listings(session: SessionDep, skip: int = 0, limit: int = 100) -> Any:
    """
    Browse active marketplace listings.
    """
    return crud_listings.list_active_listings(session=session, skip=skip, limit=limit)


@router.get("/listings/{listing_id}", response_model=EnergyListingPublic)
def read_listing(listing_id: uuid.UUID, session: SessionDep) -> Any:
    """
    Get a single listing.
    """
    listing = crud_listings.get_listing(session=session, listing_id=listing_id)
    if not listing:
        raise HTTPException(status_code=404, detail="Listing not found")
    return listing


@router.post("/listings", response_model=EnergyListingPublic)
def create_listing(
    *, session: SessionDep, current_user: CurrentUser, listing_in: EnergyListingCreate
) -> Any:
    """
    List surplus (or, for BATTERY peer type, stored) energy for sale.
    """
    try:
        return marketplace.create_listing(
            session=session, seller_id=current_user.id, listing_in=listing_in
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@router.delete("/listings/{listing_id}", response_model=Message)
def cancel_listing(
    listing_id: uuid.UUID, session: SessionDep, current_user: CurrentUser
) -> Any:
    """
    Cancel your own listing.
    """
    listing = crud_listings.get_listing(session=session, listing_id=listing_id)
    if not listing:
        raise HTTPException(status_code=404, detail="Listing not found")
    if listing.seller_id != current_user.id and not current_user.is_superuser:
        raise HTTPException(
            status_code=403, detail="You can only cancel your own listings"
        )
    crud_listings.cancel_listing(session=session, listing=listing)
    return Message(message="Listing cancelled")


@router.post("/listings/{listing_id}/purchase", response_model=TransactionPublic)
def purchase_listing(
    listing_id: uuid.UUID,
    body: ListingPurchaseRequest,
    session: SessionDep,
    current_user: CurrentUser,
) -> Any:
    """
    Buy some (or all) of a listing's remaining energy.
    """
    try:
        return marketplace.purchase_listing(
            session=session,
            buyer_id=current_user.id,
            listing_id=listing_id,
            amount_kwh=body.amount_kwh,
        )
    except LookupError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
