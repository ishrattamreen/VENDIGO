from app.errors import ConflictError
from app.vendors import routes as vendor_routes


def test_register_vendor(signed_in, monkeypatch):
    captured = {}

    def mock_create(client, user, request):
        captured["user_id"] = user.id
        captured["display_name"] = request.display_name
        captured["locality"] = request.locality
        return {"id": "vendor-123", "display_name": request.display_name, "locality": request.locality}

    monkeypatch.setattr(vendor_routes, "create_vendor", mock_create)

    response = signed_in.post(
        "/api/v1/vendors/register",
        json={"display_name": "Sameer Shop", "vendor_category": "Vegetables", "locality": "Madhapur"},
    )

    assert response.status_code == 201
    assert response.json()["id"] == "vendor-123"
    assert response.json()["locality"] == "Madhapur"
    assert captured == {"user_id": "user-123", "display_name": "Sameer Shop", "locality": "Madhapur"}


def test_register_vendor_twice_is_409(signed_in, monkeypatch):
    def mock_create(client, user, request):
        raise ConflictError("Vendor profile already exists")

    monkeypatch.setattr(vendor_routes, "create_vendor", mock_create)

    response = signed_in.post("/api/v1/vendors/register", json={"display_name": "Sameer Shop"})

    assert response.status_code == 409
    assert response.json() == {"detail": "Vendor profile already exists"}


def test_registration_rejects_a_short_name(signed_in):
    assert signed_in.post("/api/v1/vendors/register", json={"display_name": "A"}).status_code == 422


def test_get_vendor_profile(signed_in, monkeypatch):
    vendor = {"id": "vendor-123", "display_name": "Sameer Shop"}
    monkeypatch.setattr(vendor_routes, "get_vendor", lambda client, user_id: vendor)

    response = signed_in.get("/api/v1/vendors/me")

    assert response.status_code == 200
    assert response.json()["display_name"] == "Sameer Shop"


def test_get_vendor_profile_not_found(signed_in, monkeypatch):
    monkeypatch.setattr(vendor_routes, "get_vendor", lambda client, user_id: None)

    response = signed_in.get("/api/v1/vendors/me")

    assert response.status_code == 404
    assert response.json() == {"detail": "Vendor profile not found"}


def test_update_vendor_profile(signed_in, monkeypatch):
    captured = {}

    def mock_update(client, user_id, updates):
        captured["user_id"], captured["updates"] = user_id, updates
        return {"id": "vendor-123", **updates}

    monkeypatch.setattr(vendor_routes, "update_vendor", mock_update)

    response = signed_in.put("/api/v1/vendors/me", json={"display_name": "Updated Shop"})

    assert response.status_code == 200
    assert response.json()["display_name"] == "Updated Shop"
    assert captured == {"user_id": "user-123", "updates": {"display_name": "Updated Shop"}}


def test_update_rejects_an_empty_request(signed_in):
    assert signed_in.put("/api/v1/vendors/me", json={}).status_code == 400


def test_update_rejects_a_null_name(signed_in):
    assert signed_in.put("/api/v1/vendors/me", json={"display_name": None}).status_code == 422


def test_vendor_routes_require_authentication(client):
    assert client.get("/api/v1/vendors/me").status_code == 401


def test_locality_name_and_id_cannot_both_be_sent(signed_in):
    locality_id = "11111111-1111-4111-8111-111111111111"
    body = {"display_name": "Sameer Shop", "locality": "Madhapur", "locality_id": locality_id}
    assert signed_in.post("/api/v1/vendors/register", json=body).status_code == 422
    assert signed_in.put("/api/v1/vendors/me", json=body).status_code == 422


def test_vendor_response_hides_private_columns(signed_in, monkeypatch):
    row = {"id": "vendor-123", "display_name": "Sameer Shop", "auth_user_id": "secret", "phone_number": "+91"}
    monkeypatch.setattr(vendor_routes, "get_vendor", lambda client, user_id: row)

    body = signed_in.get("/api/v1/vendors/me").json()

    assert "auth_user_id" not in body and "phone_number" not in body


def test_set_availability(signed_in, monkeypatch):
    captured = {}

    def mock_set(client, user_id, is_live):
        captured.update(user_id=user_id, is_live=is_live)
        return {"id": "vendor-123", "display_name": "Sameer Shop", "is_live": is_live}

    monkeypatch.setattr(vendor_routes, "set_availability", mock_set)

    response = signed_in.put("/api/v1/vendors/me/availability", json={"is_live": True})

    assert response.status_code == 200
    assert response.json()["is_live"] is True
    assert captured == {"user_id": "user-123", "is_live": True}


def test_set_availability_needs_a_boolean(signed_in):
    assert signed_in.put("/api/v1/vendors/me/availability", json={}).status_code == 422


def test_vendor_list_returns_public_fields_only(signed_in, monkeypatch):
    rows = [
        {
            "id": "v1",
            "display_name": "Lakshmi",
            "locality": "Madhapur",
            "is_live": True,
            "products": "Mangoes",
            "phone_number": "+91",  # must never be returned
        }
    ]
    monkeypatch.setattr(vendor_routes, "list_vendors", lambda client, vendor_id: rows)

    response = signed_in.get("/api/v1/vendors")

    assert response.status_code == 200
    assert response.json() == [
        {
            "id": "v1",
            "display_name": "Lakshmi",
            "vendor_category": None,
            "locality": "Madhapur",
            "is_live": True,
            "latitude": None,
            "longitude": None,
            "products": "Mangoes",
        }
    ]
