import logging

from app.database import get_auth_client
from app.errors import AppError, UnauthorizedError, UpstreamError

logger = logging.getLogger(__name__)

# HTTP statuses Supabase uses when a token is unknown, expired or already revoked.
_INVALID_TOKEN_STATUSES = {400, 401, 403, 404, 422}


def _translate_auth_error(exc: Exception) -> AppError:
    """Tell "your token is no good" (401) apart from "the auth service failed" (502)."""
    if getattr(exc, "status", None) in _INVALID_TOKEN_STATUSES:
        return UnauthorizedError("Invalid or expired refresh token")
    logger.exception("Supabase auth request failed", exc_info=exc)
    return UpstreamError("Authentication service is unavailable")


def request_otp(phone: str, should_create_user: bool) -> None:
    """Request an SMS OTP for registration or login."""
    get_auth_client().auth.sign_in_with_otp(
        {
            "phone": phone,
            "options": {
                "should_create_user": should_create_user,
                "channel": "sms",
            },
        }
    )


def verify_otp(phone: str, token: str):
    """Verify an SMS OTP and return the Supabase authentication response."""
    return get_auth_client().auth.verify_otp(
        {
            "phone": phone,
            "token": token,
            "type": "sms",
        }
    )


def get_authenticated_user(access_token: str):
    """Retrieve the user associated with an access token."""
    response = get_auth_client().auth.get_user(jwt=access_token)

    if response is None:
        raise ValueError("Authentication failed")

    return response.user


def refresh_session(refresh_token: str):
    """Exchange a refresh token for a new session (new access and refresh tokens)."""
    try:
        response = get_auth_client().auth.refresh_session(refresh_token)
    except Exception as exc:
        raise _translate_auth_error(exc) from exc

    session = response.session
    if session is None or session.user is None:
        raise UnauthorizedError("Invalid or expired refresh token")
    return session


def logout(refresh_token: str) -> None:
    """Revoke the session that owns this refresh token.

    Needs only the refresh token, so it still works after the access token has expired.
    It is idempotent: a token that is already invalid has nothing left to revoke.
    """
    client = get_auth_client()

    try:
        client.auth.refresh_session(refresh_token)  # restores a session we are allowed to revoke
    except Exception as exc:
        error = _translate_auth_error(exc)
        if isinstance(error, UnauthorizedError):
            return
        raise error from exc

    try:
        client.auth.sign_out({"scope": "local"})
    except Exception as exc:
        logger.exception("Supabase sign-out failed")
        raise UpstreamError("Unable to complete logout") from exc
