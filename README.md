# DZ-Cowork - Réservation de Salles de Travail & Espaces d'Étude

[![CI Pipeline](https://github.com/VOTRE-USERNAME/dz-cowork/actions/workflows/ci.yml/badge.svg)](https://github.com/VOTRE-USERNAME/dz-cowork/actions/workflows/ci.yml)

## 📋 Présentation

Plateforme permettant à des étudiants ou freelances de réserver des créneaux horaires dans des salles de coworking ou boxes de révision universitaires.

### 👥 Équipe
- **Membre 1** : GUENOUN MASTIGAS 
- **Membre 2** : YACINE Boudrissa
- **Membre 3** : KIHAL WAIL 

## 🚀 Application Déployée

- **Frontend** : [URL Vercel/Cloudflare/Firebase]
- **Backend API** : [URL Render]
- **API Documentation** : [URL]/docs

## 🔑 Comptes de Démonstration

### Gestionnaire
- Email : `gestionnaire@dzcowork.dz`
- Mot de passe : `demo123`

### Étudiant
- Email : `etudiant@dzcowork.dz`
- Mot de passe : `demo123`

## 🛠️ Technologies

### Backend
- **Framework** : FastAPI
- **Base de données** : PostgreSQL (Neon/Supabase)
- **ORM** : SQLAlchemy
- **Tests** : pytest

### Frontend
- **Framework** : React + Vite
- **UI** : Tailwind CSS
- **State Management** : Zustand
- **Routing** : React Router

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

# Activer l'environnement (Windows)
.venv\Scripts\activate

# Installer les dépendances
pip install -r requirements.txt

# Copier et configurer les variables d'environnement
cp .env.example .env
# Éditer .env avec vos valeurs

# Lancer les migrations
alembic upgrade head

# Lancer le serveur de développement
uvicorn app.main:app --reload
```

### Frontend

```bash
cd frontend

# Installer les dépendances
npm install

# Copier et configurer les variables d'environnement
cp .env.example .env
# Éditer .env avec vos valeurs

# Lancer le serveur de développement
npm run dev
```

## 📚 Documentation

- [Documentation Technique](./docs/)
- [Diagrammes UML](./docs/uml/)
- [Journal des Décisions d'Architecture](./docs/ADR.md)
- [Guide de Déploiement](./docs/DEPLOYMENT.md)

## 🔄 Gestion de Projet

- **Kanban** : [Lien GitHub Projects / Trello]
- **Sprints** : 2 sprints de 2 semaines
- [Rapport Sprint 1](./docs/SPRINT_1.md)
- [Rapport Sprint 2](./docs/SPRINT_2.md)

## 🧪 Tests

### Backend
```bash
cd backend
pytest --cov=app --cov-report=html
```

### Frontend
```bash
cd frontend
npm run test
```

## 🎯 Fonctionnalités Principales

### MVP
- ✅ Authentification (Étudiant / Gestionnaire)
- ✅ CRUD des salles (capacité, équipements)
- ✅ Recherche de disponibilité par date/heure
- ✅ Réservation et annulation de créneau

### Contraintes Métier
- **Anti-chevauchement atomique** : Vérification transactionnelle côté BDD
- **Tarification dynamique & Quota** : 
  - Tarif réduit -30% aux heures creuses (08h-11h)
  - Réduction pour email universitaire
  - Limite de 2 réservations actives par utilisateur

### Intégration Externe
- Import des jours fériés algériens (Nager.Date API)
- Application automatique des tarifs week-end/férié

## 📄 Licence

Projet académique - ESTIN 2026/2027
