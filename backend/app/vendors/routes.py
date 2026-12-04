from fastapi import APIRouter, Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.auth.routes import get_current_user
from app.database import get_user_supabase
from app.vendors.schemas import VendorRegisterRequest, VendorUpdateRequest
from app.vendors.service import create_vendor, get_vendor, update_vendor

router = APIRouter(prefix="/vendors", tags=["Vendors"])

bearer_scheme = HTTPBearer(auto_error=False)


def get_database_client(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
):
    if credentials is None:
        raise HTTPException(status_code=401, detail="Authentication required")

    return get_user_supabase(credentials.credentials)


@router.post("/register")
def register_vendor_route(
    request: VendorRegisterRequest,
    user=Depends(get_current_user),
    client=Depends(get_database_client),
):
    try:
        return create_vendor(client, user, request)
    except ValueError as exc:
        raise HTTPException(status_code=409, detail=str(exc))
    except Exception:
        raise HTTPException(status_code=500, detail="Vendor registration failed")


@router.get("/me")
def get_my_vendor(
    user=Depends(get_current_user),
    client=Depends(get_database_client),
):
    try:
        vendor = get_vendor(client, str(user.id))

        if not vendor:
            raise HTTPException(status_code=404, detail="Vendor profile not found")

        return vendor
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(status_code=500, detail="Could not retrieve vendor profile")


@router.put("/me")
def update_my_vendor(
    request: VendorUpdateRequest,
    user=Depends(get_current_user),
    client=Depends(get_database_client),
):
    updates = request.model_dump(exclude_unset=True, mode="json")

    if not updates:
        raise HTTPException(status_code=400, detail="No fields provided for update")

    if "display_name" in updates:
        name = updates["display_name"]

        if name is None or len(name.strip()) < 2:
            raise HTTPException(
                status_code=422,
                detail="Display name must contain at least 2 characters",
            )

        updates["display_name"] = name.strip()

    try:
        return update_vendor(client, str(user.id), updates)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except LookupError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    except Exception:
        raise HTTPException(status_code=500, detail="Vendor profile update failed")
