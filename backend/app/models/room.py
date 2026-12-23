import enum
import uuid

from sqlalchemy import Boolean, Column, Enum, Integer, String
from sqlalchemy.dialects.postgresql import ARRAY, UUID

from app.database import Base


class RoomType(str, enum.Enum):
    OPEN_SPACE = "OPEN_SPACE"
    BOX_REVISION = "BOX_REVISION"
    SALLE_REUNION = "SALLE_REUNION"
    LABO_TECH = "LABO_TECH"


class Room(Base):
    __tablename__ = "rooms"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name = Column(String(100), nullable=False)
    room_type = Column(Enum(RoomType), nullable=False)
    capacity = Column(Integer, nullable=False)
    hourly_rate_dzd = Column(Integer, nullable=False)
    equipments = Column(ARRAY(String), default=list, nullable=False)
    floor_label = Column(String(50), nullable=False)
    closed_on_holidays = Column(Boolean, default=True, nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)
