from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, model_validator


class InventoryCreateRequest(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    # Either an existing product_id, or a product_name (+ optional category): the product is
    # found case-insensitively or created.
    product_id: UUID | None = None
    product_name: str | None = Field(default=None, min_length=1, max_length=120)
    category: str | None = Field(default=None, max_length=80)

    quantity_value: Decimal = Field(ge=0)
    quantity_unit: str = Field(min_length=1, max_length=40)
    indicative_price_inr: Decimal | None = Field(default=None, ge=0)

    @model_validator(mode="after")
    def exactly_one_product_reference(self):
        if (self.product_id is None) == (self.product_name is None):
            raise ValueError("Send either product_id or product_name")
        return self


class InventoryUpdateRequest(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    quantity_value: Decimal | None = Field(default=None, ge=0)
    quantity_unit: str | None = Field(default=None, min_length=1, max_length=40)
    indicative_price_inr: Decimal | None = Field(default=None, ge=0)
    availability_status: str | None = Field(default=None, min_length=1, max_length=40)
    price_type: str | None = Field(default=None, min_length=1, max_length=40)


class InventoryItemResponse(BaseModel):
    id: str
    product_id: str | None = None
    product_name: str | None = None
    category: str | None = None
    quantity_value: float
    quantity_unit: str
    indicative_price_inr: float | None = None
    availability_status: str | None = None
    price_type: str | None = None
    last_updated_at: str | None = None
