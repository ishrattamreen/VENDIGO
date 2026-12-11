from supabase import Client, create_client

from app.config import get_settings


def get_auth_client() -> Client:
    """A fresh Supabase client for one auth operation (OTP, verify, get user, sign out).

    Clients keep per-user session state, so they are never shared between requests.
    """
    settings = get_settings()
    return create_client(settings.SUPABASE_URL, settings.SUPABASE_KEY)


def get_user_supabase(access_token: str) -> Client:
    """A Supabase client acting as the signed-in user.

    PostgreSQL row-level security evaluates this user's JWT, which is why the app uses the
    anon key and never the service_role key.
    """
    client = get_auth_client()
    client.postgrest.auth(access_token)
    return client
