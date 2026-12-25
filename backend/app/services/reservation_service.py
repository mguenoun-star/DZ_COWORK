"""Reservation service with business logic."""
from datetime import datetime, date
from typing import List, Optional
from sqlalchemy.orm import Session
from sqlalchemy import and_, or_
from ..models.reservation import Reservation, ReservationStatus
from ..models.room import Room
from ..models.user import User
from .pricing_service import PricingService, PriceBreakdown
from .holidays_service import HolidaysService


class ReservationError(Exception):
    """Base exception for reservation errors."""
    pass


class OverlapError(ReservationError):
    """Raised when reservation overlaps with existing one."""
    pass


class QuotaExceededError(ReservationError):
    """Raised when user exceeds reservation quota."""
    pass


class ReservationService:
    """Service for managing reservations with business rules."""
    
    def __init__(self, db: Session):
        self.db = db
        self.pricing_service = PricingService(db)
        self.holidays_service = HolidaysService(db)
    
    def create_reservation(
        self,
        user_id: int,
        room_id: int,
        start_time: datetime,
        end_time: datetime
    ) -> tuple[Reservation, PriceBreakdown]:
        """
        Create a new reservation with all business validations.
        
        Args:
            user_id: ID of the user making reservation
            room_id: ID of the room to reserve
            start_time: Start time of reservation
            end_time: End time of reservation
            
        Returns:
            Tuple of (Reservation, PriceBreakdown)
            
        Raises:
            ReservationError: If validation fails
            OverlapError: If reservation overlaps
            QuotaExceededError: If user exceeds quota
        """
        # Validate basic constraints
        if end_time <= start_time:
            raise ReservationError("End time must be after start time")
        
        # Check if room exists
        room = self.db.query(Room).filter(Room.id == room_id).first()
        if not room:
            raise ReservationError(f"Room {room_id} not found")
        
        # Check if user exists
        user = self.db.query(User).filter(User.id == user_id).first()
        if not user:
            raise ReservationError(f"User {user_id} not found")
        
        # Check reservation quota
        can_reserve, message = self.pricing_service.check_reservation_quota(user_id)
        if not can_reserve:
            raise QuotaExceededError(message)
        
        # Calculate price
        price_breakdown = self.pricing_service.calculate_price(
            room=room,
            user=user,
            start_time=start_time,
            end_time=end_time
        )
        
        # Create reservation
        reservation = Reservation(
            user_id=user_id,
            room_id=room_id,
            start_time=start_time,
            end_time=end_time,
            total_price=price_breakdown.final_price,
            status=ReservationStatus.PENDING
        )
        
        try:
            self.db.add(reservation)
            self.db.flush()  # This will trigger the EXCLUDE constraint
            self.db.commit()
            self.db.refresh(reservation)
            return reservation, price_breakdown
        except Exception as e:
            self.db.rollback()
            # Check if it's an overlap error from PostgreSQL
            error_msg = str(e).lower()
            if 'exclude' in error_msg or 'overlap' in error_msg or 'conflicting' in error_msg:
                raise OverlapError(
                    f"Room {room_id} is already reserved for the requested time period"
                )
            raise ReservationError(f"Failed to create reservation: {str(e)}")
    
    def get_reservation(self, reservation_id: int) -> Optional[Reservation]:
        """Get reservation by ID."""
        return self.db.query(Reservation).filter(
            Reservation.id == reservation_id
        ).first()
    
    def get_user_reservations(
        self,
        user_id: int,
        include_past: bool = False
    ) -> List[Reservation]:
        """Get all reservations for a user."""
        query = self.db.query(Reservation).filter(Reservation.user_id == user_id)
        
        if not include_past:
            query = query.filter(Reservation.end_time >= datetime.utcnow())
        
        return query.order_by(Reservation.start_time.desc()).all()
    
    def get_room_reservations(
        self,
        room_id: int,
        start_date: Optional[date] = None,
        end_date: Optional[date] = None
    ) -> List[Reservation]:
        """Get all reservations for a room, optionally filtered by date range."""
        query = self.db.query(Reservation).filter(Reservation.room_id == room_id)
        
        if start_date:
            query = query.filter(Reservation.end_time >= datetime.combine(start_date, datetime.min.time()))
        
        if end_date:
            query = query.filter(Reservation.start_time <= datetime.combine(end_date, datetime.max.time()))
        
        return query.order_by(Reservation.start_time).all()
    
    def update_reservation_status(
        self,
        reservation_id: int,
        new_status: ReservationStatus,
        user_id: Optional[int] = None
    ) -> Reservation:
        """
        Update reservation status.
        
        Args:
            reservation_id: ID of reservation to update
            new_status: New status
            user_id: If provided, verify reservation belongs to user
            
        Returns:
            Updated reservation
            
        Raises:
            ReservationError: If validation fails
        """
        reservation = self.get_reservation(reservation_id)
        if not reservation:
            raise ReservationError(f"Reservation {reservation_id} not found")
        
        if user_id and reservation.user_id != user_id:
            raise ReservationError("Unauthorized to modify this reservation")
        
        # Validate status transitions
        if reservation.status == ReservationStatus.CANCELLED:
            raise ReservationError("Cannot modify cancelled reservation")
        
        if reservation.status == ReservationStatus.COMPLETED:
            raise ReservationError("Cannot modify completed reservation")
        
        reservation.status = new_status
        self.db.commit()
        self.db.refresh(reservation)
        return reservation
    
    def cancel_reservation(
        self,
        reservation_id: int,
        user_id: Optional[int] = None
    ) -> Reservation:
        """Cancel a reservation."""
        return self.update_reservation_status(
            reservation_id,
            ReservationStatus.CANCELLED,
            user_id
        )
    
    def check_availability(
        self,
        room_id: int,
        start_time: datetime,
        end_time: datetime
    ) -> bool:
        """
        Check if a room is available for the given time period.
        
        Returns:
            True if available, False if overlapping reservation exists
        """
        overlapping = self.db.query(Reservation).filter(
            and_(
                Reservation.room_id == room_id,
                Reservation.status.in_([
                    ReservationStatus.PENDING,
                    ReservationStatus.CONFIRMED
                ]),
                or_(
                    # New reservation starts during existing
                    and_(
                        Reservation.start_time <= start_time,
                        Reservation.end_time > start_time
                    ),
                    # New reservation ends during existing
                    and_(
                        Reservation.start_time < end_time,
                        Reservation.end_time >= end_time
                    ),
                    # New reservation encompasses existing
                    and_(
                        Reservation.start_time >= start_time,
                        Reservation.end_time <= end_time
                    )
                )
            )
        ).first()
        
        return overlapping is None
    
    def get_price_preview(
        self,
        user_id: int,
        room_id: int,
        start_time: datetime,
        end_time: datetime
    ) -> PriceBreakdown:
        """Get price preview without creating reservation."""
        room = self.db.query(Room).filter(Room.id == room_id).first()
        if not room:
            raise ReservationError(f"Room {room_id} not found")
        
        user = self.db.query(User).filter(User.id == user_id).first()
        if not user:
            raise ReservationError(f"User {user_id} not found")
        
        return self.pricing_service.calculate_price(
            room=room,
            user=user,
            start_time=start_time,
            end_time=end_time
        )
