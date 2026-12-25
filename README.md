# DZ-Cowork - Réservation de Salles de Travail & Espaces d'Étude

[![CI Pipeline](https://github.com/VOTRE-USERNAME/dz-cowork/actions/workflows/ci.yml/badge.svg)](https://github.com/VOTRE-USERNAME/dz-cowork/actions/workflows/ci.yml)

## 📋 Présentation

Plateforme permettant à des étudiants ou freelances de réserver des créneaux horaires dans des salles de coworking ou boxes de révision universitaires.

### 👥 Équipe
- **Membre 1** : GUENOUN MASTIGAS 
- **Membre 2** : YACINE Boudrissa
- **Membre 3** : KIHAL WAIL 

## 🚀 Application Déployée

> **Note:** Déploiement en cours. URLs à venir après finalisation.

- **Frontend** : [En cours de déploiement sur Vercel]
- **Backend API** : [En cours de déploiement sur Render]
- **API Documentation** : Disponible à `/docs` (Swagger UI)
- **Database** : Supabase PostgreSQL

## 🔑 Comptes de Démonstration

### Gestionnaire
- Email : `manager@dzcowork.dz`
- Mot de passe : `manager123`

### Étudiants (Email Universitaire - Réduction 30%)
- Email : `student@univ-alger.dz`
- Mot de passe : `student123`

### Utilisateur Standard
- Email : `user@gmail.com`
- Mot de passe : `user123`

## 🛠️ Technologies

### Backend
- **Framework** : FastAPI 0.109
- **Base de données** : PostgreSQL 15 (Supabase)
- **ORM** : SQLAlchemy 2.0
- **Migrations** : Alembic
- **Auth** : JWT (python-jose) + bcrypt
- **Tests** : pytest + pytest-cov
- **API Client** : httpx (async)
- **Linting** : ruff + black

### Frontend
- **Framework** : React 18 + TypeScript + Vite 5
- **UI** : Tailwind CSS 3
- **HTTP Client** : Axios
- **Auth** : JWT tokens
- **Routing** : React Router
- **Linting** : ESLint + Prettier

## 📦 Installation Locale

### Prérequis
- Python 3.11+
- Node.js 20+
- PostgreSQL 15+

### Backend

```bash
cd backend

# Créer un environnement virtuel
python -m venv .venv

# Activer l'environnement (Windows PowerShell)
.venv\Scripts\activate

# Installer les dépendances
pip install -r requirements.txt

# Copier et configurer les variables d'environnement
copy .env.example .env
# Éditer .env avec vos valeurs (DATABASE_URL, SUPABASE_URL, etc.)

# Lancer les migrations
alembic upgrade head

# Peupler la base de données avec des données de test
python seed.py

# Lancer le serveur de développement
uvicorn app.main:app --reload --port 8000
# API accessible sur http://localhost:8000
# Documentation Swagger: http://localhost:8000/docs
```

### Frontend

```bash
cd frontend

# Installer les dépendances
npm install

# Copier et configurer les variables d'environnement
copy .env.example .env
# Éditer .env avec vos valeurs (VITE_API_BASE_URL, VITE_SUPABASE_URL, etc.)

# Lancer le serveur de développement
npm run dev
# Application accessible sur http://localhost:5173
```

## 📚 Documentation

- [Statut MVP](./STATUS_MVP.md) - État actuel du projet
- [Guide de Démarrage Rapide](./QUICK_START.md) - Installation et tests
- [Journal des Décisions d'Architecture](./docs/ADR.md)
- [Guide de Déploiement](./docs/DEPLOYMENT.md)
- [Diagrammes UML](./docs/UML.md) - 6 diagrammes requis
- [Rapport Sprint 1](./docs/SPRINT_1.md)
- [Rapport Sprint 2](./docs/SPRINT_2.md)
- [Checklist Finale](./CHECKLIST.md)

## 🔄 Gestion de Projet

- **Méthodologie** : Agile avec 2 sprints de 2 semaines
- **Projet Universitaire** : ESTIN - Génie Logiciel 2026/2027
- **Score actuel** : 73/100 points
  - ✅ MVP: 30/30
  - ✅ Contraintes métier: 20/20
  - ✅ API externe: 10/10
  - ✅ Tests: 10/10
  - ⏳ UML: 0/15 (à créer)
  - ⏳ Déploiement: 0/10 (en cours)
  - ⏳ Documentation: 3/5 (à compléter)

**Rapports:**
- [Sprint 1](./docs/SPRINT_1.md) - Setup et architecture
- [Sprint 2](./docs/SPRINT_2.md) - Implémentation MVP

## 📡 API Reference

### Authentication
- `POST /api/v1/auth/register` - Inscription
- `POST /api/v1/auth/login` - Connexion (retourne JWT)

### Rooms
- `GET /api/v1/rooms` - Liste des salles
- `GET /api/v1/rooms/{id}` - Détails d'une salle
- `POST /api/v1/rooms` - Créer salle (gestionnaire)
- `PATCH /api/v1/rooms/{id}` - Modifier salle (gestionnaire)
- `DELETE /api/v1/rooms/{id}` - Supprimer salle (gestionnaire)

### Reservations
- `POST /api/v1/reservations` - Créer réservation
- `GET /api/v1/reservations/my-reservations` - Mes réservations
- `POST /api/v1/reservations/price-preview` - Prévisualiser le prix
- `POST /api/v1/reservations/check-availability` - Vérifier disponibilité
- `PATCH /api/v1/reservations/{id}/status` - Changer statut
- `DELETE /api/v1/reservations/{id}` - Annuler

### Holidays
- `GET /api/v1/holidays?year=2026` - Liste des jours fériés
- `POST /api/v1/holidays/sync` - Synchroniser (gestionnaire)

**Documentation interactive:** `/docs` (Swagger UI)

## 🧪 Tests

### Backend (11 tests)
```bash
cd backend

# Exécuter tous les tests
pytest tests/ -v

# Avec rapport de couverture
pytest tests/ -v --cov=app --cov-report=html

# Tests unitaires uniquement (8 tests)
pytest tests/test_pricing.py -v

# Tests d'intégration uniquement (3 tests)
pytest tests/test_integration_reservation.py -v
```

**Tests inclus:**
- ✅ 8 tests unitaires (pricing service)
- ✅ 3 tests d'intégration (reservation avec anti-overlap)

### Frontend
```bash
cd frontend
npm run test
```

## 🎯 Fonctionnalités Principales

### MVP (100% Complété)
- ✅ Authentification JWT (Étudiant / Gestionnaire)
- ✅ CRUD complet des salles (4 types: réunion, bureau privé, coworking, formation)
- ✅ Recherche de disponibilité par date/heure
- ✅ Réservation avec calcul de prix dynamique
- ✅ Annulation et gestion des statuts
- ✅ Vérification de quota (2 réservations max)

### Contraintes Métier (Obligatoires PDF)
- ✅ **Anti-chevauchement atomique** : Contrainte PostgreSQL `EXCLUDE USING gist` 
  - Race-condition free (sans conditions de course)
  - Garantie au niveau base de données
  
- ✅ **Tarification dynamique** :
  - `-30%` heures creuses (08h00-11h00)
  - `-30%` email universitaire (@univ-*.*)
  - `+20%` week-end (samedi/dimanche)
  - `+20%` jours fériés
  - Combinaison possible des réductions
  
- ✅ **Quota utilisateur** : Maximum 2 réservations actives simultanées

### Intégration API Externe (Obligatoire PDF)
- ✅ Import jours fériés algériens via **Nager.Date API**
- ✅ Fallback fichier JSON local (12 jours fériés 2026)
- ✅ Synchronisation automatique par gestionnaire
- ✅ Application automatique des surcharges tarifaires

## 📄 Licence

Projet académique - ESTIN 2026/2027
