from uuid import UUID

from pydantic import BaseModel


class StopRequestCreate(BaseModel):
    vendor_id: UUID


class StopRequestResponse(BaseModel):
    id: str
    vendor_id: str
    vendor_name: str
    vendor_area: str = ""
    created_at: str | None = None
