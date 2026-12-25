"""Reservation schemas for API."""
from pydantic import BaseModel, Field, validator
from datetime import datetime
from typing import Optional, List
from ..models.reservation import ReservationStatus


class ReservationBase(BaseModel):
    """Base reservation schema."""
    room_id: int
    start_time: datetime
    end_time: datetime
    
    @validator('end_time')
    def end_after_start(cls, v, values):
        if 'start_time' in values and v <= values['start_time']:
            raise ValueError('end_time must be after start_time')
        return v


class ReservationCreate(ReservationBase):
    """Schema for creating a reservation."""
    pass


class PriceBreakdownResponse(BaseModel):
    """Schema for price breakdown."""
    base_price: float
    off_peak_discount: float
    university_email_discount: float
    weekend_surcharge: float
    holiday_surcharge: float
    final_price: float
    duration_hours: float
    hourly_rate: float
    applied_discounts: List[str]
    applied_surcharges: List[str]


class PricePreviewRequest(BaseModel):
    """Schema for price preview request."""
    room_id: int
    start_time: datetime
    end_time: datetime


class ReservationResponse(ReservationBase):
    """Schema for reservation response."""
    id: int
    user_id: int
    total_price: float
    status: ReservationStatus
    created_at: datetime
    
    class Config:
        from_attributes = True


class ReservationDetailResponse(ReservationResponse):
    """Schema for detailed reservation response with related data."""
    room_name: Optional[str] = None
    user_email: Optional[str] = None


class ReservationStatusUpdate(BaseModel):
    """Schema for updating reservation status."""
    status: ReservationStatus


class AvailabilityRequest(BaseModel):
    """Schema for checking room availability."""
    room_id: int
    start_time: datetime
    end_time: datetime


class AvailabilityResponse(BaseModel):
    """Schema for availability response."""
    available: bool
    message: str
