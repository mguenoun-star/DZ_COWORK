"""Seed script to populate database with test data."""
import asyncio
from datetime import datetime, timedelta
from app.database import SessionLocal
from app.models.user import User, UserRole
from app.models.room import Room, RoomType
from app.models.public_holiday import PublicHoliday
from app.auth import hash_password
import json


def load_holidays_from_json():
    """Load holidays from JSON file."""
    try:
        with open('data/holidays_dz_2026.json', 'r', encoding='utf-8') as f:
            return json.load(f)
    except FileNotFoundError:
        print("Warning: holidays_dz_2026.json not found")
        return []


def seed_database():
    """Seed the database with initial data."""
    db = SessionLocal()
    
    try:
        # Check if data already exists
        if db.query(User).count() > 0:
            print("Database already seeded. Skipping...")
            return
        
        print("Seeding database...")
        
        # Create users
        users = [
            User(
                email="manager@dzcowork.dz",
                full_name="Manager DZ-Cowork",
                hashed_password=hash_password("manager123"),
                role=UserRole.GESTIONNAIRE
            ),
            User(
                email="student@univ-alger.dz",
                full_name="GUENOUN MASTIGAS",
                hashed_password=hash_password("student123"),
                role=UserRole.ETUDIANT
            ),
            User(
                email="yacine@univ-alger.dz",
                full_name="YACINE Boudrissa",
                hashed_password=hash_password("student123"),
                role=UserRole.ETUDIANT
            ),
            User(
                email="wail@univ-alger.dz",
                full_name="KIHAL WAIL",
                hashed_password=hash_password("student123"),
                role=UserRole.ETUDIANT
            ),
            User(
                email="user@gmail.com",
                full_name="Regular User",
                hashed_password=hash_password("user123"),
                role=UserRole.ETUDIANT
            )
        ]
        
        for user in users:
            db.add(user)
        
        print(f"✓ Created {len(users)} users")
        
        # Create rooms
        rooms = [
            Room(
                name="Salle de Réunion A",
                room_type=RoomType.SALLE_REUNION,
                capacity=10,
                hourly_rate=1500.0,
                description="Salle de réunion moderne avec vidéoprojecteur et tableau blanc",
                is_available=True
            ),
            Room(
                name="Salle de Réunion B",
                room_type=RoomType.SALLE_REUNION,
                capacity=6,
                hourly_rate=1000.0,
                description="Salle de réunion intime pour petits groupes",
                is_available=True
            ),
            Room(
                name="Bureau Privé 1",
                room_type=RoomType.BUREAU_PRIVE,
                capacity=2,
                hourly_rate=800.0,
                description="Bureau privé avec deux postes de travail",
                is_available=True
            ),
            Room(
                name="Bureau Privé 2",
                room_type=RoomType.BUREAU_PRIVE,
                capacity=1,
                hourly_rate=500.0,
                description="Bureau individuel calme et lumineux",
                is_available=True
            ),
            Room(
                name="Espace Coworking",
                room_type=RoomType.ESPACE_COWORKING,
                capacity=20,
                hourly_rate=300.0,
                description="Grand espace de coworking avec wifi haut débit",
                is_available=True
            ),
            Room(
                name="Salle de Formation",
                room_type=RoomType.SALLE_FORMATION,
                capacity=30,
                hourly_rate=2000.0,
                description="Salle équipée pour formations et workshops",
                is_available=True
            )
        ]
        
        for room in rooms:
            db.add(room)
        
        print(f"✓ Created {len(rooms)} rooms")
        
        # Create holidays
        holidays_data = load_holidays_from_json()
        holidays = []
        
        for holiday_data in holidays_data:
            holiday = PublicHoliday(
                date=datetime.strptime(holiday_data['date'], '%Y-%m-%d').date(),
                name=holiday_data['name'],
                is_national=holiday_data.get('is_national', True)
            )
            holidays.append(holiday)
            db.add(holiday)
        
        print(f"✓ Created {len(holidays)} public holidays")
        
        # Commit all changes
        db.commit()
        
        print("\n✅ Database seeded successfully!")
        print("\nTest accounts:")
        print("  Manager: manager@dzcowork.dz / manager123")
        print("  Student (university email): student@univ-alger.dz / student123")
        print("  Regular user: user@gmail.com / user123")
        
    except Exception as e:
        print(f"❌ Error seeding database: {e}")
        db.rollback()
        raise
    finally:
        db.close()


if __name__ == "__main__":
    print("=" * 60)
    print("DZ-Cowork Database Seed Script")
    print("=" * 60)
    seed_database()
