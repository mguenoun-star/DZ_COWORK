"""
Service de tarification dynamique pour DZ-Cowork.

Implémente les règles métier obligatoires :
- Réduction -30% heures creuses (08h-11h)
- Réduction -30% email universitaire (@esi.dz, .edu.dz)
- Majoration +20% week-end/férié
- Quota maximum de 2 réservations actives par utilisateur
"""
from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.models.public_holiday import PublicHoliday
from app.models.reservation import Reservation, ReservationStatus
from app.models.room import Room


class PriceBreakdown(BaseModel):
    """Détails du calcul de tarification."""
    base_price_dzd: int
    hours_count: float
    hourly_rate_dzd: int
    discount_rate: float  # 0.0 à 1.0
    discount_reasons: List[str]
    surcharge_rate: float  # 0.0 à 1.0
    surcharge_reasons: List[str]
    final_price_dzd: int
    pricing_notes: List[str]


class PricingService:
    """Service de calcul des tarifs."""
    
    # Heures creuses : 08h00 à 10h59
    OFF_PEAK_START_HOUR = 8
    OFF_PEAK_END_HOUR = 11
    OFF_PEAK_DISCOUNT = 0.30
    
    # Réduction email universitaire
    UNIVERSITY_EMAIL_DISCOUNT = 0.30
    UNIVERSITY_DOMAINS = ('@esi.dz', '.edu.dz', '@usthb.dz', '@univ-alger.dz')
    
    # Majoration week-end/férié
    WEEKEND_SURCHARGE = 0.20
    HOLIDAY_SURCHARGE = 0.20
    
    # Quota réservations
    MAX_ACTIVE_RESERVATIONS = 2
    
    def __init__(self, db: Session):
        self.db = db
    
    def calculate_price(
        self,
        room: Room,
        start_at: datetime,
        end_at: datetime,
        user_email: str
    ) -> PriceBreakdown:
        """
        Calcule le tarif d'une réservation selon les règles métier.
        
        Args:
            room: Salle réservée
            start_at: Début de la réservation
            end_at: Fin de la réservation
            user_email: Email de l'utilisateur
        
        Returns:
            PriceBreakdown avec tous les détails du calcul
        """
        # Calcul du nombre d'heures
        duration = end_at - start_at
        hours_count = duration.total_seconds() / 3600
        
        # Prix de base
        base_price = int(room.hourly_rate_dzd * hours_count)
        
        # Calcul des réductions
        total_discount = 0.0
        discount_reasons = []
        
        # 1. Heures creuses (08h-11h)
        if self._is_off_peak(start_at):
            total_discount += self.OFF_PEAK_DISCOUNT
            discount_reasons.append(
                f"Heures creuses ({self.OFF_PEAK_START_HOUR}h-{self.OFF_PEAK_END_HOUR}h): -{self.OFF_PEAK_DISCOUNT*100:.0f}%"
            )
        
        # 2. Email universitaire
        if self._is_university_email(user_email):
            total_discount += self.UNIVERSITY_EMAIL_DISCOUNT
            discount_reasons.append(
                f"Email universitaire: -{self.UNIVERSITY_EMAIL_DISCOUNT*100:.0f}%"
            )
        
        # Limiter le discount total à 100%
        total_discount = min(total_discount, 1.0)
        
        # Calcul des majorations
        total_surcharge = 0.0
        surcharge_reasons = []
        
        # 3. Week-end
        if start_at.weekday() >= 5:  # 5=Samedi, 6=Dimanche
            total_surcharge += self.WEEKEND_SURCHARGE
            day_name = "Samedi" if start_at.weekday() == 5 else "Dimanche"
            surcharge_reasons.append(f"Week-end ({day_name}): +{self.WEEKEND_SURCHARGE*100:.0f}%")
        
        # 4. Jour férié
        if self._is_holiday(start_at.date()):
            total_surcharge += self.HOLIDAY_SURCHARGE
            holiday = self._get_holiday(start_at.date())
            surcharge_reasons.append(f"Jour férié ({holiday.name_fr}): +{self.HOLIDAY_SURCHARGE*100:.0f}%")
        
        # Calcul du prix final
        # 1. Appliquer la majoration sur le prix de base
        price_with_surcharge = int(base_price * (1 + total_surcharge))
        
        # 2. Appliquer la réduction sur le prix majoré
        final_price = int(price_with_surcharge * (1 - total_discount))
        
        # Construire les notes de tarification
        pricing_notes = []
        pricing_notes.append(f"Tarif horaire: {room.hourly_rate_dzd} DZD/h × {hours_count:.1f}h = {base_price} DZD")
        
        if surcharge_reasons:
            pricing_notes.extend(surcharge_reasons)
            pricing_notes.append(f"Prix après majoration: {price_with_surcharge} DZD")
        
        if discount_reasons:
            pricing_notes.extend(discount_reasons)
            pricing_notes.append(f"Prix final après réductions: {final_price} DZD")
        
        if not discount_reasons and not surcharge_reasons:
            pricing_notes.append("Tarif standard (aucune réduction ni majoration)")
        
        return PriceBreakdown(
            base_price_dzd=base_price,
            hours_count=hours_count,
            hourly_rate_dzd=room.hourly_rate_dzd,
            discount_rate=total_discount,
            discount_reasons=discount_reasons,
            surcharge_rate=total_surcharge,
            surcharge_reasons=surcharge_reasons,
            final_price_dzd=final_price,
            pricing_notes=pricing_notes
        )
    
    def check_reservation_quota(self, user_id: str) -> bool:
        """
        Vérifie si l'utilisateur n'a pas atteint le quota maximum.
        
        Args:
            user_id: ID de l'utilisateur
        
        Returns:
            True si l'utilisateur peut réserver, False sinon
        """
        active_count = self.db.query(Reservation).filter(
            Reservation.user_id == user_id,
            Reservation.status == ReservationStatus.CONFIRMEE
        ).count()
        
        return active_count < self.MAX_ACTIVE_RESERVATIONS
    
    def get_active_reservations_count(self, user_id: str) -> int:
        """Retourne le nombre de réservations actives de l'utilisateur."""
        return self.db.query(Reservation).filter(
            Reservation.user_id == user_id,
            Reservation.status == ReservationStatus.CONFIRMEE
        ).count()
    
    def _is_off_peak(self, dt: datetime) -> bool:
        """Vérifie si l'heure est en heures creuses (08h-11h)."""
        return self.OFF_PEAK_START_HOUR <= dt.hour < self.OFF_PEAK_END_HOUR
    
    def _is_university_email(self, email: str) -> bool:
        """Vérifie si l'email est universitaire."""
        email_lower = email.lower()
        return any(domain in email_lower for domain in self.UNIVERSITY_DOMAINS)
    
    def _is_holiday(self, date) -> bool:
        """Vérifie si la date est un jour férié."""
        return self.db.query(PublicHoliday).filter(
            PublicHoliday.holiday_date == date
        ).first() is not None
    
    def _get_holiday(self, date) -> Optional[PublicHoliday]:
        """Récupère le jour férié pour une date donnée."""
        return self.db.query(PublicHoliday).filter(
            PublicHoliday.holiday_date == date
        ).first()
