"""Routes package."""
from .auth import router as auth_router
from .rooms import router as rooms_router
from .reservations import router as reservations_router
from .holidays import router as holidays_router

__all__ = [
    'auth_router',
    'rooms_router',
    'reservations_router',
    'holidays_router',
]
