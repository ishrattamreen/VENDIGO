from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class InventoryCreateRequest(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    product_id: UUID
    quantity_value: Decimal = Field(ge=0)
    quantity_unit: str = Field(min_length=1, max_length=40)
    indicative_price_inr: Decimal | None = Field(default=None, ge=0)


class InventoryUpdateRequest(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    quantity_value: Decimal | None = Field(default=None, ge=0)
    quantity_unit: str | None = Field(default=None, min_length=1, max_length=40)
    indicative_price_inr: Decimal | None = Field(default=None, ge=0)
    availability_status: str | None = Field(default=None, min_length=1, max_length=40)
    price_type: str | None = Field(default=None, min_length=1, max_length=40)
