from types import SimpleNamespace

import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.vendors import routes as vendor_routes


@pytest.fixture
def vendor_client():
    fake_user = SimpleNamespace(
        id="user-123",
        phone="+919876543210",
    )

    fake_database = object()

    app.dependency_overrides[vendor_routes.get_current_user] = (
        lambda: fake_user
    )
    app.dependency_overrides[vendor_routes.get_database_client] = (
        lambda: fake_database
    )

    yield TestClient(app)

    app.dependency_overrides.clear()


def test_register_vendor(vendor_client, monkeypatch):
    captured = {}

    def mock_create(client, user, request):
        captured["user_id"] = user.id
        captured["display_name"] = request.display_name
        return {
            "id": "vendor-123",
            "display_name": request.display_name,
        }

    monkeypatch.setattr(vendor_routes, "create_vendor", mock_create)

    response = vendor_client.post(
        "/api/v1/vendors/register",
        json={
            "display_name": "Sameer Shop",
            "vendor_category": "Vegetables",
        },
    )

    assert response.status_code == 200
    assert response.json()["id"] == "vendor-123"
    assert captured["user_id"] == "user-123"
    assert captured["display_name"] == "Sameer Shop"


def test_get_vendor_profile(vendor_client, monkeypatch):
    monkeypatch.setattr(
        vendor_routes,
        "get_vendor",
        lambda client, user_id: {
            "id": "vendor-123",
            "display_name": "Sameer Shop",
        },
    )

    response = vendor_client.get("/api/v1/vendors/me")

    assert response.status_code == 200
    assert response.json()["display_name"] == "Sameer Shop"


def test_get_vendor_profile_not_found(vendor_client, monkeypatch):
    monkeypatch.setattr(
        vendor_routes,
        "get_vendor",
        lambda client, user_id: None,
    )

    response = vendor_client.get("/api/v1/vendors/me")

    assert response.status_code == 404


def test_update_vendor_profile(vendor_client, monkeypatch):
    captured = {}

    def mock_update(client, user_id, updates):
        captured["user_id"] = user_id
        captured["updates"] = updates
        return {
            "id": "vendor-123",
            **updates,
        }

    monkeypatch.setattr(vendor_routes, "update_vendor", mock_update)

    response = vendor_client.put(
        "/api/v1/vendors/me",
        json={"display_name": "Updated Shop"},
    )

    assert response.status_code == 200
    assert response.json()["display_name"] == "Updated Shop"
    assert captured["user_id"] == "user-123"


def test_update_vendor_rejects_empty_request(vendor_client):
    response = vendor_client.put(
        "/api/v1/vendors/me",
        json={},
    )

    assert response.status_code == 400


def test_vendor_registration_rejects_short_name(vendor_client):
    response = vendor_client.post(
        "/api/v1/vendors/register",
        json={"display_name": "A"},
    )

    assert response.status_code == 422


def test_vendor_routes_reject_missing_authentication():
    app.dependency_overrides.clear()

    response = TestClient(app).get("/api/v1/vendors/me")

    assert response.status_code == 401
