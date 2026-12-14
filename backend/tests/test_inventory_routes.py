from app.inventory import routes as inventory_routes

PRODUCT_ID = "11111111-1111-4111-8111-111111111111"
ITEM_ID = "22222222-2222-4222-8222-222222222222"


def item(**overrides):
    base = {
        "id": ITEM_ID,
        "product_name": "Tomatoes",
        "category": "Vegetables",
        "quantity_value": 5,
        "quantity_unit": "kg",
    }
    return {**base, **overrides}


def test_list_inventory(signed_in, monkeypatch):
    monkeypatch.setattr(inventory_routes, "list_inventory", lambda client, vendor_id: [item()])

    response = signed_in.get("/api/v1/inventory")

    assert response.status_code == 200
    assert response.json()[0]["product_name"] == "Tomatoes"
    assert response.json()[0]["quantity_value"] == 5


def test_add_inventory_item_by_product_name(signed_in, monkeypatch):
    captured = {}

    def mock_create(client, vendor_id, payload):
        captured["vendor_id"], captured["payload"] = vendor_id, payload
        return item(product_name=payload["product_name"])

    monkeypatch.setattr(inventory_routes, "create_inventory_item", mock_create)

    response = signed_in.post(
        "/api/v1/inventory",
        json={
            "product_name": "Fresh carrots",
            "category": "Vegetables",
            "quantity_value": 5,
            "quantity_unit": "kg",
            "indicative_price_inr": 20,
        },
    )

    assert response.status_code == 201
    assert response.json()["product_name"] == "Fresh carrots"
    assert captured["vendor_id"] == "vendor-123"
    assert captured["payload"]["category"] == "Vegetables"


def test_add_inventory_item_by_product_id(signed_in, monkeypatch):
    monkeypatch.setattr(inventory_routes, "create_inventory_item", lambda client, vendor_id, payload: item())

    response = signed_in.post(
        "/api/v1/inventory", json={"product_id": PRODUCT_ID, "quantity_value": 5, "quantity_unit": "kg"}
    )

    assert response.status_code == 201


def test_add_inventory_needs_exactly_one_product_reference(signed_in):
    neither = {"quantity_value": 5, "quantity_unit": "kg"}
    both = {**neither, "product_id": PRODUCT_ID, "product_name": "Tomatoes"}

    assert signed_in.post("/api/v1/inventory", json=neither).status_code == 422
    assert signed_in.post("/api/v1/inventory", json=both).status_code == 422


def test_add_inventory_rejects_negative_quantity(signed_in):
    response = signed_in.post(
        "/api/v1/inventory", json={"product_name": "Tomatoes", "quantity_value": -5, "quantity_unit": "kg"}
    )
    assert response.status_code == 422


def test_update_inventory_item(signed_in, monkeypatch):
    captured = {}

    def mock_update(client, vendor_id, inventory_id, updates):
        captured.update(vendor_id=vendor_id, inventory_id=inventory_id, updates=updates)
        return item(quantity_value=10)

    monkeypatch.setattr(inventory_routes, "update_inventory_item", mock_update)

    response = signed_in.put(f"/api/v1/inventory/{ITEM_ID}", json={"quantity_value": 10})

    assert response.status_code == 200
    assert response.json()["quantity_value"] == 10
    assert captured["vendor_id"] == "vendor-123" and captured["inventory_id"] == ITEM_ID


def test_inventory_id_must_be_a_uuid(signed_in):
    assert signed_in.put("/api/v1/inventory/item-1", json={"quantity_value": 10}).status_code == 422


def test_delete_inventory_item(signed_in, monkeypatch):
    captured = {}

    def mock_delete(client, vendor_id, inventory_id):
        captured.update(vendor_id=vendor_id, inventory_id=inventory_id)
        return {"message": "Inventory item deleted successfully"}

    monkeypatch.setattr(inventory_routes, "delete_inventory_item", mock_delete)

    response = signed_in.delete(f"/api/v1/inventory/{ITEM_ID}")

    assert response.status_code == 200
    assert captured == {"vendor_id": "vendor-123", "inventory_id": ITEM_ID}


def test_inventory_requires_authentication(client):
    assert client.get("/api/v1/inventory").status_code == 401
