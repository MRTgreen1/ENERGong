from fastapi import APIRouter

from app.api.routes import grid, login, marketplace, private, transactions, users, utils
from app.core.config import settings

api_router = APIRouter()
api_router.include_router(login.router)
api_router.include_router(users.router)
api_router.include_router(utils.router)
api_router.include_router(marketplace.router)
api_router.include_router(transactions.router)
api_router.include_router(grid.router)


if settings.ENVIRONMENT == "local":
    api_router.include_router(private.router)
