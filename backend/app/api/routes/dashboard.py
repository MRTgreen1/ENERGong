from typing import Any

from fastapi import APIRouter

from app.api.deps import CurrentUser, SessionDep
from app.models import DashboardSummary
from app.services.dashboard import get_dashboard_summary

router = APIRouter(tags=["dashboard"])


@router.get("/dashboard", response_model=DashboardSummary)
def read_dashboard(session: SessionDep, current_user: CurrentUser) -> Any:
    """
    Generation/usage, surplus/deficit, tradeable energy, balance, active
    listings, and recent transactions for the logged-in user.
    """
    return get_dashboard_summary(session=session, user_id=current_user.id)
