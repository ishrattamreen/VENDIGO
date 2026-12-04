import logging

from fastapi import APIRouter, Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.auth.schemas import (
    AuthTokenResponse,
    AuthenticatedUserResponse,
    LoginRequest,
    LogoutRequest,
    LogoutResponse,
    OTPRequestResponse,
    RegisterRequest,
    VerifyOTPRequest,
)
from app.auth.service import (
    get_authenticated_user,
    logout,
    request_otp,
    verify_otp,
)

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/auth", tags=["Authentication"])

bearer_scheme = HTTPBearer(auto_error=False)


def request_phone_otp(phone: str, should_create_user: bool):
    try:
        request_otp(
            phone=phone,
            should_create_user=should_create_user,
        )
        return {
            "message": "If eligible, an OTP will be sent to your phone"
        }

    except Exception:
        logger.exception("Supabase OTP request failed")
        raise HTTPException(
            status_code=400,
            detail="Unable to process OTP request",
        )


@router.post("/register", response_model=OTPRequestResponse)
def register(request: RegisterRequest):
    return request_phone_otp(
        phone=request.phone,
        should_create_user=True,
    )


@router.post("/login", response_model=OTPRequestResponse)
def login(request: LoginRequest):
    return request_phone_otp(
        phone=request.phone,
        should_create_user=False,
    )


@router.post("/verify-otp", response_model=AuthTokenResponse)
def verify_phone_otp(request: VerifyOTPRequest):
    try:
        response = verify_otp(
            phone=request.phone,
            token=request.token,
        )

        session = response.session

        if session is None or session.user is None:
            raise HTTPException(
                status_code=401,
                detail="OTP verification failed",
            )

        return {
            "access_token": session.access_token,
            "refresh_token": session.refresh_token,
            "token_type": session.token_type,
            "expires_in": session.expires_in,
            "user": {
                "id": str(session.user.id),
                "phone": session.user.phone,
            },
        }

    except HTTPException:
        raise

    except Exception:
        logger.exception("Supabase OTP verification failed")
        raise HTTPException(
            status_code=401,
            detail="OTP verification failed",
        )


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
):
    if credentials is None:
        raise HTTPException(
            status_code=401,
            detail="Authentication credentials are required",
            headers={"WWW-Authenticate": "Bearer"},
        )

    try:
        return get_authenticated_user(credentials.credentials)

    except Exception:
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired authentication token",
            headers={"WWW-Authenticate": "Bearer"},
        )


@router.get("/me", response_model=AuthenticatedUserResponse)
def get_me(current_user=Depends(get_current_user)):
    return {
        "id": str(current_user.id),
        "phone": current_user.phone,
    }


@router.post("/logout", response_model=LogoutResponse)
def logout_user(
    request: LogoutRequest,
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    current_user=Depends(get_current_user),
):
    try:
        logout(
            access_token=credentials.credentials,
            refresh_token=request.refresh_token,
        )

        return {"message": "Logged out successfully"}

    except Exception:
        logger.exception("Logout failed")
        raise HTTPException(
            status_code=401,
            detail="Unable to complete logout",
        )
