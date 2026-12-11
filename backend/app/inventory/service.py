from datetime import UTC, datetime

from supabase import Client

from app.catalog.service import get_or_create_product
from app.errors import BadRequestError, InternalError, NotFoundError
from app.notifications.service import notify

# "products(name, category)" asks PostgREST to embed the related product row.
ITEM_SELECT = "*, products(name, category)"


def to_item(row: dict) -> dict:
    """Database row -> the item shape in docs/api-contract.md."""
    product = row.get("products") or {}
    return {
        "id": row["id"],
        "product_id": row.get("product_id"),
        "product_name": product.get("name"),
        "category": product.get("category"),
        "quantity_value": row.get("quantity_value"),
        "quantity_unit": row.get("quantity_unit"),
        "indicative_price_inr": row.get("indicative_price_inr"),
        "availability_status": row.get("availability_status"),
        "price_type": row.get("price_type"),
        "last_updated_at": row.get("last_updated_at"),
    }


def list_inventory(client: Client, vendor_id: str) -> list[dict]:
    response = (
        client.table("inventory")
        .select(ITEM_SELECT)
        .eq("vendor_id", vendor_id)
        .order("last_updated_at", desc=True)
        .execute()
    )
    return [to_item(row) for row in response.data]


def get_inventory_item(client: Client, vendor_id: str, inventory_id: str) -> dict:
    response = (
        client.table("inventory")
        .select(ITEM_SELECT)
        .eq("id", inventory_id)
        .eq("vendor_id", vendor_id)
        .limit(1)
        .execute()
    )
    if not response.data:
        raise NotFoundError("Inventory item not found")
    return to_item(response.data[0])


def create_inventory_item(client: Client, vendor_id: str, payload: dict) -> dict:
    fields = dict(payload)
    product_id = fields.pop("product_id", None)
    product_name = fields.pop("product_name", None)
    category = fields.pop("category", None)

    if product_id is None:
        product_id = get_or_create_product(client, product_name, category)["id"]

    response = client.table("inventory").insert({**fields, "vendor_id": vendor_id, "product_id": product_id}).execute()
    if not response.data:
        raise InternalError("Inventory item creation failed")
    item = get_inventory_item(client, vendor_id, response.data[0]["id"])
    notify(client, vendor_id, f"{item['product_name']} added to your inventory.")
    return item


def update_inventory_item(client: Client, vendor_id: str, inventory_id: str, updates: dict) -> dict:
    if not updates:
        raise BadRequestError("No fields provided for update")

    response = (
        client.table("inventory")
        .update({**updates, "last_updated_at": datetime.now(UTC).isoformat()})
        .eq("id", inventory_id)
        .eq("vendor_id", vendor_id)
        .execute()
    )
    if not response.data:
        raise NotFoundError("Inventory item not found")
    return get_inventory_item(client, vendor_id, inventory_id)


def delete_inventory_item(client: Client, vendor_id: str, inventory_id: str) -> dict[str, str]:
    # delete() returns the removed rows by default, which tells us whether anything matched.
    response = client.table("inventory").delete().eq("id", inventory_id).eq("vendor_id", vendor_id).execute()
    if not response.data:
        raise NotFoundError("Inventory item not found")
    return {"message": "Inventory item deleted successfully"}
