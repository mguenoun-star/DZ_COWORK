"""
Service de gestion des jours fériés algériens.

Intégration avec l'API gratuite Nager.Date + fallback local.
Contrainte métier : Import et cache des jours fériés pour tarification.
"""
import json
import logging
from datetime import date, datetime
from pathlib import Path
from typing import List, Optional

import httpx
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.models.public_holiday import PublicHoliday

logger = logging.getLogger(__name__)


class HolidayDTO(BaseModel):
    """DTO pour un jour férié."""
    holiday_date: date
    name_fr: str
    name_ar: str
    holiday_type: str
    close_rooms_by_default: bool = True
    source: str


class HolidaySyncReport(BaseModel):
    """Rapport de synchronisation des jours fériés."""
    year: int
    source: str  # "NAGER_AND_LOCAL" | "LOCAL_FALLBACK" | "NAGER_ONLY"
    nager_status: str  # "OK" | "TIMEOUT_OR_ERROR" | "DISABLED"
    nager_count: int
    local_count: int
    merged_count: int
    synced_at: datetime
    holidays: List[dict]


class HolidaysService:
    """Service de gestion des jours fériés."""
    
    NAGER_API_URL = "https://date.nager.at/api/v3/PublicHolidays"
    TIMEOUT = 10.0  # Timeout de 10 secondes
    
    def __init__(self, db: Session):
        self.db = db
    
    async def sync_holidays(
        self,
        year: int,
        force_refresh: bool = False,
        use_api: bool = True
    ) -> HolidaySyncReport:
        """
        Synchronise les jours fériés depuis l'API Nager.Date et/ou fichier local.
        
        Args:
            year: Année à synchroniser
            force_refresh: Force le rafraîchissement même si déjà en cache
            use_api: Utilise l'API Nager.Date (True) ou seulement le fallback local (False)
        
        Returns:
            HolidaySyncReport avec le détail de la synchronisation
        """
        # Vérifier si déjà en cache (sauf si force_refresh)
        if not force_refresh:
            existing_count = self.db.query(PublicHoliday).filter(
                PublicHoliday.holiday_date >= date(year, 1, 1),
                PublicHoliday.holiday_date <= date(year, 12, 31)
            ).count()
            
            if existing_count > 0:
                logger.info(f"Jours fériés {year} déjà en cache ({existing_count} entrées)")
                holidays = self.get_holidays_for_year(year)
                return HolidaySyncReport(
                    year=year,
                    source="CACHE",
                    nager_status="DISABLED",
                    nager_count=0,
                    local_count=0,
                    merged_count=existing_count,
                    synced_at=datetime.now(),
                    holidays=[self._holiday_to_dict(h) for h in holidays]
                )
        
        nager_holidays = []
        nager_status = "DISABLED"
        
        # 1. Essayer de récupérer depuis l'API Nager.Date
        if use_api:
            try:
                nager_holidays = await self._fetch_from_nager_api(year)
                nager_status = "OK"
                logger.info(f"Récupéré {len(nager_holidays)} jours fériés depuis Nager.Date API")
            except Exception as e:
                logger.warning(f"Échec API Nager.Date: {e}. Utilisation du fallback local.")
                nager_status = "TIMEOUT_OR_ERROR"
        
        # 2. Charger les jours fériés locaux (fallback + compléments)
        local_holidays = self._load_local_holidays(year)
        logger.info(f"Chargé {len(local_holidays)} jours fériés depuis le fichier local")
        
        # 3. Fusionner (priorité API externe + compléments locaux)
        merged_holidays = self._merge_holidays(nager_holidays, local_holidays)
        
        # 4. Sauvegarder en base (upsert)
        self._save_holidays(merged_holidays, force_refresh)
        
        # 5. Préparer le rapport
        source = "NAGER_AND_LOCAL" if nager_holidays and local_holidays else \
                 "NAGER_ONLY" if nager_holidays else \
                 "LOCAL_FALLBACK"
        
        return HolidaySyncReport(
            year=year,
            source=source,
            nager_status=nager_status,
            nager_count=len(nager_holidays),
            local_count=len(local_holidays),
            merged_count=len(merged_holidays),
            synced_at=datetime.now(),
            holidays=[self._holiday_to_dict_dto(h) for h in merged_holidays]
        )
    
    async def _fetch_from_nager_api(self, year: int) -> List[HolidayDTO]:
        """Récupère les jours fériés depuis l'API Nager.Date."""
        url = f"{self.NAGER_API_URL}/{year}/DZ"
        
        async with httpx.AsyncClient(timeout=self.TIMEOUT) as client:
            response = await client.get(url)
            response.raise_for_status()
            data = response.json()
        
        holidays = []
        for item in data:
            # Nager.Date retourne: date, localName, name, countryCode, etc.
            holidays.append(HolidayDTO(
                holiday_date=datetime.strptime(item['date'], '%Y-%m-%d').date(),
                name_fr=item.get('name', item.get('localName', 'Jour férié')),
                name_ar=item.get('localName', ''),  # Nager.Date n'a pas toujours l'arabe
                holiday_type=item.get('types', ['Public'])[0] if item.get('types') else 'Public',
                close_rooms_by_default=True,
                source='NAGER_API'
            ))
        
        return holidays
    
    def _load_local_holidays(self, year: int) -> List[HolidayDTO]:
        """
        Charge les jours fériés depuis un fichier JSON local.
        Fallback si l'API Nager.Date est indisponible.
        """
        json_path = Path(__file__).parent.parent.parent / 'data' / f'holidays_dz_{year}.json'
        
        if not json_path.exists():
            logger.warning(f"Fichier local {json_path} introuvable")
            return []
        
        with open(json_path, 'r', encoding='utf-8') as f:
            data = json.load(f)
        
        holidays = []
        for item in data:
            holidays.append(HolidayDTO(
                holiday_date=datetime.strptime(item['date'], '%Y-%m-%d').date(),
                name_fr=item['name_fr'],
                name_ar=item.get('name_ar', ''),
                holiday_type=item.get('type', 'Public'),
                close_rooms_by_default=item.get('close_rooms', True),
                source='LOCAL_FILE'
            ))
        
        return holidays
    
    def _merge_holidays(
        self,
        nager_holidays: List[HolidayDTO],
        local_holidays: List[HolidayDTO]
    ) -> List[HolidayDTO]:
        """
        Fusionne les jours fériés (API + local).
        Priorité à l'API Nager.Date, compléments du fichier local.
        """
        merged = {}
        
        # 1. Ajouter les jours locaux
        for holiday in local_holidays:
            merged[holiday.holiday_date] = holiday
        
        # 2. Écraser/compléter avec Nager.Date (priorité API)
        for holiday in nager_holidays:
            if holiday.holiday_date in merged:
                # Enrichir avec les données Nager.Date si meilleures
                existing = merged[holiday.holiday_date]
                # Garder le name_ar local si Nager.Date n'en a pas
                if not holiday.name_ar and existing.name_ar:
                    holiday.name_ar = existing.name_ar
            merged[holiday.holiday_date] = holiday
        
        return list(merged.values())
    
    def _save_holidays(self, holidays: List[HolidayDTO], force_refresh: bool):
        """Sauvegarde les jours fériés en base (upsert)."""
        for holiday_dto in holidays:
            # Upsert (chercher existant ou créer nouveau)
            existing = self.db.query(PublicHoliday).filter(
                PublicHoliday.holiday_date == holiday_dto.holiday_date
            ).first()
            
            if existing and not force_refresh:
                continue  # Déjà en base, skip
            
            if existing:
                # Mettre à jour
                existing.name_fr = holiday_dto.name_fr
                existing.name_ar = holiday_dto.name_ar
                existing.holiday_type = holiday_dto.holiday_type
                existing.close_rooms_by_default = holiday_dto.close_rooms_by_default
                existing.source = holiday_dto.source
            else:
                # Créer nouveau
                new_holiday = PublicHoliday(
                    holiday_date=holiday_dto.holiday_date,
                    name_fr=holiday_dto.name_fr,
                    name_ar=holiday_dto.name_ar,
                    holiday_type=holiday_dto.holiday_type,
                    close_rooms_by_default=holiday_dto.close_rooms_by_default,
                    source=holiday_dto.source
                )
                self.db.add(new_holiday)
        
        self.db.commit()
    
    def get_holidays_for_year(self, year: int) -> List[PublicHoliday]:
        """Récupère tous les jours fériés d'une année depuis la base."""
        return self.db.query(PublicHoliday).filter(
            PublicHoliday.holiday_date >= date(year, 1, 1),
            PublicHoliday.holiday_date <= date(year, 12, 31)
        ).order_by(PublicHoliday.holiday_date).all()
    
    def is_holiday(self, check_date: date) -> bool:
        """Vérifie si une date est un jour férié."""
        return self.db.query(PublicHoliday).filter(
            PublicHoliday.holiday_date == check_date
        ).first() is not None
    
    def _holiday_to_dict(self, holiday: PublicHoliday) -> dict:
        """Convertit un PublicHoliday en dict."""
        return {
            'date': holiday.holiday_date.isoformat(),
            'name_fr': holiday.name_fr,
            'name_ar': holiday.name_ar,
            'type': holiday.holiday_type,
            'close_rooms': holiday.close_rooms_by_default,
            'source': holiday.source
        }
    
    def _holiday_to_dict_dto(self, holiday: HolidayDTO) -> dict:
        """Convertit un HolidayDTO en dict."""
        return {
            'date': holiday.holiday_date.isoformat(),
            'name_fr': holiday.name_fr,
            'name_ar': holiday.name_ar,
            'type': holiday.holiday_type,
            'close_rooms': holiday.close_rooms_by_default,
            'source': holiday.source
        }
