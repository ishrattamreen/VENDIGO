import logging
from datetime import datetime

from supabase import Client

logger = logging.getLogger(__name__)


def notify(client: Client, vendor_id: str, message: str, created_at: datetime | None = None) -> None:
    """Add a notification for the vendor's own inbox.

    Best effort: the action that triggered it (going live, adding stock...) has already
    succeeded, so a failure here is logged but never turns that action into an error.
    """
    row = {"vendor_id": vendor_id, "message": message}
    if created_at is not None:
        row["created_at"] = created_at.isoformat()
    try:
        client.table("notifications").insert(row).execute()
    except Exception:
        logger.exception("Could not save notification %r", message)


def list_notifications(client: Client, vendor_id: str) -> list[dict]:
    response = (
        client.table("notifications")
        .select("id, message, created_at")
        .eq("vendor_id", vendor_id)
        .order("created_at", desc=True)
        .execute()
    )
    return response.data


def clear_notifications(client: Client, vendor_id: str) -> dict[str, str]:
    client.table("notifications").delete().eq("vendor_id", vendor_id).execute()
    return {"message": "Notifications cleared"}
