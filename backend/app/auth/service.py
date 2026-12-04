from supabase import create_client

from app.config import settings


def get_auth_client():
    """Create an isolated Supabase client for one operation."""
    return create_client(
        settings.SUPABASE_URL,
        settings.SUPABASE_KEY,
    )


def request_otp(phone: str, should_create_user: bool) -> None:
    """Request an SMS OTP for registration or login."""
    client = get_auth_client()

    client.auth.sign_in_with_otp(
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
    client = get_auth_client()

    return client.auth.verify_otp(
        {
            "phone": phone,
            "token": token,
            "type": "sms",
        }
    )


def get_authenticated_user(access_token: str):
    """Retrieve the user associated with an access token."""
    client = get_auth_client()

    response = client.auth.get_user(jwt=access_token)

    if response is None:
        raise ValueError("Authentication failed")

    return response.user


def logout(access_token: str, refresh_token: str) -> None:
    """Restore and revoke the current user's session."""
    client = get_auth_client()

    client.auth.set_session(
        access_token,
        refresh_token,
    )

    client.auth.sign_out(
        {"scope": "local"}
    )
