
from supabase import Client, create_client

from app.config import settings


def get_user_supabase(access_token: str) -> Client:
    """
    Create a Supabase client authenticated as the current user.
    PostgreSQL RLS will evaluate this user's JWT.
    """
    client = create_client(
        settings.SUPABASE_URL,
        settings.SUPABASE_KEY,
    )

    client.postgrest.auth(access_token)

    return client
