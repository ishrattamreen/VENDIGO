from pydantic import BaseModel


class NotificationResponse(BaseModel):
    id: str
    message: str
    created_at: str | None = None


class MessageResponse(BaseModel):
    message: str
