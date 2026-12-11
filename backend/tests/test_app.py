import pytest
from fastapi.testclient import TestClient
from postgrest.exceptions import APIError

from app.config import Settings
from app.main import app
from app.vendors import routes as vendor_routes


def test_health_check(client):
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "healthy"


def preflight(client, origin):
    return client.options(
        "/api/v1/vendors/me",
        headers={
            "Origin": origin,
            "Access-Control-Request-Method": "GET",
            "Access-Control-Request-Headers": "authorization",
        },
    )


def test_cors_allows_the_frontend_dev_origin(client):
    response = preflight(client, "http://localhost:5173")
    assert response.status_code == 200
    assert response.headers["access-control-allow-origin"] == "http://localhost:5173"


def test_cors_blocks_unknown_origins(client):
    response = preflight(client, "https://evil.example")
    assert "access-control-allow-origin" not in response.headers


def test_cors_origins_setting_is_parsed():
    settings = Settings(
        _env_file=None,
        SUPABASE_URL="x",
        SUPABASE_KEY="y",
        CORS_ORIGINS=" https://a.example , ,https://b.example",
    )
    assert settings.cors_origin_list == ["https://a.example", "https://b.example"]


@pytest.mark.parametrize(
    ("code", "status"),
    [("23505", 409), ("23503", 400), ("42501", 403), ("PGRST301", 401)],
)
def test_database_errors_map_to_friendly_statuses(signed_in, monkeypatch, code, status):
    def boom(client, user_id):
        raise APIError({"message": "db said no", "code": code, "details": None, "hint": None})

    monkeypatch.setattr(vendor_routes, "get_vendor", boom)

    response = signed_in.get("/api/v1/vendors/me")

    assert response.status_code == status
    assert "db said no" not in response.text


def test_unexpected_errors_return_a_generic_500(signed_in, monkeypatch):
    def boom(client, user_id):
        raise RuntimeError("secret internal detail")

    monkeypatch.setattr(vendor_routes, "get_vendor", boom)

    response = TestClient(app, raise_server_exceptions=False).get("/api/v1/vendors/me")

    assert response.status_code == 500
    assert response.json() == {"detail": "Internal server error"}
