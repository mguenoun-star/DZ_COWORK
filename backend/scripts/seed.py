import json
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

import bcrypt

from app.database import SessionLocal
from app.models import (
    PublicHoliday,
    Reservation,
    ReservationStatus,
    Room,
    RoomType,
    User,
    UserRole,
)

HOLIDAYS_FILE = Path(__file__).parent.parent / "data" / "jours_feries_dz.json"
ALGERIA = timezone(timedelta(hours=1))


def hash_password(password):
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()


def create_users(db):
    manager = User(
        full_name="Gestionnaire Test",
        email="gestionnaire@dzcowork.dz",
        password_hash=hash_password("Gestion2027"),
        role=UserRole.GESTIONNAIRE,
    )
    student = User(
        full_name="Etudiant Test",
        email="etudiant@gmail.com",
        password_hash=hash_password("Etudiant2027"),
    )
    univ_student = User(
        full_name="Etudiant Universitaire",
        email="etudiant@univ-constantine2.dz",
        password_hash=hash_password("Etudiant2027"),
    )
    db.add_all([manager, student, univ_student])
    return student, univ_student


def create_rooms(db):
    open_space = Room(
        name="Open Space Casbah",
        room_type=RoomType.OPEN_SPACE,
        capacity=30,
        hourly_rate_dzd=200,
        equipments=["Wifi", "Prises"],
        floor_label="RDC",
        closed_on_holidays=False,
    )
    box = Room(
        name="Box Révision 1",
        room_type=RoomType.BOX_REVISION,
        capacity=4,
        hourly_rate_dzd=300,
        equipments=["Wifi", "Tableau blanc"],
        floor_label="1er étage",
    )
    meeting = Room(
        name="Salle Réunion Atlas",
        room_type=RoomType.SALLE_REUNION,
        capacity=12,
        hourly_rate_dzd=800,
        equipments=["Wifi", "Projecteur", "Climatisation"],
        floor_label="1er étage",
    )
    lab = Room(
        name="Labo Tech",
        room_type=RoomType.LABO_TECH,
        capacity=20,
        hourly_rate_dzd=1000,
        equipments=["Wifi", "Ordinateurs"],
        floor_label="2e étage",
    )
    db.add_all([open_space, box, meeting, lab])
    return box, meeting


def create_holidays(db):
    holidays = json.loads(HOLIDAYS_FILE.read_text(encoding="utf-8"))
    for h in holidays:
        db.add(
            PublicHoliday(
                holiday_date=date.fromisoformat(h["date"]),
                name_fr=h["name_fr"],
                name_ar=h["name_ar"],
                holiday_type=h["type"],
                source="LOCAL_JSON",
            )
        )


def create_reservations(db, student, univ_student, box, meeting):
    normal = Reservation(
        user=student,
        room=meeting,
        start_at=datetime(2027, 2, 2, 14, tzinfo=ALGERIA),
        end_at=datetime(2027, 2, 2, 16, tzinfo=ALGERIA),
        base_price_dzd=1600,
        final_price_dzd=1600,
        pricing_notes=[],
        purpose="Projet de groupe",
    )
    discounted = Reservation(
        user=univ_student,
        room=box,
        start_at=datetime(2027, 2, 1, 8, tzinfo=ALGERIA),
        end_at=datetime(2027, 2, 1, 10, tzinfo=ALGERIA),
        base_price_dzd=600,
        discount_rate=0.30,
        final_price_dzd=420,
        pricing_notes=["Réduction -30 %"],
        purpose="Révision",
    )
    cancelled = Reservation(
        user=student,
        room=meeting,
        start_at=datetime(2027, 2, 3, 10, tzinfo=ALGERIA),
        end_at=datetime(2027, 2, 3, 12, tzinfo=ALGERIA),
        status=ReservationStatus.ANNULEE,
        base_price_dzd=1600,
        final_price_dzd=1600,
        pricing_notes=[],
    )
    finished = Reservation(
        user=student,
        room=box,
        start_at=datetime(2026, 12, 20, 14, tzinfo=ALGERIA),
        end_at=datetime(2026, 12, 20, 16, tzinfo=ALGERIA),
        status=ReservationStatus.TERMINEE,
        base_price_dzd=600,
        final_price_dzd=600,
        pricing_notes=[],
    )
    db.add_all([normal, discounted, cancelled, finished])


def main():
    db = SessionLocal()
    if db.query(User).first():
        print("La base contient déjà des données, rien à faire.")
        return

    student, univ_student = create_users(db)
    box, meeting = create_rooms(db)
    create_holidays(db)
    create_reservations(db, student, univ_student, box, meeting)
    db.commit()
    print("Données de test ajoutées.")


if __name__ == "__main__":
    main()
