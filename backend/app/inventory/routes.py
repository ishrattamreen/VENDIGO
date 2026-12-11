from uuid import UUID

from fastapi import APIRouter, status

from app.dependencies import CurrentVendorId, UserDb
from app.inventory.schemas import InventoryCreateRequest, InventoryItemResponse, InventoryUpdateRequest
from app.inventory.service import (
    create_inventory_item,
    delete_inventory_item,
    list_inventory,
    update_inventory_item,
)

router = APIRouter(prefix="/inventory", tags=["Inventory"])


@router.get("", response_model=list[InventoryItemResponse])
def get_inventory(vendor_id: CurrentVendorId, db: UserDb):
    return list_inventory(db, vendor_id)


@router.post("", response_model=InventoryItemResponse, status_code=status.HTTP_201_CREATED)
def add_inventory(request: InventoryCreateRequest, vendor_id: CurrentVendorId, db: UserDb):
    return create_inventory_item(db, vendor_id, request.model_dump(exclude_unset=True, mode="json"))


@router.put("/{inventory_id}", response_model=InventoryItemResponse)
def edit_inventory(
    inventory_id: UUID,
    request: InventoryUpdateRequest,
    vendor_id: CurrentVendorId,
    db: UserDb,
):
    updates = request.model_dump(exclude_unset=True, mode="json")
    return update_inventory_item(db, vendor_id, str(inventory_id), updates)


@router.delete("/{inventory_id}")
def remove_inventory(inventory_id: UUID, vendor_id: CurrentVendorId, db: UserDb):
    return delete_inventory_item(db, vendor_id, str(inventory_id))
