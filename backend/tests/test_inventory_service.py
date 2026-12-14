import pytest

from app.errors import BadRequestError, NotFoundError
from app.inventory.service import (
    create_inventory_item,
    delete_inventory_item,
    get_inventory_item,
    list_inventory,
    update_inventory_item,
)
from tests.fakes import FakeSupabase


def make_db():
    return FakeSupabase(
        products=[
            {"id": "p1", "name": "Tomatoes", "category": "Vegetables"},
            {"id": "p2", "name": "Mangoes", "category": "Fruits"},
        ],
        inventory=[
            {"id": "i1", "vendor_id": "v1", "product_id": "p1", "quantity_value": 5, "last_updated_at": "2026-01"},
            {"id": "i2", "vendor_id": "v1", "product_id": "p2", "quantity_value": 7, "last_updated_at": "2026-02"},
            {"id": "i3", "vendor_id": "v2", "product_id": "p1", "quantity_value": 9, "last_updated_at": "2026-03"},
        ],
    )


def test_list_returns_only_this_vendors_items_newest_first_with_product_details():
    items = list_inventory(make_db(), "v1")

    assert [i["id"] for i in items] == ["i2", "i1"]
    assert (items[0]["product_name"], items[0]["category"]) == ("Mangoes", "Fruits")


def test_create_with_a_new_product_name_creates_the_product():
    db = make_db()
    payload = {"product_name": "Fresh carrots", "category": "Vegetables", "quantity_value": 3, "quantity_unit": "kg"}
    item = create_inventory_item(db, "v1", payload)

    assert item["product_name"] == "Fresh carrots"
    assert item["category"] == "Vegetables"
    assert len(db.tables["products"]) == 3
    stored = db.tables["inventory"][-1]
    assert stored["vendor_id"] == "v1" and "product_name" not in stored and "category" not in stored


def test_create_reuses_an_existing_product_case_insensitively():
    db = make_db()
    item = create_inventory_item(db, "v1", {"product_name": "tomatoes", "quantity_value": 3, "quantity_unit": "kg"})

    assert item["product_id"] == "p1"
    assert len(db.tables["products"]) == 2


def test_create_with_a_product_id_does_not_touch_products():
    db = make_db()
    item = create_inventory_item(db, "v1", {"product_id": "p2", "quantity_value": 1, "quantity_unit": "kg"})

    assert item["product_name"] == "Mangoes"
    assert len(db.tables["products"]) == 2


def test_get_item_is_scoped_to_the_vendor():
    assert get_inventory_item(make_db(), "v1", "i1")["product_name"] == "Tomatoes"
    with pytest.raises(NotFoundError):
        get_inventory_item(make_db(), "v1", "i3")


def test_update_changes_the_item_and_stamps_the_time():
    item = update_inventory_item(make_db(), "v1", "i1", {"quantity_value": 10})

    assert item["quantity_value"] == 10
    assert item["last_updated_at"] != "2026-01"
    assert item["product_name"] == "Tomatoes"


def test_update_cannot_touch_another_vendors_item():
    with pytest.raises(NotFoundError):
        update_inventory_item(make_db(), "v1", "i3", {"quantity_value": 1})


def test_update_requires_at_least_one_field():
    with pytest.raises(BadRequestError):
        update_inventory_item(make_db(), "v1", "i1", {})


def test_delete_removes_only_the_matching_item():
    db = make_db()
    assert delete_inventory_item(db, "v1", "i1") == {"message": "Inventory item deleted successfully"}
    assert [i["id"] for i in db.tables["inventory"]] == ["i2", "i3"]


def test_delete_cannot_remove_another_vendors_item():
    with pytest.raises(NotFoundError):
        delete_inventory_item(make_db(), "v1", "i3")


def test_adding_stock_notifies_the_vendor():
    db = make_db()
    create_inventory_item(db, "v1", {"product_name": "Fresh carrots", "quantity_value": 3, "quantity_unit": "kg"})

    assert [(n["vendor_id"], n["message"]) for n in db.tables["notifications"]] == [
        ("v1", "Fresh carrots added to your inventory.")
    ]
