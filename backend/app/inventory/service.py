from datetime import datetime, timezone


def get_vendor_id(client, user_id: str) -> str:
    response = (
        client.table("vendors")
        .select("id")
        .eq("auth_user_id", user_id)
        .limit(1)
        .execute()
    )

    if not response.data:
        raise LookupError("Vendor profile not found")

    return response.data[0]["id"]


def list_inventory(client, vendor_id: str):
    response = (
        client.table("inventory")
        .select("*")
        .eq("vendor_id", vendor_id)
        .order("last_updated_at", desc=True)
        .execute()
    )
    return response.data


def create_inventory_item(client, vendor_id: str, payload: dict):
    data = {
        **payload,
        "vendor_id": vendor_id,
    }

    response = client.table("inventory").insert(data).execute()

    if not response.data:
        raise RuntimeError("Inventory item creation failed")

    return response.data[0]


def update_inventory_item(
    client,
    vendor_id: str,
    inventory_id: str,
    updates: dict,
):
    if not updates:
        raise ValueError("No fields provided for update")

    updates["last_updated_at"] = datetime.now(timezone.utc).isoformat()

    response = (
        client.table("inventory")
        .update(updates)
        .eq("id", inventory_id)
        .eq("vendor_id", vendor_id)
        .execute()
    )

    if not response.data:
        raise LookupError("Inventory item not found")

    return response.data[0]


def delete_inventory_item(client, vendor_id: str, inventory_id: str):
    response = (
        client.table("inventory")
        .delete()
        .eq("id", inventory_id)
        .eq("vendor_id", vendor_id)
        .select("id")
        .execute()
    )

    if not response.data:
        raise LookupError("Inventory item not found")

    return {"message": "Inventory item deleted successfully"}
