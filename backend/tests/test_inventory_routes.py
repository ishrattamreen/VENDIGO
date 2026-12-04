from types import SimpleNamespace

import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.inventory import routes as inventory_routes


@pytest.fixture
def inventory_client():
    fake_user = SimpleNamespace(id="user-123")
    fake_database = object()

    app.dependency_overrides[inventory_routes.get_current_user] = (
        lambda: fake_user
    )
    app.dependency_overrides[inventory_routes.get_database_client] = (
        lambda: fake_database
    )

    yield TestClient(app)

    app.dependency_overrides.clear()


def test_list_inventory(inventory_client, monkeypatch):
    monkeypatch.setattr(
        inventory_routes,
        "get_vendor_id",
        lambda client, user_id: "vendor-123",
    )
    monkeypatch.setattr(
        inventory_routes,
        "list_inventory",
        lambda client, vendor_id: [{"id": "item-1", "quantity_value": 5}],
    )

    response = inventory_client.get("/api/v1/inventory")

    assert response.status_code == 200
    assert response.json()[0]["id"] == "item-1"


def test_add_inventory_item(inventory_client, monkeypatch):
    captured = {}

    monkeypatch.setattr(
        inventory_routes,
        "get_vendor_id",
        lambda client, user_id: "vendor-123",
    )

    def mock_create(client, vendor_id, payload):
        captured["vendor_id"] = vendor_id
        captured["payload"] = payload
        return {"id": "item-1", **payload}

    monkeypatch.setattr(
        inventory_routes,
        "create_inventory_item",
        mock_create,
    )

    response = inventory_client.post(
        "/api/v1/inventory",
        json={
            "product_id": "11111111-1111-4111-8111-111111111111",
            "quantity_value": 5,
            "quantity_unit": "kg",
            "indicative_price_inr": 20,
        },
    )

    assert response.status_code == 200
    assert captured["vendor_id"] == "vendor-123"
    assert captured["payload"]["quantity_unit"] == "kg"


def test_add_inventory_rejects_negative_quantity(inventory_client):
    response = inventory_client.post(
        "/api/v1/inventory",
        json={
            "product_id": "11111111-1111-4111-8111-111111111111",
            "quantity_value": -5,
            "quantity_unit": "kg",
        },
    )

    assert response.status_code == 422


def test_update_inventory_item(inventory_client, monkeypatch):
    captured = {}

    monkeypatch.setattr(
        inventory_routes,
        "get_vendor_id",
        lambda client, user_id: "vendor-123",
    )

    def mock_update(client, vendor_id, inventory_id, updates):
        captured["vendor_id"] = vendor_id
        captured["inventory_id"] = inventory_id
        captured["updates"] = updates
        return {"id": inventory_id, **updates}

    monkeypatch.setattr(
        inventory_routes,
        "update_inventory_item",
        mock_update,
    )

    response = inventory_client.put(
        "/api/v1/inventory/item-1",
        json={"quantity_value": 10},
    )

    assert response.status_code == 200
    assert captured["vendor_id"] == "vendor-123"
    assert captured["inventory_id"] == "item-1"


def test_delete_inventory_item(inventory_client, monkeypatch):
    captured = {}

    monkeypatch.setattr(
        inventory_routes,
        "get_vendor_id",
        lambda client, user_id: "vendor-123",
    )

    def mock_delete(client, vendor_id, inventory_id):
        captured["vendor_id"] = vendor_id
        captured["inventory_id"] = inventory_id
        return {"message": "Inventory item deleted successfully"}

    monkeypatch.setattr(
        inventory_routes,
        "delete_inventory_item",
        mock_delete,
    )

    response = inventory_client.delete(
        "/api/v1/inventory/item-1"
    )

    assert response.status_code == 200
    assert captured["vendor_id"] == "vendor-123"


def test_inventory_rejects_missing_authentication():
    app.dependency_overrides.clear()

    response = TestClient(app).get("/api/v1/inventory")

    assert response.status_code == 401
