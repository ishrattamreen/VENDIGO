from supabase import Client

from app.errors import BadRequestError, NotFoundError


def _to_response(row: dict) -> dict:
    return {
        "id": row["id"],
        "vendor_id": row["target_vendor_id"],
        "vendor_name": row["target_name"],
        "vendor_area": row.get("target_area") or "",
        "created_at": row.get("created_at"),
    }


def list_stop_requests(client: Client, vendor_id: str) -> list[dict]:
    """Stop requests this vendor has sent, newest first."""
    response = (
        client.table("stop_requests")
        .select("*")
        .eq("requester_vendor_id", vendor_id)
        .order("created_at", desc=True)
        .execute()
    )
    return [_to_response(row) for row in response.data]


def create_stop_request(client: Client, requester_vendor_id: str, target_vendor_id: str) -> dict:
    """Ask another live vendor to stop.

    Friendly errors are raised here. The database function repeats the same checks (for races),
    then records the request and notifies both vendors in one transaction.
    """
    if target_vendor_id == requester_vendor_id:
        raise BadRequestError("You can't request a stop from your own cart.")

    found = client.table("vendors_public").select("id, is_live").eq("id", target_vendor_id).limit(1).execute()
    if not found.data:
        raise NotFoundError("Vendor not found")
    if not found.data[0]["is_live"]:
        raise BadRequestError("That vendor is not live right now.")

    response = client.rpc("create_stop_request", {"target_vendor_id": target_vendor_id}).execute()
    row = response.data[0] if isinstance(response.data, list) else response.data
    return _to_response(row)
