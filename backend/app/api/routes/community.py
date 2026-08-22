from typing import Any

from fastapi import APIRouter, HTTPException

from app import crud_postcode_stats
from app.api.deps import EnergyBankReviewer, SessionDep
from app.models import CommunityEnergyStats, PostcodeEnergyContext
from app.services.community_impact import get_community_energy_stats
from app.services.postcode_stats import compute_context

router = APIRouter(prefix="/community", tags=["community"])


@router.get("/impact", response_model=CommunityEnergyStats)
def read_community_impact(session: SessionDep, _reviewer: EnergyBankReviewer) -> Any:
    """
    Reviewer-facing Community Energy impact summary — plain aggregates over
    trades, Energy Bank requests, and the imported postcode dataset. A
    prototype mechanism, not an official Wollongong Council metric.
    """
    return get_community_energy_stats(session=session)


@router.get("/postcodes", response_model=list[PostcodeEnergyContext])
def list_postcodes(session: SessionDep) -> Any:
    """
    2021/22 community-level electricity stats for every imported postcode.

    Aggregate council data, not individual smart-meter readings.
    """
    return [
        compute_context(stats)
        for stats in crud_postcode_stats.list_all(session=session)
    ]


@router.get("/postcodes/{postcode}", response_model=PostcodeEnergyContext)
def read_postcode(postcode: str, session: SessionDep) -> Any:
    """
    2021/22 community-level electricity stats for a single postcode.
    """
    stats = crud_postcode_stats.get_by_postcode(session=session, postcode=postcode)
    if not stats:
        raise HTTPException(
            status_code=404, detail="No community data for this postcode"
        )
    return compute_context(stats)
