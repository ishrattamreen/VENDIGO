from fastapi import APIRouter, Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.auth.routes import get_current_user
from app.database import get_user_supabase
from app.inventory.schemas import (
    InventoryCreateRequest,
    InventoryUpdateRequest,
)
from app.inventory.service import (
    create_inventory_item,
    delete_inventory_item,
    get_vendor_id,
    list_inventory,
    update_inventory_item,
)

router = APIRouter(prefix="/inventory", tags=["Inventory"])
bearer_scheme = HTTPBearer(auto_error=False)


def get_database_client(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
):
    if credentials is None:
        raise HTTPException(status_code=401, detail="Authentication required")
    return get_user_supabase(credentials.credentials)


def resolve_vendor(client, user):
    try:
        return get_vendor_id(client, str(user.id))
    except LookupError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


@router.get("")
def get_inventory(
    user=Depends(get_current_user),
    client=Depends(get_database_client),
):
    vendor_id = resolve_vendor(client, user)
    try:
        return list_inventory(client, vendor_id)
    except Exception:
        raise HTTPException(status_code=500, detail="Could not retrieve inventory")


@router.post("")
def add_inventory(
    request: InventoryCreateRequest,
    user=Depends(get_current_user),
    client=Depends(get_database_client),
):
    vendor_id = resolve_vendor(client, user)
    try:
        return create_inventory_item(
            client,
            vendor_id,
            request.model_dump(exclude_unset=True, mode="json"),
        )
    except Exception:
        raise HTTPException(
            status_code=400,
            detail="Inventory item creation failed. Check product and inventory constraints.",
        )


@router.put("/{inventory_id}")
def edit_inventory(
    inventory_id: str,
    request: InventoryUpdateRequest,
    user=Depends(get_current_user),
    client=Depends(get_database_client),
):
    vendor_id = resolve_vendor(client, user)
    updates = request.model_dump(exclude_unset=True, mode="json")

    if not updates:
        raise HTTPException(status_code=400, detail="No fields provided")

    try:
        return update_inventory_item(client, vendor_id, inventory_id, updates)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except LookupError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    except Exception:
        raise HTTPException(status_code=500, detail="Inventory update failed")


@router.delete("/{inventory_id}")
def remove_inventory(
    inventory_id: str,
    user=Depends(get_current_user),
    client=Depends(get_database_client),
):
    vendor_id = resolve_vendor(client, user)
    try:
        return delete_inventory_item(client, vendor_id, inventory_id)
    except LookupError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    except Exception:
        raise HTTPException(status_code=500, detail="Inventory deletion failed")
