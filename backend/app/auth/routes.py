import logging

from fastapi import APIRouter

from app.auth.schemas import (
    AuthenticatedUserResponse,
    AuthTokenResponse,
    LoginRequest,
    LogoutResponse,
    OTPRequestResponse,
    RefreshTokenRequest,
    RegisterRequest,
    VerifyOTPRequest,
)
from app.auth.service import logout, refresh_session, request_otp, verify_otp
from app.dependencies import CurrentAuth
from app.errors import BadRequestError, UnauthorizedError

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/auth", tags=["Authentication"])

OTP_REQUESTED_MESSAGE = "If eligible, an OTP will be sent to your phone"


def token_response(session) -> dict:
    """The JSON the frontend stores after verify-otp and refresh."""
    return {
        "access_token": session.access_token,
        "refresh_token": session.refresh_token,
        "token_type": session.token_type,
        "expires_in": session.expires_in,
        "user": {"id": str(session.user.id), "phone": session.user.phone},
    }


def request_phone_otp(phone: str, should_create_user: bool) -> dict[str, str]:
    """Ask Supabase to text a code.

    Failures are deliberately reported with one generic message so the response never
    reveals whether a phone number already has an account.
    """
    try:
        request_otp(phone=phone, should_create_user=should_create_user)
    except Exception:
        logger.exception("Supabase OTP request failed")
        raise BadRequestError("Unable to process OTP request") from None
    return {"message": OTP_REQUESTED_MESSAGE}


@router.post("/register", response_model=OTPRequestResponse)
def register(request: RegisterRequest):
    return request_phone_otp(phone=request.phone, should_create_user=True)


@router.post("/login", response_model=OTPRequestResponse)
def login(request: LoginRequest):
    return request_phone_otp(phone=request.phone, should_create_user=False)


@router.post("/verify-otp", response_model=AuthTokenResponse)
def verify_phone_otp(request: VerifyOTPRequest):
    try:
        session = verify_otp(phone=request.phone, token=request.token).session
    except Exception:
        logger.exception("Supabase OTP verification failed")
        raise UnauthorizedError("OTP verification failed") from None

    if session is None or session.user is None:
        raise UnauthorizedError("OTP verification failed")

    return token_response(session)


@router.post("/refresh", response_model=AuthTokenResponse)
def refresh(request: RefreshTokenRequest):
    """Swap a refresh token for a new session. The old refresh token stops working."""
    return token_response(refresh_session(request.refresh_token))


@router.get("/me", response_model=AuthenticatedUserResponse)
def get_me(auth: CurrentAuth):
    return {"id": str(auth.user.id), "phone": auth.user.phone}


@router.post("/logout", response_model=LogoutResponse)
def logout_user(request: RefreshTokenRequest):
    """Revoke the session. Takes the refresh token only, so it works with an expired access token."""
    logout(request.refresh_token)
    return {"message": "Logged out successfully"}
