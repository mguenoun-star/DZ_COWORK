"""Reservation routes."""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from datetime import date
from ..database import get_db
from ..schemas.reservation import (
    ReservationCreate,
    ReservationResponse,
    ReservationDetailResponse,
    ReservationStatusUpdate,
    PriceBreakdownResponse,
    PricePreviewRequest,
    AvailabilityRequest,
    AvailabilityResponse
)
from ..models.user import User
from ..models.reservation import ReservationStatus
from ..auth import get_current_user, get_current_manager
from ..services.reservation_service import (
    ReservationService,
    ReservationError,
    OverlapError,
    QuotaExceededError
)


router = APIRouter(prefix="/reservations", tags=["Reservations"])


@router.post("", response_model=dict, status_code=status.HTTP_201_CREATED)
async def create_reservation(
    reservation_data: ReservationCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Create a new reservation."""
    service = ReservationService(db)
    
    try:
        reservation, price_breakdown = service.create_reservation(
            user_id=current_user.id,
            room_id=reservation_data.room_id,
            start_time=reservation_data.start_time,
            end_time=reservation_data.end_time
        )
        
        return {
            "reservation": ReservationResponse.model_validate(reservation),
            "price_breakdown": PriceBreakdownResponse(
                base_price=price_breakdown.base_price,
                off_peak_discount=price_breakdown.off_peak_discount,
                university_email_discount=price_breakdown.university_email_discount,
                weekend_surcharge=price_breakdown.weekend_surcharge,
                holiday_surcharge=price_breakdown.holiday_surcharge,
                final_price=price_breakdown.final_price,
                duration_hours=price_breakdown.duration_hours,
                hourly_rate=price_breakdown.hourly_rate,
                applied_discounts=price_breakdown.applied_discounts,
                applied_surcharges=price_breakdown.applied_surcharges
            )
        }
    except QuotaExceededError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )
    except OverlapError as e:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(e)
        )
    except ReservationError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )


@router.get("/my-reservations", response_model=List[ReservationResponse])
async def get_my_reservations(
    include_past: bool = False,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get current user's reservations."""
    service = ReservationService(db)
    reservations = service.get_user_reservations(current_user.id, include_past)
    return reservations


@router.get("/{reservation_id}", response_model=ReservationResponse)
async def get_reservation(
    reservation_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get a specific reservation."""
    service = ReservationService(db)
    reservation = service.get_reservation(reservation_id)
    
    if not reservation:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Reservation {reservation_id} not found"
        )
    
    # Check authorization (users can only see their own, managers can see all)
    if reservation.user_id != current_user.id and current_user.role.value != "GESTIONNAIRE":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to view this reservation"
        )
    
    return reservation


@router.patch("/{reservation_id}/status", response_model=ReservationResponse)
async def update_reservation_status(
    reservation_id: int,
    status_update: ReservationStatusUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Update reservation status."""
    service = ReservationService(db)
    
    try:
        # Only managers can confirm or complete, users can cancel their own
        if status_update.status in [ReservationStatus.CONFIRMED, ReservationStatus.COMPLETED]:
            # Verify manager role
            if current_user.role.value != "GESTIONNAIRE":
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="Only managers can confirm or complete reservations"
                )
            reservation = service.update_reservation_status(
                reservation_id,
                status_update.status
            )
        elif status_update.status == ReservationStatus.CANCELLED:
            # Users can cancel their own reservations
            reservation = service.cancel_reservation(
                reservation_id,
                user_id=current_user.id if current_user.role.value != "GESTIONNAIRE" else None
            )
        else:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Invalid status: {status_update.status}"
            )
        
        return reservation
    except ReservationError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )


@router.delete("/{reservation_id}", status_code=status.HTTP_204_NO_CONTENT)
async def cancel_reservation(
    reservation_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Cancel a reservation."""
    service = ReservationService(db)
    
    try:
        service.cancel_reservation(
            reservation_id,
            user_id=current_user.id if current_user.role.value != "GESTIONNAIRE" else None
        )
        return None
    except ReservationError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )


@router.post("/check-availability", response_model=AvailabilityResponse)
async def check_availability(
    availability_request: AvailabilityRequest,
    db: Session = Depends(get_db)
):
    """Check if a room is available for the given time period."""
    service = ReservationService(db)
    
    is_available = service.check_availability(
        room_id=availability_request.room_id,
        start_time=availability_request.start_time,
        end_time=availability_request.end_time
    )
    
    return AvailabilityResponse(
        available=is_available,
        message="Room is available" if is_available else "Room is already reserved for this time period"
    )


@router.post("/price-preview", response_model=PriceBreakdownResponse)
async def get_price_preview(
    preview_request: PricePreviewRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get price preview for a reservation without creating it."""
    service = ReservationService(db)
    
    try:
        price_breakdown = service.get_price_preview(
            user_id=current_user.id,
            room_id=preview_request.room_id,
            start_time=preview_request.start_time,
            end_time=preview_request.end_time
        )
        
        return PriceBreakdownResponse(
            base_price=price_breakdown.base_price,
            off_peak_discount=price_breakdown.off_peak_discount,
            university_email_discount=price_breakdown.university_email_discount,
            weekend_surcharge=price_breakdown.weekend_surcharge,
            holiday_surcharge=price_breakdown.holiday_surcharge,
            final_price=price_breakdown.final_price,
            duration_hours=price_breakdown.duration_hours,
            hourly_rate=price_breakdown.hourly_rate,
            applied_discounts=price_breakdown.applied_discounts,
            applied_surcharges=price_breakdown.applied_surcharges
        )
    except ReservationError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )


@router.get("/room/{room_id}", response_model=List[ReservationResponse])
async def get_room_reservations(
    room_id: int,
    start_date: date = None,
    end_date: date = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_manager)
):
    """Get all reservations for a room (manager only)."""
    service = ReservationService(db)
    reservations = service.get_room_reservations(room_id, start_date, end_date)
    return reservations
