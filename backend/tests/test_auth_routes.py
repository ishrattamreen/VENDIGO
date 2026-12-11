from types import SimpleNamespace

from app import dependencies
from app.auth import routes as auth_routes
from app.errors import UnauthorizedError, UpstreamError

OTP_MESSAGE = "If eligible, an OTP will be sent to your phone"


def test_register_requests_otp(client, monkeypatch):
    calls = []
    monkeypatch.setattr(
        auth_routes,
        "request_otp",
        lambda phone, should_create_user: calls.append((phone, should_create_user)),
    )

    response = client.post("/api/v1/auth/register", json={"phone": "+919876543210"})

    assert response.status_code == 200
    assert response.json()["message"] == OTP_MESSAGE
    assert calls == [("+919876543210", True)]


def test_login_requests_otp(client, monkeypatch):
    calls = []
    monkeypatch.setattr(
        auth_routes,
        "request_otp",
        lambda phone, should_create_user: calls.append((phone, should_create_user)),
    )

    response = client.post("/api/v1/auth/login", json={"phone": "+919876543210"})

    assert response.status_code == 200
    assert calls == [("+919876543210", False)]


def test_otp_request_failure_is_a_generic_400(client, monkeypatch):
    def boom(phone, should_create_user):
        raise RuntimeError("supabase says this number is unknown")

    monkeypatch.setattr(auth_routes, "request_otp", boom)

    response = client.post("/api/v1/auth/login", json={"phone": "+919876543210"})

    assert response.status_code == 400
    assert response.json() == {"detail": "Unable to process OTP request"}


def test_register_rejects_invalid_phone(client):
    assert client.post("/api/v1/auth/register", json={"phone": "9876543210"}).status_code == 422


def test_verify_otp_returns_tokens(client, monkeypatch):
    user = SimpleNamespace(id="user-123", phone="+919876543210")
    session = SimpleNamespace(
        access_token="test-access-token",
        refresh_token="test-refresh-token",
        token_type="bearer",
        expires_in=3600,
        user=user,
    )

    def mock_verify_otp(phone, token):
        assert (phone, token) == ("+919876543210", "123456")
        return SimpleNamespace(session=session)

    monkeypatch.setattr(auth_routes, "verify_otp", mock_verify_otp)

    response = client.post("/api/v1/auth/verify-otp", json={"phone": "+919876543210", "token": "123456"})

    assert response.status_code == 200
    data = response.json()
    assert data["access_token"] == "test-access-token"
    assert data["refresh_token"] == "test-refresh-token"
    assert data["user"] == {"id": "user-123", "phone": "+919876543210"}


def test_verify_otp_with_wrong_code_is_401(client, monkeypatch):
    def boom(phone, token):
        raise RuntimeError("invalid token")

    monkeypatch.setattr(auth_routes, "verify_otp", boom)

    response = client.post("/api/v1/auth/verify-otp", json={"phone": "+919876543210", "token": "000000"})

    assert response.status_code == 401
    assert response.json() == {"detail": "OTP verification failed"}


def test_verify_otp_rejects_invalid_token_format(client):
    response = client.post("/api/v1/auth/verify-otp", json={"phone": "+919876543210", "token": "123"})
    assert response.status_code == 422


def test_me_returns_the_authenticated_user(client, monkeypatch):
    monkeypatch.setattr(
        dependencies,
        "get_authenticated_user",
        lambda access_token: SimpleNamespace(id="user-123", phone="+919876543210"),
    )

    response = client.get("/api/v1/auth/me", headers={"Authorization": "Bearer test-access-token"})

    assert response.status_code == 200
    assert response.json() == {"id": "user-123", "phone": "+919876543210"}


def test_me_rejects_missing_token(client):
    response = client.get("/api/v1/auth/me")
    assert response.status_code == 401
    assert response.headers["www-authenticate"] == "Bearer"


def test_me_rejects_an_invalid_token(client, monkeypatch):
    def boom(access_token):
        raise ValueError("bad jwt")

    monkeypatch.setattr(dependencies, "get_authenticated_user", boom)

    response = client.get("/api/v1/auth/me", headers={"Authorization": "Bearer nope"})

    assert response.status_code == 401
    assert response.json() == {"detail": "Invalid or expired authentication token"}


def test_refresh_returns_a_new_session(client, monkeypatch):
    user = SimpleNamespace(id="user-123", phone="+919876543210")
    session = SimpleNamespace(
        access_token="new-access",
        refresh_token="new-refresh",
        token_type="bearer",
        expires_in=3600,
        user=user,
    )
    calls = []
    monkeypatch.setattr(auth_routes, "refresh_session", lambda refresh_token: calls.append(refresh_token) or session)

    response = client.post("/api/v1/auth/refresh", json={"refresh_token": "old-refresh"})

    assert response.status_code == 200
    assert response.json()["access_token"] == "new-access"
    assert response.json()["refresh_token"] == "new-refresh"
    assert calls == ["old-refresh"]


def test_refresh_with_a_bad_token_is_401(client, monkeypatch):
    def reject(refresh_token):
        raise UnauthorizedError("Invalid or expired refresh token")

    monkeypatch.setattr(auth_routes, "refresh_session", reject)

    response = client.post("/api/v1/auth/refresh", json={"refresh_token": "bad"})

    assert response.status_code == 401
    assert response.json() == {"detail": "Invalid or expired refresh token"}


def test_refresh_requires_a_token_in_the_body(client):
    assert client.post("/api/v1/auth/refresh", json={}).status_code == 422


def test_logout_needs_only_the_refresh_token(client, monkeypatch):
    calls = []
    monkeypatch.setattr(auth_routes, "logout", lambda refresh_token: calls.append(refresh_token))

    response = client.post("/api/v1/auth/logout", json={"refresh_token": "test-refresh-token"})

    assert response.status_code == 200
    assert response.json()["message"] == "Logged out successfully"
    assert calls == ["test-refresh-token"]


def test_logout_reports_an_auth_service_outage(client, monkeypatch):
    def down(refresh_token):
        raise UpstreamError("Unable to complete logout")

    monkeypatch.setattr(auth_routes, "logout", down)

    response = client.post("/api/v1/auth/logout", json={"refresh_token": "r"})

    assert response.status_code == 502
