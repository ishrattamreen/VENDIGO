from fastapi import APIRouter

from app.dependencies import CurrentVendorId, UserDb
from app.notifications.schemas import MessageResponse, NotificationResponse
from app.notifications.service import clear_notifications, list_notifications

router = APIRouter(prefix="/notifications", tags=["Notifications"])


@router.get("", response_model=list[NotificationResponse])
def get_notifications(vendor_id: CurrentVendorId, db: UserDb):
    return list_notifications(db, vendor_id)


@router.delete("", response_model=MessageResponse)
def delete_notifications(vendor_id: CurrentVendorId, db: UserDb):
    return clear_notifications(db, vendor_id)
