"""Unit tests for pricing service."""
import pytest
from datetime import datetime, timedelta
from app.services.pricing_service import PricingService
from app.models.user import User, UserRole
from app.models.room import Room, RoomType
from app.models.public_holiday import PublicHoliday
from app.models.reservation import Reservation, ReservationStatus


@pytest.fixture
def mock_db(mocker):
    """Mock database session."""
    return mocker.MagicMock()


@pytest.fixture
def pricing_service(mock_db):
    """Create pricing service instance."""
    return PricingService(mock_db)


@pytest.fixture
def test_room():
    """Create a test room."""
    return Room(
        id=1,
        name="Test Room",
        room_type=RoomType.SALLE_REUNION,
        capacity=10,
        hourly_rate=1000.0,
        is_available=True
    )


@pytest.fixture
def university_user():
    """Create a user with university email."""
    return User(
        id=1,
        email="student@univ-alger.dz",
        full_name="Test Student",
        role=UserRole.ETUDIANT
    )


@pytest.fixture
def regular_user():
    """Create a regular user."""
    return User(
        id=2,
        email="user@gmail.com",
        full_name="Test User",
        role=UserRole.ETUDIANT
    )


def test_basic_price_calculation(pricing_service, test_room, regular_user, mock_db):
    """Test 1: Basic price calculation without discounts or surcharges."""
    # Wednesday 10:00-12:00 (2 hours, not off-peak, not weekend, no holidays)
    start_time = datetime(2026, 1, 7, 10, 0)  # Wednesday
    end_time = datetime(2026, 1, 7, 12, 0)
    
    # Mock no holidays
    mock_db.query().filter().all.return_value = []
    
    price_breakdown = pricing_service.calculate_price(
        room=test_room,
        user=regular_user,
        start_time=start_time,
        end_time=end_time
    )
    
    # 2 hours * 1000 DZD = 2000 DZD (no discounts or surcharges)
    assert price_breakdown.duration_hours == 2.0
    assert price_breakdown.base_price == 2000.0
    assert price_breakdown.off_peak_discount == 0.0
    assert price_breakdown.university_email_discount == 0.0
    assert price_breakdown.weekend_surcharge == 0.0
    assert price_breakdown.holiday_surcharge == 0.0
    assert price_breakdown.final_price == 2000.0


def test_off_peak_discount(pricing_service, test_room, regular_user, mock_db):
    """Test 2: Off-peak hours discount (08:00-11:00, -30%)."""
    # Wednesday 08:00-10:00 (2 hours in off-peak)
    start_time = datetime(2026, 1, 7, 8, 0)
    end_time = datetime(2026, 1, 7, 10, 0)
    
    mock_db.query().filter().all.return_value = []
    
    price_breakdown = pricing_service.calculate_price(
        room=test_room,
        user=regular_user,
        start_time=start_time,
        end_time=end_time
    )
    
    # Base: 2000 DZD, Off-peak discount: 600 DZD (30%), Final: 1400 DZD
    assert price_breakdown.base_price == 2000.0
    assert price_breakdown.off_peak_discount == 600.0
    assert price_breakdown.final_price == 1400.0
    assert "Off-peak hours" in price_breakdown.applied_discounts


def test_university_email_discount(pricing_service, test_room, university_user, mock_db):
    """Test 3: University email discount (-30%)."""
    # Wednesday 10:00-12:00 (not off-peak, but university email)
    start_time = datetime(2026, 1, 7, 10, 0)
    end_time = datetime(2026, 1, 7, 12, 0)
    
    mock_db.query().filter().all.return_value = []
    
    price_breakdown = pricing_service.calculate_price(
        room=test_room,
        user=university_user,
        start_time=start_time,
        end_time=end_time
    )
    
    # Base: 2000 DZD, University discount: 600 DZD (30%), Final: 1400 DZD
    assert price_breakdown.base_price == 2000.0
    assert price_breakdown.university_email_discount == 600.0
    assert price_breakdown.final_price == 1400.0
    assert "University email" in price_breakdown.applied_discounts


