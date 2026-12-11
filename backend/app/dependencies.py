"""FastAPI dependencies shared by every protected route."""

import logging
from dataclasses import dataclass
from typing import Annotated, Protocol

from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from supabase import Client

from app.auth.service import get_authenticated_user
from app.database import get_user_supabase
from app.errors import UnauthorizedError
from app.vendors.service import get_vendor_id

logger = logging.getLogger(__name__)

bearer_scheme = HTTPBearer(auto_error=False)


class AuthenticatedUser(Protocol):
    id: str
    phone: str | None


@dataclass(frozen=True)
class AuthContext:
    user: AuthenticatedUser
    access_token: str


def get_auth_context(
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer_scheme)],
) -> AuthContext:
    """Validate the bearer token with Supabase and return the user plus the raw token."""
    if credentials is None:
        raise UnauthorizedError("Authentication credentials are required")

    try:
        user = get_authenticated_user(credentials.credentials)
    except Exception:
        logger.info("Rejected an invalid or expired access token", exc_info=True)
        raise UnauthorizedError("Invalid or expired authentication token") from None

    return AuthContext(user=user, access_token=credentials.credentials)


def get_user_db(auth: Annotated[AuthContext, Depends(get_auth_context)]) -> Client:
    """A database client that acts as the signed-in user (row-level security applies)."""
    return get_user_supabase(auth.access_token)


def get_current_vendor_id(
    auth: Annotated[AuthContext, Depends(get_auth_context)],
    db: Annotated[Client, Depends(get_user_db)],
) -> str:
    """The signed-in user's vendor id; 404 if they have not created a vendor profile."""
    return get_vendor_id(db, str(auth.user.id))


CurrentAuth = Annotated[AuthContext, Depends(get_auth_context)]
UserDb = Annotated[Client, Depends(get_user_db)]
CurrentVendorId = Annotated[str, Depends(get_current_vendor_id)]
