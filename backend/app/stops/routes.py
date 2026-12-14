from fastapi import APIRouter, status

from app.dependencies import CurrentVendorId, UserDb
from app.stops.schemas import StopRequestCreate, StopRequestResponse
from app.stops.service import create_stop_request, list_stop_requests

router = APIRouter(prefix="/stop-requests", tags=["Stop requests"])


@router.get("", response_model=list[StopRequestResponse])
def get_my_stop_requests(vendor_id: CurrentVendorId, db: UserDb):
    return list_stop_requests(db, vendor_id)


@router.post("", response_model=StopRequestResponse, status_code=status.HTTP_201_CREATED)
def request_stop(request: StopRequestCreate, vendor_id: CurrentVendorId, db: UserDb):
    return create_stop_request(db, vendor_id, str(request.vendor_id))
