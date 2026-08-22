from fastapi import APIRouter

from app.api.routes import (
    community,
    dashboard,
    energy_bank,
    grid,
    login,
    marketplace,
    ngo,
    pricing,
    private,
    profile,
    transactions,
    users,
    utils,
)
from app.core.config import settings

api_router = APIRouter()
api_router.include_router(login.router)
api_router.include_router(users.router)
api_router.include_router(utils.router)
api_router.include_router(marketplace.router)
api_router.include_router(transactions.router)
api_router.include_router(grid.router)
api_router.include_router(dashboard.router)
api_router.include_router(energy_bank.router)
api_router.include_router(ngo.router)
api_router.include_router(pricing.router)
api_router.include_router(profile.router)
api_router.include_router(community.router)


if settings.ENVIRONMENT == "local":
    api_router.include_router(private.router)
