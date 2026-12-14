from fastapi import APIRouter, status

from app.dependencies import CurrentAuth, CurrentVendorId, UserDb
from app.errors import NotFoundError
from app.vendors.schemas import (
    AvailabilityRequest,
    PublicVendorResponse,
    VendorRegisterRequest,
    VendorResponse,
    VendorUpdateRequest,
)
from app.vendors.service import create_vendor, get_vendor, list_vendors, set_availability, update_vendor

router = APIRouter(prefix="/vendors", tags=["Vendors"])


@router.post("/register", response_model=VendorResponse, status_code=status.HTTP_201_CREATED)
def register_vendor(request: VendorRegisterRequest, auth: CurrentAuth, db: UserDb):
    return create_vendor(db, auth.user, request)


@router.get("/me", response_model=VendorResponse)
def get_my_vendor(auth: CurrentAuth, db: UserDb):
    vendor = get_vendor(db, str(auth.user.id))
    if vendor is None:
        raise NotFoundError("Vendor profile not found")
    return vendor


@router.put("/me", response_model=VendorResponse)
def update_my_vendor(request: VendorUpdateRequest, auth: CurrentAuth, db: UserDb):
    updates = request.model_dump(exclude_unset=True, mode="json")
    return update_vendor(db, str(auth.user.id), updates)


@router.put("/me/availability", response_model=VendorResponse)
def set_my_availability(request: AvailabilityRequest, auth: CurrentAuth, db: UserDb):
    return set_availability(db, str(auth.user.id), request.is_live)


@router.get("", response_model=list[PublicVendorResponse])
def get_vendors(vendor_id: CurrentVendorId, db: UserDb):
    return list_vendors(db, vendor_id)
