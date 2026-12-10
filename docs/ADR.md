# Journal des Décisions d'Architecture (ADR)

## Projet DZ-Cowork

Ce document justifie les choix techniques majeurs réalisés pour le projet DZ-Cowork.

---

## 1. Modélisation & Concurrence - Gestion Anti-Chevauchement des Réservations

### Contexte
Le système doit empêcher qu'une même salle soit réservée par deux utilisateurs sur des créneaux qui se chevauchent. Cette contrainte est **critique** pour l'intégrité métier.

### Alternatives envisagées

#### Option A : Vérification applicative simple
- Vérifier les conflits en Python avant l'insertion
- **Problème** : Race condition possible entre la lecture et l'écriture
- **Risque** : Double réservation en cas d'accès concurrent

#### Option B : Contrainte UNIQUE PostgreSQL sur (salle_id, date, heure_debut, heure_fin)
- Utilisation d'index unique
- **Problème** : Ne gère pas les chevauchements partiels (ex: 10h-12h vs 11h-13h)

#### Option C (Solution retenue) : Transaction PostgreSQL + Extension BTREE_GIST
- Utilisation de `EXCLUDE USING gist` avec extension `btree_gist`
- Création d'une contrainte d'exclusion sur les intervalles temporels
- Transaction avec isolation `SERIALIZABLE` ou `REPEATABLE READ`

### Solution retenue : Option C

```sql
-- Migration Alembic
CREATE EXTENSION IF NOT EXISTS btree_gist;

ALTER TABLE reservations 
ADD CONSTRAINT no_overlap_reservations 
EXCLUDE USING gist (
    salle_id WITH =, 
    tsrange(date_debut, date_fin) WITH &&
) WHERE (statut != 'ANNULEE');
```

### Justification
- **Atomicité garantie** : La base de données rejette automatiquement tout chevauchement
- **Performance** : Index GiST optimisé pour les recherches d'intervalles
- **Fiabilité** : Aucune possibilité de race condition, même en forte concurrence
- **Maintenabilité** : La logique métier critique est au niveau de la base de données

### Compromis
- Dépendance à PostgreSQL (pas de portabilité SQLite)
- Extension `btree_gist` requise (activation manuelle sur certains hébergeurs)

---

## 2. Intégration Externe & Performance - API Jours Fériés et Stratégie de Cache

### Contexte
Le système applique des tarifs spéciaux les jours fériés et week-ends. Les jours fériés algériens doivent être récupérés depuis une source externe gratuite.

### Alternatives envisagées

#### Option A : Appel API à chaque calcul de tarif
- Appel direct à Nager.Date API
- **Problème** : Latence excessive, dépendance réseau, risque de rate limiting

#### Option B : Import manuel dans un fichier JSON statique
- Fichier `jours_feries_dz.json` versionné
- **Problème** : Mise à jour manuelle chaque année, oubli possible

#### Option C (Solution retenue) : Cache en base de données + rafraîchissement périodique
- Table dédiée `jours_feries` (date, libelle, pays)
- Import initial via script seed
- Job de rafraîchissement optionnel (ou manuel en début d'année)

### Solution retenue : Option C

```python
# Service holidays.py
class HolidayService:
    async def sync_holidays(self, year: int):
        """Synchronise les jours fériés depuis l'API externe"""
        response = await httpx.get(
            f"{settings.HOLIDAYS_API_URL}/PublicHolidays/{year}/DZ",
            timeout=10.0
        )
        holidays = response.json()
        # Insertion en base avec UPSERT
        ...
    
    async def is_holiday(self, date: datetime.date) -> bool:
        """Vérification locale depuis la BDD"""
        return await db.query(...).filter(date=date).exists()
```

### Justification
- **Performance** : Pas d'appel réseau lors du calcul tarifaire (< 1ms vs ~200ms)
- **Fiabilité** : Fonctionne même si l'API externe est indisponible
- **Fraîcheur** : Mise à jour automatisable via commande CLI ou endpoint admin
- **Gratuit** : API Nager.Date sans clé ni limite stricte (utilisation raisonnable)

### Stratégie de Timeout et Fallback
- Timeout de 10 secondes sur l'API externe
- En cas d'échec : log d'erreur, pas de crash, utilisation des données en cache
- Table `jours_feries` indexée sur `(date)` pour des lookups rapides

---

## 3. Sécurité & Déploiement - Contrôle d'Accès RBAC et Hébergement Gratuit

### Contexte
L'application gère deux rôles principaux (Étudiant, Gestionnaire) avec des permissions différentes. Le déploiement doit être 100% gratuit et sans carte bancaire.

### Alternatives envisagées

#### Option A : Permissions basiques dans le token JWT
- Champ `role` dans le payload JWT
- Vérification manuelle dans chaque route
- **Problème** : Code répétitif, risque d'oubli, peu évolutif

#### Option B (Solution retenue) : Dépendances FastAPI + Enum strict
- Enum Python `UserRole` (ETUDIANT, GESTIONNAIRE)
- Dépendances réutilisables `get_current_user`, `require_role`
- Vérification centralisée et testable

### Solution retenue : Option B

```python
# Enum strict
class UserRole(str, Enum):
    ETUDIANT = "ETUDIANT"
    GESTIONNAIRE = "GESTIONNAIRE"

# Dependency
async def require_gestionnaire(user = Depends(get_current_user)):
    if user.role != UserRole.GESTIONNAIRE:
        raise HTTPException(403, "Accès réservé aux gestionnaires")
    return user

# Utilisation
@router.post("/salles", dependencies=[Depends(require_gestionnaire)])
async def create_salle(...):
    ...
```

### Justification
- **Sécurité** : Vérification centralisée, impossible d'oublier
- **Testabilité** : Dépendances facilement mockables dans les tests
- **Lisibilité** : Intent clair dans la signature des routes
- **Évolutivité** : Ajout facile de nouveaux rôles (ADMIN, etc.)

### Stratégie de Déploiement Gratuit

| Composant | Solution | Justification |
|-----------|----------|---------------|
| **Frontend** | Vercel | Build automatique, CDN mondial, domaine HTTPS gratuit |
| **Backend** | Render (Web Service) | 750h/mois gratuites, support Python/FastAPI, HTTPS inclus |
| **BDD PostgreSQL** | Neon.tech | 3 GB gratuit, **persistant** (vs Render 30j), connexions directes |
| **CI/CD** | GitHub Actions | 2000 min/mois gratuites, intégration native |

### Compromis et Adaptations
- **Cold Start** : Le backend Render s'endort après 15 min → endpoint `/health` + message frontend
- **Stockage éphémère** : Pas de sauvegarde de fichiers sur Render → Cloudinary pour les images
- **Connexions limitées** : Pool de connexions PostgreSQL réduit (max 5 sur Neon gratuit)

---

## Conclusion

Ces décisions garantissent :
1. **Zéro conflit de réservation** grâce à PostgreSQL EXCLUDE
2. **Performance optimale** via cache des jours fériés en base
3. **Sécurité robuste** avec RBAC centralisé et JWT
4. **Déploiement 100% gratuit** et opérationnel en production

Toute modification de ces choix devra être documentée dans une nouvelle section de ce ADR.

---

**Auteurs** : Équipe DZ-Cowork  
**Date** : Janvier 2026  
**Version** : 1.0
