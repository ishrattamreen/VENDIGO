from app.notifications import routes as notification_routes


def test_list_notifications(signed_in, monkeypatch):
    rows = [{"id": "n1", "message": "Welcome to VENDIGO!", "created_at": "2026-01-01T00:00:00+00:00"}]
    monkeypatch.setattr(notification_routes, "list_notifications", lambda client, vendor_id: rows)

    response = signed_in.get("/api/v1/notifications")

    assert response.status_code == 200
    assert response.json()[0]["message"] == "Welcome to VENDIGO!"


def test_clear_notifications(signed_in, monkeypatch):
    calls = []
    monkeypatch.setattr(
        notification_routes,
        "clear_notifications",
        lambda client, vendor_id: calls.append(vendor_id) or {"message": "Notifications cleared"},
    )

    response = signed_in.delete("/api/v1/notifications")

    assert response.status_code == 200
    assert calls == ["vendor-123"]


def test_notifications_require_authentication(client):
    assert client.get("/api/v1/notifications").status_code == 401
