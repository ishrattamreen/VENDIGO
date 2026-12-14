from datetime import UTC, datetime, timedelta

from supabase import Client

from app.catalog.service import get_or_create_locality
from app.errors import BadRequestError, ConflictError, InternalError, NotFoundError
from app.notifications.service import notify

# "localities(name)" asks PostgREST to embed the related locality row.
VENDOR_SELECT = "*, localities(name)"


def to_vendor(row: dict) -> dict:
    """Database row -> the vendor shape in docs/api-contract.md (no private columns)."""
    locality = row.get("localities") or {}
    return {
        "id": row["id"],
        "display_name": row["display_name"],
        "vendor_category": row.get("vendor_category"),
        "locality_id": row.get("locality_id"),
        "locality": locality.get("name"),
        "is_live": bool(row.get("is_live")),
        "latitude": row.get("latitude"),
        "longitude": row.get("longitude"),
        "profile_status": row.get("profile_status"),
    }


def get_vendor(client: Client, user_id: str) -> dict | None:
    """The vendor profile owned by this auth user, or None."""
    response = client.table("vendors").select(VENDOR_SELECT).eq("auth_user_id", user_id).limit(1).execute()
    return to_vendor(response.data[0]) if response.data else None


def get_vendor_id(client: Client, user_id: str) -> str:
    """The vendor id for this auth user; NotFoundError if they have no profile yet."""
    response = client.table("vendors").select("id").eq("auth_user_id", user_id).limit(1).execute()
    if not response.data:
        raise NotFoundError("Vendor profile not found")
    return response.data[0]["id"]


def _locality_id(client: Client, locality: str | None, locality_id) -> str | None:
    if locality_id is not None:
        return str(locality_id)
    return get_or_create_locality(client, locality) if locality else None


def create_vendor(client: Client, user, request) -> dict:
    if get_vendor(client, str(user.id)) is not None:
        raise ConflictError("Vendor profile already exists")

    # Only the columns a client may set. Status columns, is_live and is_demo use database
    # defaults; row-level security and column privileges also forbid setting them directly.
    payload = {
        "auth_user_id": str(user.id),
        "phone_number": user.phone,
        "display_name": request.display_name,
        "vendor_category": request.vendor_category,
    }
    locality_id = _locality_id(client, request.locality, request.locality_id)
    if locality_id is not None:
        payload["locality_id"] = locality_id

    response = client.table("vendors").insert(payload).execute()
    if not response.data:
        raise InternalError("Vendor profile creation failed")

    # Newest first in the inbox, so "Welcome" gets the later timestamp.
    now = datetime.now(UTC)
    vendor_id = response.data[0]["id"]
    notify(client, vendor_id, "Welcome to VENDIGO!", created_at=now)
    notify(client, vendor_id, "Your marketplace is ready.", created_at=now - timedelta(seconds=1))
    return get_vendor(client, str(user.id))


def update_vendor(client: Client, user_id: str, updates: dict) -> dict:
    changes = dict(updates)
    if "locality" in changes:
        # A locality name wins over (and replaces) locality_id; null clears it.
        changes["locality_id"] = _locality_id(client, changes.pop("locality"), None)
    if not changes:
        raise BadRequestError("No fields provided for update")

    response = client.table("vendors").update(changes).eq("auth_user_id", user_id).execute()
    if not response.data:
        raise NotFoundError("Vendor profile not found")
    return get_vendor(client, user_id)


def set_availability(client: Client, user_id: str, is_live: bool) -> dict:
    vendor = update_vendor(client, user_id, {"is_live": is_live})
    notify(client, vendor["id"], "Your cart is now live!" if is_live else "Your cart is now offline.")
    return vendor


def list_vendors(client: Client, own_vendor_id: str) -> list[dict]:
    """Every vendor as the public marketplace sees them, with the caller's own cart first."""
    response = client.table("vendors_public").select("*").order("display_name").execute()
    return sorted(response.data, key=lambda vendor: vendor["id"] != own_vendor_id)
