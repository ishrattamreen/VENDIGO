from app.catalog.service import clean_name, get_or_create_locality, get_or_create_product
from tests.fakes import FakeSupabase


def test_clean_name_trims_and_collapses_spaces():
    assert clean_name("  Hitech   City ") == "Hitech City"


def test_existing_locality_is_found_case_insensitively():
    db = FakeSupabase(localities=[{"id": "loc-1", "name": "Madhapur"}])
    assert get_or_create_locality(db, "  madhapur ") == "loc-1"
    assert len(db.tables["localities"]) == 1


def test_missing_locality_is_created_with_the_cleaned_name():
    db = FakeSupabase()
    locality_id = get_or_create_locality(db, "  Gachibowli ")
    assert db.tables["localities"] == [{"id": locality_id, "name": "Gachibowli"}]


def test_like_wildcards_are_matched_literally():
    db = FakeSupabase(localities=[{"id": "loc-1", "name": "Madhapur"}])
    get_or_create_locality(db, "M%")  # must not match "Madhapur"
    assert [r["name"] for r in db.tables["localities"]] == ["Madhapur", "M%"]


def test_existing_product_is_reused_and_keeps_its_category():
    db = FakeSupabase(products=[{"id": "p-1", "name": "Tomatoes", "category": "Vegetables"}])
    product = get_or_create_product(db, "tomatoes", "Fruits")
    assert product["id"] == "p-1"
    assert product["category"] == "Vegetables"


def test_new_product_is_created_with_its_category():
    db = FakeSupabase()
    product = get_or_create_product(db, "Fresh carrots", "Vegetables")
    assert (product["name"], product["category"]) == ("Fresh carrots", "Vegetables")
    assert len(db.tables["products"]) == 1
