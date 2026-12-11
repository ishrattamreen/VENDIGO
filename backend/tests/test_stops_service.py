import pytest

from app.errors import BadRequestError, NotFoundError
from app.stops.service import create_stop_request, list_stop_requests
from tests.fakes import FakeSupabase

CREATED_ROW = {
    "id": "s1",
    "requester_vendor_id": "me",
    "target_vendor_id": "v-live",
    "target_name": "Lakshmi Fruit Corner",
    "target_area": "Hitech City",
    "created_at": "2026-01-01T00:00:00+00:00",
}


def make_db():
    db = FakeSupabase(
        vendors_public=[
            {"id": "v-live", "display_name": "Lakshmi Fruit Corner", "is_live": True},
            {"id": "v-off", "display_name": "Street Snacks Hub", "is_live": False},
        ]
    )
    db.rpc_results["create_stop_request"] = CREATED_ROW
    return db


def test_cannot_request_a_stop_from_your_own_cart():
    db = make_db()
    with pytest.raises(BadRequestError):
        create_stop_request(db, "me", "me")
    assert db.rpc_calls == []


def test_unknown_vendor_is_not_found():
    with pytest.raises(NotFoundError):
        create_stop_request(make_db(), "me", "nobody")


def test_offline_vendor_is_rejected_before_touching_the_database_function():
    db = make_db()
    with pytest.raises(BadRequestError):
        create_stop_request(db, "me", "v-off")
    assert db.rpc_calls == []


def test_live_vendor_creates_the_request_through_the_database_function():
    db = make_db()
    result = create_stop_request(db, "me", "v-live")

    assert db.rpc_calls == [("create_stop_request", {"target_vendor_id": "v-live"})]
    assert result == {
        "id": "s1",
        "vendor_id": "v-live",
        "vendor_name": "Lakshmi Fruit Corner",
        "vendor_area": "Hitech City",
        "created_at": "2026-01-01T00:00:00+00:00",
    }


def test_the_database_function_may_return_a_one_item_list():
    db = make_db()
    db.rpc_results["create_stop_request"] = [CREATED_ROW]
    assert create_stop_request(db, "me", "v-live")["id"] == "s1"


def test_list_shows_only_my_requests_newest_first():
    def row(row_id, requester, target, name, area, created_at):
        return {
            "id": row_id,
            "requester_vendor_id": requester,
            "target_vendor_id": target,
            "target_name": name,
            "target_area": area,
            "created_at": created_at,
        }

    db = FakeSupabase(
        stop_requests=[
            row("s1", "me", "a", "A", "X", "2026-01"),
            row("s2", "me", "b", "B", "", "2026-02"),
            row("s3", "other", "a", "A", "X", "2026-03"),
        ]
    )
    requests = list_stop_requests(db, "me")

    assert [r["id"] for r in requests] == ["s2", "s1"]
    assert (requests[0]["vendor_name"], requests[0]["vendor_area"]) == ("B", "")