def test_weekend_surcharge(pricing_service, test_room, regular_user, mock_db):
    """Test 4: Weekend surcharge (+20%)."""
    # Saturday 10:00-12:00
    start_time = datetime(2026, 1, 10, 10, 0)  # Saturday
    end_time = datetime(2026, 1, 10, 12, 0)
    
    mock_db.query().filter().all.return_value = []
    
    price_breakdown = pricing_service.calculate_price(
        room=test_room,
        user=regular_user,
        start_time=start_time,
        end_time=end_time
    )
    
    # Base: 2000 DZD, Weekend surcharge: 400 DZD (20%), Final: 2400 DZD
    assert price_breakdown.base_price == 2000.0
    assert price_breakdown.weekend_surcharge == 400.0
    assert price_breakdown.final_price == 2400.0
    assert "Weekend" in price_breakdown.applied_surcharges


def test_holiday_surcharge(pricing_service, test_room, regular_user, mock_db):
    """Test 5: Holiday surcharge (+20%)."""
    # January 1st 10:00-12:00 (New Year's Day)
    start_time = datetime(2026, 1, 1, 10, 0)
    end_time = datetime(2026, 1, 1, 12, 0)
    
    # Mock holiday
    holiday = PublicHoliday(
        id=1,
        date=start_time.date(),
        name="New Year's Day",
        is_national=True
    )
    mock_db.query().filter().all.return_value = [holiday]
    
    price_breakdown = pricing_service.calculate_price(
        room=test_room,
        user=regular_user,
        start_time=start_time,
        end_time=end_time
    )
    
    # Base: 2000 DZD, Holiday surcharge: 400 DZD (20%), Final: 2400 DZD
    assert price_breakdown.base_price == 2000.0
    assert price_breakdown.holiday_surcharge == 400.0
    assert price_breakdown.final_price == 2400.0
    assert "Public holiday" in price_breakdown.applied_surcharges


def test_combined_discounts_and_surcharges(pricing_service, test_room, university_user, mock_db):
    """Test 6: Combined university discount + off-peak discount (both 30%)."""
    # Wednesday 08:00-10:00 (off-peak + university email)
    start_time = datetime(2026, 1, 7, 8, 0)
    end_time = datetime(2026, 1, 7, 10, 0)
    
    mock_db.query().filter().all.return_value = []
    
    price_breakdown = pricing_service.calculate_price(
        room=test_room,
        user=university_user,
        start_time=start_time,
        end_time=end_time
    )
    
    # Base: 2000 DZD
    # Off-peak: -600 DZD (30%)
    # University: -600 DZD (30%)
    # Total discount: 1200 DZD
    # Final: 800 DZD
    assert price_breakdown.base_price == 2000.0
    assert price_breakdown.off_peak_discount == 600.0
    assert price_breakdown.university_email_discount == 600.0
    assert price_breakdown.final_price == 800.0
    assert len(price_breakdown.applied_discounts) == 2


def test_reservation_quota_check(pricing_service, mock_db, regular_user):
    """Test 7: Reservation quota check (max 2 active reservations)."""
    # Mock 2 active reservations
    reservations = [
        Reservation(id=1, status=ReservationStatus.CONFIRMED),
        Reservation(id=2, status=ReservationStatus.PENDING)
    ]
    mock_db.query().filter().filter().count.return_value = 2
    
    can_reserve, message = pricing_service.check_reservation_quota(regular_user.id)
    
    assert can_reserve is False
    assert "2 réservations actives" in message or "2 active reservations" in message.lower()


def test_reservation_quota_available(pricing_service, mock_db, regular_user):
    """Test 8: Reservation quota available (less than 2 active)."""
    # Mock 1 active reservation
    mock_db.query().filter().filter().count.return_value = 1
    
    can_reserve, message = pricing_service.check_reservation_quota(regular_user.id)
    
    assert can_reserve is True
    assert message == ""
