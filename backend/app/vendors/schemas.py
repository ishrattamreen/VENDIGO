
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class VendorRegisterRequest(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    display_name: str = Field(min_length=2, max_length=120)
    vendor_category: str | None = Field(default=None, max_length=80)
    locality_id: UUID | None = None


class VendorUpdateRequest(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    display_name: str | None = Field(default=None, min_length=2, max_length=120)
    vendor_category: str | None = Field(default=None, max_length=80)
    locality_id: UUID | None = None
