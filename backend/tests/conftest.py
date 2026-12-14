import os

# Settings are read lazily, but the app is created at import time and needs these.
os.environ.setdefault("SUPABASE_URL", "http://localhost:54321")
os.environ.setdefault("SUPABASE_KEY", "test-anon-key")

from types import SimpleNamespace  # noqa: E402

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app.dependencies import (  # noqa: E402
    AuthContext,
    get_auth_context,
    get_current_vendor_id,
    get_user_db,
)
from app.main import app  # noqa: E402

TEST_USER = SimpleNamespace(id="user-123", phone="+919876543210")
TEST_TOKEN = "test-access-token"


@pytest.fixture
def client():
    yield TestClient(app)
    app.dependency_overrides.clear()


@pytest.fixture
def signed_in(client):
    """A client whose requests are authenticated as TEST_USER, with a stand-in database."""
    app.dependency_overrides[get_auth_context] = lambda: AuthContext(user=TEST_USER, access_token=TEST_TOKEN)
    app.dependency_overrides[get_user_db] = lambda: object()
    app.dependency_overrides[get_current_vendor_id] = lambda: "vendor-123"
    return client
