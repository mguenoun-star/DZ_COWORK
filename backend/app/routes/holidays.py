"""Public holidays routes."""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from ..database import get_db
from ..schemas.holiday import (
    PublicHolidayResponse,
    HolidaySyncResponse,
    HolidaysListResponse
)
from ..models.public_holiday import PublicHoliday
from ..services.holidays_service import HolidaysService
from ..auth import get_current_manager


router = APIRouter(prefix="/holidays", tags=["Holidays"])


@router.get("", response_model=HolidaysListResponse)
async def list_holidays(
    year: int = 2026,
    db: Session = Depends(get_db)
):
    """List all public holidays for a given year."""
    holidays = db.query(PublicHoliday).filter(
        PublicHoliday.date >= f"{year}-01-01",
        PublicHoliday.date <= f"{year}-12-31"
    ).order_by(PublicHoliday.date).all()
    
    return HolidaysListResponse(
        holidays=[PublicHolidayResponse.model_validate(h) for h in holidays],
        year=year,
        country_code="DZ"
    )


@router.post("/sync", response_model=HolidaySyncResponse)
async def sync_holidays(
    year: int = 2026,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_manager)
):
    """
    Sync holidays from external API (manager only).
    
    This endpoint fetches holidays from Nager.Date API and merges them
    with locally defined holidays, then saves to the database.
    """
    service = HolidaysService(db)
    
    try:
        report = await service.sync_holidays(year)
        
        return HolidaySyncResponse(
            total_holidays=report.total_holidays,
            new_holidays=report.new_holidays,
            updated_holidays=report.updated_holidays,
            success=True,
            message=f"Successfully synced {report.total_holidays} holidays for {year}"
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to sync holidays: {str(e)}"
        )


@router.get("/{holiday_id}", response_model=PublicHolidayResponse)
async def get_holiday(
    holiday_id: int,
    db: Session = Depends(get_db)
):
    """Get a specific holiday by ID."""
    holiday = db.query(PublicHoliday).filter(PublicHoliday.id == holiday_id).first()
    if not holiday:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Holiday {holiday_id} not found"
        )
    return holiday
