from typing import Any

from fastapi import APIRouter

from app import crud_energy_reading
from app.api.deps import CurrentUser, SessionDep
from app.models import DashboardSummary, EnergyReadingPublic
from app.services.dashboard import get_dashboard_summary

router = APIRouter(tags=["dashboard"])


@router.get("/dashboard", response_model=DashboardSummary)
def read_dashboard(session: SessionDep, current_user: CurrentUser) -> Any:
    """
    Generation/usage, surplus/deficit, tradeable energy, balance, active
    listings, and recent transactions for the logged-in user.
    """
    return get_dashboard_summary(session=session, user_id=current_user.id)


@router.get("/dashboard/history", response_model=list[EnergyReadingPublic])
def read_dashboard_history(session: SessionDep, current_user: CurrentUser) -> Any:
    """
    The logged-in user's smart-meter readings for the most recent day on
    record, oldest first — the source data for the production-vs-usage
    chart. Empty if this account has no persisted reading history yet.
    """
    return crud_energy_reading.get_latest_day_readings(
        session=session, user_id=current_user.id
    )
