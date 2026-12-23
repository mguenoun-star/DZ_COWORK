import enum
import uuid

from sqlalchemy import (
    Column,
    DateTime,
    Enum,
    ForeignKey,
    Integer,
    Numeric,
    String,
    func,
)
from sqlalchemy.dialects.postgresql import ARRAY, UUID
from sqlalchemy.orm import relationship

from app.database import Base


class ReservationStatus(str, enum.Enum):
    CONFIRMEE = "CONFIRMEE"
    ANNULEE = "ANNULEE"
    TERMINEE = "TERMINEE"


class Reservation(Base):
    __tablename__ = "reservations"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(ForeignKey("users.id"), index=True, nullable=False)
    room_id = Column(ForeignKey("rooms.id"), index=True, nullable=False)
    start_at = Column(DateTime(timezone=True), nullable=False)
    end_at = Column(DateTime(timezone=True), nullable=False)
    status = Column(
        Enum(ReservationStatus), default=ReservationStatus.CONFIRMEE, nullable=False
    )
    base_price_dzd = Column(Integer, nullable=False)
    discount_rate = Column(Numeric(3, 2), default=0, nullable=False)
    final_price_dzd = Column(Integer, nullable=False)
    pricing_notes = Column(ARRAY(String), default=list, nullable=False)
    purpose = Column(String(255))
    created_at = Column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    user = relationship("User")
    room = relationship("Room")
