from __future__ import annotations

import json
from dataclasses import asdict
from datetime import UTC, datetime

from sqlalchemy import func, select, text
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, joinedload

from app.core.exceptions import ConflictError, NotFoundError, QuotaExceededError
from app.domain.rules import MAX_ACTIVE_RESERVATIONS, PricingBreakdown, is_university_email
from app.models.entities import Reservation, Room, User


def to_iso(dt: datetime) -> str:
    aware = dt if dt.tzinfo else dt.replace(tzinfo=UTC)
    return aware.astimezone(UTC).isoformat().replace("+00:00", "Z")


def user_to_dict(user: User) -> dict:
    return {
        "id": user.id,
        "full_name": user.full_name,
        "email": user.email,
        "role": user.role,
        "is_university": is_university_email(user.email),
        "created_at": to_iso(user.created_at),
    }


def room_to_dict(room: Room) -> dict:
    return {
        "id": room.id,
        "name": room.name,
        "name_ar": room.name_ar,
        "description": room.description,
        "description_ar": room.description_ar,
        "capacity": room.capacity,
        "hourly_rate_dzd": room.hourly_rate_dzd,
        "equipment": json.loads(room.equipment_json or "[]"),
        "image_url": room.image_url,
        "is_active": bool(room.is_active),
        "created_at": to_iso(room.created_at),
    }


def reservation_to_dict(row: Reservation) -> dict:
    return {
        "id": row.id,
        "room_id": row.room_id,
        "room_name": row.room.name if row.room else "",
        "room_name_ar": row.room.name_ar if row.room else "",
        "user_id": row.user_id,
        "user_name": row.user.full_name if row.user else "",
        "user_email": row.user.email if row.user else "",
        "date_str": row.date_str,
        "start_at": to_iso(row.start_at),
        "end_at": to_iso(row.end_at),
        "start_hour": row.start_hour,
        "end_hour": row.end_hour,
        "status": row.status,
        "total_price_dzd": row.total_price_dzd,
        "pricing_breakdown": json.loads(row.pricing_json),
        "notes": row.notes,
        "created_at": to_iso(row.created_at),
    }


class CoworkRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def ping(self) -> None:
        self.db.execute(text("SELECT 1"))

    # Users
    def find_user_by_email(self, email: str) -> User | None:
        stmt = select(User).where(User.email == email.strip().lower())
        return self.db.scalar(stmt)

    def find_user_by_id(self, user_id: int) -> User | None:
        return self.db.get(User, user_id)

    def create_user(self, *, full_name: str, email: str, password_hash: str, role: str) -> User:
        user = User(
            full_name=full_name,
            email=email.strip().lower(),
            password_hash=password_hash,
            role=role,
        )
        self.db.add(user)
        self.db.commit()
        self.db.refresh(user)
        return user

    # Rooms
    def list_rooms(self, include_inactive: bool = False) -> list[Room]:
        stmt = select(Room).order_by(Room.id.asc())
        if not include_inactive:
            stmt = stmt.where(Room.is_active.is_(True))
        return list(self.db.scalars(stmt).all())

    def find_room_by_id(self, room_id: int) -> Room | None:
        return self.db.get(Room, room_id)

    def find_room_by_name(self, name: str) -> Room | None:
        stmt = select(Room).where(func.lower(Room.name) == name.strip().lower())
        return self.db.scalar(stmt)

    def create_room(
        self,
        *,
        name: str,
        name_ar: str,
        description: str,
        description_ar: str,
        capacity: int,
        hourly_rate_dzd: int,
        equipment: list[str],
        image_url: str,
    ) -> Room:
        room = Room(
            name=name,
            name_ar=name_ar,
            description=description,
            description_ar=description_ar,
            capacity=capacity,
            hourly_rate_dzd=hourly_rate_dzd,
            equipment_json=json.dumps(equipment, ensure_ascii=False),
            image_url=image_url,
            is_active=True,
        )
        self.db.add(room)
        self.db.commit()
        self.db.refresh(room)
        return room

    def update_room(self, room_id: int, updates: dict) -> Room | None:
        room = self.db.get(Room, room_id)
        if not room:
            return None
        for key, value in updates.items():
            if value is None:
                continue
            if key == "equipment":
                room.equipment_json = json.dumps(value, ensure_ascii=False)
            elif hasattr(room, key):
                setattr(room, key, value)
        self.db.commit()
        self.db.refresh(room)
        return room

    def delete_room(self, room_id: int) -> bool:
        room = self.db.get(Room, room_id)
        if not room:
            return False
        self.db.delete(room)
        self.db.commit()
        return True

    # Reservations (using joinedload to avoid N+1)
    def list_occupied_slots_for_date(self, date_str: str) -> list[Reservation]:
        stmt = (
            select(Reservation)
            .where(Reservation.date_str == date_str, Reservation.status != "ANNULEE")
            .order_by(Reservation.start_hour.asc())
        )
        return list(self.db.scalars(stmt).all())

    def list_reservations_for_user(self, user_id: int) -> list[Reservation]:
        stmt = (
            select(Reservation)
            .options(joinedload(Reservation.room), joinedload(Reservation.user))
            .where(Reservation.user_id == user_id)
            .order_by(Reservation.start_at.desc())
        )
        return list(self.db.scalars(stmt).unique().all())

    def list_all_reservations(self) -> list[Reservation]:
        stmt = (
            select(Reservation)
            .options(joinedload(Reservation.room), joinedload(Reservation.user))
            .order_by(Reservation.start_at.desc())
        )
        return list(self.db.scalars(stmt).unique().all())

    def find_reservation_by_id(self, reservation_id: int) -> Reservation | None:
        stmt = (
            select(Reservation)
            .options(joinedload(Reservation.room), joinedload(Reservation.user))
            .where(Reservation.id == reservation_id)
        )
        return self.db.scalar(stmt)

    def count_active_reservations_for_user(self, user_id: int, now: datetime) -> int:
        stmt = select(func.count(Reservation.id)).where(
            Reservation.user_id == user_id,
            Reservation.status.in_(("EN_ATTENTE", "CONFIRMEE")),
            Reservation.end_at > now,
        )
        return int(self.db.scalar(stmt) or 0)

    def update_reservation_status(self, reservation_id: int, next_status: str) -> Reservation | None:
        row = self.find_reservation_by_id(reservation_id)
        if not row:
            return None
        row.status = next_status
        self.db.commit()
        return self.find_reservation_by_id(reservation_id)

    def create_reservation_atomic(
        self,
        *,
        room_id: int,
        user_id: int,
        date_str: str,
        start_at: datetime,
        end_at: datetime,
        start_hour: float,
        end_hour: float,
        pricing: PricingBreakdown,
        notes: str,
    ) -> Reservation:
        """
        Atomic reservation creation inside a single SQL transaction:
        - On PostgreSQL: locks the room row via SELECT ... FOR UPDATE and relies on
          the GIST exclusion constraint (btree_gist) as a hard DB invariant.
        - On SQLite: acquires an immediate write lock via BEGIN IMMEDIATE.
        """
        now = datetime.now(UTC)
        dialect_name = self.db.bind.dialect.name if self.db.bind else ""

        # Close any implicit read-only transaction before starting an explicit atomic lock
        if self.db.in_transaction():
            self.db.commit()

        try:
            room_stmt = select(Room).where(Room.id == room_id, Room.is_active.is_(True))
            if dialect_name == "postgresql":
                room_stmt = room_stmt.with_for_update()

            room = self.db.scalar(room_stmt)
            if not room:
                raise NotFoundError("Salle introuvable ou inactive.")

            # Serialize per-user quota check on PostgreSQL as well
            if dialect_name == "postgresql":
                self.db.scalar(select(User).where(User.id == user_id).with_for_update())

            # Half-open [start_at, end_at) overlap check
            conflict_stmt = select(Reservation.id).where(
                Reservation.room_id == room_id,
                Reservation.status != "ANNULEE",
                Reservation.start_at < end_at,
                Reservation.end_at > start_at,
            )
            if self.db.scalar(conflict_stmt) is not None:
                raise ConflictError("Ce créneau chevauche une réservation existante pour cette salle.")

            active_count = self.count_active_reservations_for_user(user_id, now)
            if active_count >= MAX_ACTIVE_RESERVATIONS:
                raise QuotaExceededError(
                    f"Quota maximal atteint : vous avez déjà {active_count} "
                    f"réservations actives (limite {MAX_ACTIVE_RESERVATIONS}).",
                )

            created = Reservation(
                room_id=room_id,
                user_id=user_id,
                date_str=date_str,
                start_at=start_at,
                end_at=end_at,
                start_hour=start_hour,
                end_hour=end_hour,
                status="CONFIRMEE",
                total_price_dzd=pricing.final_amount_dzd,
                pricing_json=json.dumps(asdict(pricing), ensure_ascii=False),
                notes=notes.strip(),
            )
            self.db.add(created)
            self.db.flush()
            created_id = created.id
            self.db.commit()

            loaded = self.find_reservation_by_id(created_id)
            if not loaded:
                raise NotFoundError("Réservation créée introuvable.")
            return loaded
        except IntegrityError as exc:
            self.db.rollback()
            pgcode = getattr(getattr(exc, "orig", None), "sqlstate", None)
            # 23P01 is PostgreSQL exclusion_violation from EXCLUDE USING gist
            if pgcode == "23P01" or "uq_reservations_no_overlap" in str(exc):
                raise ConflictError(
                    "Ce créneau chevauche une réservation existante (contrainte GIST).",
                ) from exc
            raise
        except Exception:
            self.db.rollback()
            raise