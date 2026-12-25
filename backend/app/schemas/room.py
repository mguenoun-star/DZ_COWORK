"""Room schemas for API."""
from pydantic import BaseModel, Field
from datetime import datetime
from typing import Optional
from ..models.room import RoomType


class RoomBase(BaseModel):
    """Base room schema."""
    name: str = Field(..., min_length=1, max_length=100)
    room_type: RoomType
    capacity: int = Field(..., gt=0)
    hourly_rate: float = Field(..., gt=0)
    description: Optional[str] = None


class RoomCreate(RoomBase):
    """Schema for creating a room."""
    pass


class RoomUpdate(BaseModel):
    """Schema for updating a room."""
    name: Optional[str] = Field(None, min_length=1, max_length=100)
    room_type: Optional[RoomType] = None
    capacity: Optional[int] = Field(None, gt=0)
    hourly_rate: Optional[float] = Field(None, gt=0)
    description: Optional[str] = None
    is_available: Optional[bool] = None


class RoomResponse(RoomBase):
    """Schema for room response."""
    id: int
    is_available: bool
    created_at: datetime
    
    class Config:
        from_attributes = True
