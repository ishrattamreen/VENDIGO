from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator


def _check_one_locality(request):
    if request.locality is not None and request.locality_id is not None:
        raise ValueError("Send locality or locality_id, not both")
    return request


class VendorRegisterRequest(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    display_name: str = Field(min_length=2, max_length=120)
    vendor_category: str | None = Field(default=None, max_length=80)
    # The locality's name ("Madhapur"); created if it does not exist yet. locality_id also works.
    locality: str | None = Field(default=None, min_length=1, max_length=120)
    locality_id: UUID | None = None

    @model_validator(mode="after")
    def only_one_locality_field(self):
        return _check_one_locality(self)


class VendorUpdateRequest(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    display_name: str | None = Field(default=None, min_length=2, max_length=120)
    vendor_category: str | None = Field(default=None, max_length=80)
    locality: str | None = Field(default=None, min_length=1, max_length=120)
    locality_id: UUID | None = None

    @model_validator(mode="after")
    def only_one_locality_field(self):
        return _check_one_locality(self)

    @field_validator("display_name")
    @classmethod
    def display_name_cannot_be_null(cls, value: str | None) -> str:
        # Omitting the field is fine; sending an explicit null is not.
        if value is None:
            raise ValueError("display_name cannot be null")
        return value


class AvailabilityRequest(BaseModel):
    is_live: bool


class PublicVendorResponse(BaseModel):
    """What any signed-in user may see about a vendor (no private columns)."""

    id: str
    display_name: str
    vendor_category: str | None = None
    locality: str | None = None
    is_live: bool = False
    latitude: float | None = None
    longitude: float | None = None
    products: str = ""


class VendorResponse(BaseModel):
    id: str
    display_name: str
    vendor_category: str | None = None
    locality: str | None = None
    locality_id: str | None = None
    is_live: bool = False
    latitude: float | None = None
    longitude: float | None = None
    profile_status: str | None = None
