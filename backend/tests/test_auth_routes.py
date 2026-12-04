from types import SimpleNamespace

import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.auth import routes as auth_routes


@pytest.fixture
def client():
    return TestClient(app)


def test_register_requests_otp(client, monkeypatch):
    calls = []

    def mock_request_otp(phone, should_create_user):
        calls.append((phone, should_create_user))

    monkeypatch.setattr(auth_routes, "request_otp", mock_request_otp)

    response = client.post(
        "/api/v1/auth/register",
        json={"phone": "+919876543210"},
    )

    assert response.status_code == 200
    assert response.json()["message"] == "If eligible, an OTP will be sent to your phone"
    assert calls == [("+919876543210", True)]


def test_login_requests_otp(client, monkeypatch):
    calls = []

    def mock_request_otp(phone, should_create_user):
        calls.append((phone, should_create_user))

    monkeypatch.setattr(auth_routes, "request_otp", mock_request_otp)

    response = client.post(
        "/api/v1/auth/login",
        json={"phone": "+919876543210"},
    )

    assert response.status_code == 200
    assert response.json()["message"] == "If eligible, an OTP will be sent to your phone"
    assert calls == [("+919876543210", False)]


def test_register_rejects_invalid_phone(client):
    response = client.post(
        "/api/v1/auth/register",
        json={"phone": "9876543210"},
    )

    assert response.status_code == 422


def test_verify_otp_returns_tokens(client, monkeypatch):
    fake_user = SimpleNamespace(
        id="user-123",
        phone="+919876543210",
    )

    fake_session = SimpleNamespace(
        access_token="test-access-token",
        refresh_token="test-refresh-token",
        token_type="bearer",
        expires_in=3600,
        user=fake_user,
    )

    fake_response = SimpleNamespace(session=fake_session)

    def mock_verify_otp(phone, token):
        assert phone == "+919876543210"
        assert token == "123456"
        return fake_response

    monkeypatch.setattr(auth_routes, "verify_otp", mock_verify_otp)

    response = client.post(
        "/api/v1/auth/verify-otp",
        json={
            "phone": "+919876543210",
            "token": "123456",
        },
    )

    assert response.status_code == 200
    data = response.json()

    assert data["access_token"] == "test-access-token"
    assert data["refresh_token"] == "test-refresh-token"
    assert data["user"]["id"] == "user-123"
    assert data["user"]["phone"] == "+919876543210"


def test_verify_otp_rejects_invalid_token_format(client):
    response = client.post(
        "/api/v1/auth/verify-otp",
        json={
            "phone": "+919876543210",
            "token": "123",
        },
    )

    assert response.status_code == 422


def test_me_returns_authenticated_user(client, monkeypatch):
    fake_user = SimpleNamespace(
        id="user-123",
        phone="+919876543210",
    )

    monkeypatch.setattr(
        auth_routes,
        "get_authenticated_user",
        lambda access_token: fake_user,
    )

    response = client.get(
        "/api/v1/auth/me",
        headers={"Authorization": "Bearer test-access-token"},
    )

    assert response.status_code == 200
    assert response.json() == {
        "id": "user-123",
        "phone": "+919876543210",
    }


def test_me_rejects_missing_token(client):
    response = client.get("/api/v1/auth/me")

    # Missing authentication credentials should return 401 Unauthorized.
    assert response.status_code == 401


def test_logout_revokes_session(client, monkeypatch):
    calls = []

    def mock_logout(access_token, refresh_token):
        calls.append((access_token, refresh_token))

    monkeypatch.setattr(auth_routes, "logout", mock_logout)
    monkeypatch.setattr(
        auth_routes,
        "get_authenticated_user",
        lambda access_token: SimpleNamespace(id="user-123", phone="+919876543210"),
    )

    response = client.post(
        "/api/v1/auth/logout",
        headers={"Authorization": "Bearer test-access-token"},
        json={"refresh_token": "test-refresh-token"},
    )

    assert response.status_code == 200
    assert response.json()["message"] == "Logged out successfully"
    assert calls == [("test-access-token", "test-refresh-token")]
