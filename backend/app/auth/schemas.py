from pydantic import BaseModel, Field


class PhoneAuthRequest(BaseModel):
    phone: str = Field(
        pattern=r"^\+[1-9]\d{7,14}$",
        description="Phone number in E.164 format",
        examples=["+919876543210"],
    )


class RegisterRequest(PhoneAuthRequest):
    pass


class LoginRequest(PhoneAuthRequest):
    pass


class VerifyOTPRequest(BaseModel):
    phone: str = Field(
        pattern=r"^\+[1-9]\d{7,14}$",
    )
    token: str = Field(
        pattern=r"^\d{6}$",
        description="Six-digit SMS OTP",
    )


class OTPRequestResponse(BaseModel):
    message: str


class AuthenticatedUserResponse(BaseModel):
    id: str
    phone: str | None = None


class AuthTokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str
    expires_in: int
    user: AuthenticatedUserResponse


class LogoutResponse(BaseModel):
    message: str


class RefreshTokenRequest(BaseModel):
    refresh_token: str = Field(min_length=1)
