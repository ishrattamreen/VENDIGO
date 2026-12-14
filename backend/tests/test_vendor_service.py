from types import SimpleNamespace

import pytest

from app.errors import BadRequestError, ConflictError, NotFoundError
from app.notifications.service import list_notifications
from app.vendors.service import (
    create_vendor,
    get_vendor,
    get_vendor_id,
    list_vendors,
    set_availability,
    update_vendor,
)
from tests.fakes import FakeSupabase

USER = SimpleNamespace(id="user-1", phone="+919876543210")


def request(**overrides):
    fields = {
        "display_name": "Sameer Shop",
        "vendor_category": "Vegetables",
        "locality": "Madhapur",
        "locality_id": None,
    }
    return SimpleNamespace(**{**fields, **overrides})


def test_create_vendor_stores_only_client_settable_columns():
    db = FakeSupabase()
    create_vendor(db, USER, request())

    stored = db.tables["vendors"][0]
    assert set(stored) == {"id", "auth_user_id", "phone_number", "display_name", "vendor_category", "locality_id"}
    assert stored["auth_user_id"] == "user-1"
    assert stored["phone_number"] == "+919876543210"


def test_create_vendor_returns_the_contract_shape_with_the_locality_name():
    vendor = create_vendor(FakeSupabase(), USER, request())

    assert vendor["display_name"] == "Sameer Shop"
    assert vendor["locality"] == "Madhapur"
    assert vendor["is_live"] is False
    assert "auth_user_id" not in vendor and "phone_number" not in vendor


def test_create_vendor_reuses_an_existing_locality():
    db = FakeSupabase(localities=[{"id": "loc-1", "name": "Madhapur"}])
    vendor = create_vendor(db, USER, request(locality="  madhapur "))

    assert vendor["locality_id"] == "loc-1"
    assert len(db.tables["localities"]) == 1


def test_create_vendor_without_a_locality():
    vendor = create_vendor(FakeSupabase(), USER, request(locality=None))
    assert vendor["locality"] is None
    assert vendor["locality_id"] is None


def test_create_vendor_twice_is_a_conflict():
    db = FakeSupabase()
    create_vendor(db, USER, request())
    with pytest.raises(ConflictError):
        create_vendor(db, USER, request())


def test_get_vendor_returns_none_when_missing():
    assert get_vendor(FakeSupabase(), "user-1") is None


def test_get_vendor_id_raises_not_found_without_a_profile():
    with pytest.raises(NotFoundError):
        get_vendor_id(FakeSupabase(), "user-1")


def make_two_vendors():
    return FakeSupabase(
        vendors=[
            {"id": "v1", "auth_user_id": "user-1", "display_name": "Old", "locality_id": None},
            {"id": "v2", "auth_user_id": "user-2", "display_name": "Other", "locality_id": None},
        ]
    )


def test_update_vendor_changes_only_the_callers_row():
    db = make_two_vendors()
    updated = update_vendor(db, "user-1", {"display_name": "New"})

    assert updated["display_name"] == "New"
    assert db.tables["vendors"][1]["display_name"] == "Other"


def test_update_vendor_resolves_a_locality_name():
    db = make_two_vendors()
    updated = update_vendor(db, "user-1", {"locality": "Kondapur"})

    assert updated["locality"] == "Kondapur"
    assert db.tables["localities"][0]["name"] == "Kondapur"
    assert "locality" not in db.tables["vendors"][0]  # only locality_id is stored


def test_update_vendor_can_clear_the_locality():
    db = FakeSupabase(
        localities=[{"id": "loc-1", "name": "Madhapur"}],
        vendors=[{"id": "v1", "auth_user_id": "user-1", "display_name": "Old", "locality_id": "loc-1"}],
    )
    assert update_vendor(db, "user-1", {"locality": None})["locality"] is None


def test_update_vendor_without_a_profile_is_not_found():
    with pytest.raises(NotFoundError):
        update_vendor(FakeSupabase(), "user-1", {"display_name": "New"})


def test_update_vendor_requires_at_least_one_field():
    with pytest.raises(BadRequestError):
        update_vendor(make_two_vendors(), "user-1", {})


def test_create_vendor_adds_the_two_welcome_notifications_welcome_first():
    db = FakeSupabase()
    vendor = create_vendor(db, USER, request())

    messages = [n["message"] for n in list_notifications(db, vendor["id"])]
    assert messages == ["Welcome to VENDIGO!", "Your marketplace is ready."]


def test_set_availability_toggles_the_vendor_and_notifies():
    db = make_two_vendors()

    assert set_availability(db, "user-1", True)["is_live"] is True
    assert set_availability(db, "user-1", False)["is_live"] is False

    messages = [n["message"] for n in db.tables["notifications"]]
    assert messages == ["Your cart is now live!", "Your cart is now offline."]
    assert {n["vendor_id"] for n in db.tables["notifications"]} == {"v1"}


def test_set_availability_without_a_profile_is_not_found():
    with pytest.raises(NotFoundError):
        set_availability(FakeSupabase(), "user-1", True)


def test_list_vendors_puts_the_callers_cart_first_then_orders_by_name():
    db = FakeSupabase(
        vendors_public=[
            {"id": "v-b", "display_name": "Banana Cart"},
            {"id": "v-me", "display_name": "Zed Cart"},
            {"id": "v-a", "display_name": "Apple Cart"},
        ]
    )
    assert [v["id"] for v in list_vendors(db, "v-me")] == ["v-me", "v-a", "v-b"]
