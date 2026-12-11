from app.errors import BadRequestError
from app.stops import routes as stop_routes

TARGET_ID = "33333333-3333-4333-8333-333333333333"


def test_list_my_stop_requests(signed_in, monkeypatch):
    row = {"id": "s1", "vendor_id": TARGET_ID, "vendor_name": "Lakshmi", "vendor_area": "Hitech City"}
    monkeypatch.setattr(stop_routes, "list_stop_requests", lambda client, vendor_id: [row])

    response = signed_in.get("/api/v1/stop-requests")

    assert response.status_code == 200
    assert response.json()[0]["vendor_name"] == "Lakshmi"


def test_request_a_stop(signed_in, monkeypatch):
    captured = {}

    def mock_create(client, requester, target):
        captured.update(requester=requester, target=target)
        return {"id": "s1", "vendor_id": target, "vendor_name": "Lakshmi", "vendor_area": "Hitech City"}

    monkeypatch.setattr(stop_routes, "create_stop_request", mock_create)

    response = signed_in.post("/api/v1/stop-requests", json={"vendor_id": TARGET_ID})

    assert response.status_code == 201
    assert captured == {"requester": "vendor-123", "target": TARGET_ID}


def test_a_business_rule_failure_is_a_400(signed_in, monkeypatch):
    def reject(client, requester, target):
        raise BadRequestError("That vendor is not live right now.")

    monkeypatch.setattr(stop_routes, "create_stop_request", reject)

    response = signed_in.post("/api/v1/stop-requests", json={"vendor_id": TARGET_ID})

    assert response.status_code == 400
    assert response.json() == {"detail": "That vendor is not live right now."}


def test_stop_request_needs_a_valid_vendor_id(signed_in):
    assert signed_in.post("/api/v1/stop-requests", json={"vendor_id": "nope"}).status_code == 422


def test_stop_requests_require_authentication(client):
    assert client.get("/api/v1/stop-requests").status_code == 401
