"""Holiday schemas for API."""
from pydantic import BaseModel
from datetime import date
from typing import List, Optional


class PublicHolidayResponse(BaseModel):
    """Schema for public holiday response."""
    id: int
    date: date
    name: str
    is_national: bool
    
    class Config:
        from_attributes = True


class HolidaySyncResponse(BaseModel):
    """Schema for holiday sync operation response."""
    total_holidays: int
    new_holidays: int
    updated_holidays: int
    success: bool
    message: str


class HolidaysListResponse(BaseModel):
    """Schema for list of holidays."""
    holidays: List[PublicHolidayResponse]
    year: int
    country_code: str = "DZ"
