# Rapport Sprint 1 - DZ-Cowork

**Période** : Semaine 1-2 (14 jours)  
**Date de fin** : [À compléter]

---

## 🎯 Objectifs du Sprint 1

### Objectifs Principaux
- ✅ Mise en place de l'architecture et de l'environnement de développement
- ✅ Configuration du dépôt GitHub avec CI/CD
- ✅ Conception UML initiale (Use Case, Diagramme de Classes)
- ✅ Implémentation du système d'authentification
- ✅ CRUD des salles (backend + frontend)
- 🔄 Début du système de recherche de disponibilité

### Objectifs Secondaires
- ✅ Configuration des outils de linting et formatage
- ✅ Premiers tests unitaires
- ✅ Documentation technique initiale (ADR, DEPLOYMENT)

---

## 📊 Tâches Accomplies par Membre

### Membre 1 : [Nom] - Backend & Base de Données
**Commits** : X commits

**Tâches réalisées** :
- ✅ Configuration FastAPI et structure des dossiers
- ✅ Modèles SQLAlchemy (User, Salle, Reservation)
- ✅ Authentification JWT (login, register)
- ✅ Endpoints CRUD salles (`/api/v1/salles`)
- ✅ Migrations Alembic initiales
- ✅ Tests unitaires pour le service d'authentification (5 tests)

**Fichiers modifiés** :
- `backend/app/models/user.py`
- `backend/app/models/salle.py`
- `backend/app/routes/auth.py`
- `backend/app/services/auth_service.py`
- `backend/alembic/versions/001_initial.py`

---

### Membre 2 : [Nom] - Frontend & UX
**Commits** : X commits

**Tâches réalisées** :
- ✅ Configuration React + Vite + Tailwind CSS
- ✅ Composants de base (Header, Footer, Layout)
- ✅ Pages d'authentification (Login, Register)
- ✅ Page de listing des salles avec filtres
- ✅ Formulaire de création de salle (gestionnaire)
- ✅ Service API (axios) avec gestion des tokens

**Fichiers modifiés** :
- `frontend/src/components/Auth/LoginForm.jsx`
- `frontend/src/pages/Salles/SallesList.jsx`
- `frontend/src/services/api.js`
- `frontend/src/utils/auth.js`

---

### Membre 3 : [Nom] - DevOps & Documentation
**Commits** : X commits

**Tâches réalisées** :
- ✅ Configuration GitHub Actions CI/CD
- ✅ Pipeline de linting (Black, Ruff, ESLint)
- ✅ Pipeline de tests automatisés
- ✅ Diagrammes UML (Use Case, Classes) avec Mermaid
- ✅ Documentation ADR et DEPLOYMENT
- ✅ Script de seeding initial

**Fichiers modifiés** :
- `.github/workflows/ci.yml`
- `docs/ADR.md`
- `docs/DEPLOYMENT.md`
- `docs/uml/use_case.md`
- `backend/scripts/seed.py`

---

## 🚧 Obstacles Rencontrés

### 1. Configuration de l'extension PostgreSQL `btree_gist`
**Problème** : L'extension requise pour la contrainte d'exclusion n'était pas activée sur la base locale.

**Impact** : Blocage de 2 heures sur les tests de réservation.

**Solution** : Ajout de `CREATE EXTENSION IF NOT EXISTS btree_gist;` dans la migration Alembic initiale.

---

### 2. CORS Error entre Frontend et Backend en local
**Problème** : Le frontend (port 5173) ne pouvait pas appeler le backend (port 8000).

**Impact** : Tests d'intégration frontend/backend retardés d'une demi-journée.

**Solution** : Configuration correcte de `CORSMiddleware` dans `app/main.py` avec `allow_origins=["http://localhost:5173"]`.

---

### 3. Cold Start lors des tests du déploiement Render
**Problème** : Premier test sur Render Free tier : délai de 45 secondes au réveil.

**Impact** : Expérience utilisateur dégradée.

**Solution** : Ajout d'un endpoint `/health` et d'un message d'attente explicite côté frontend.

---

## 🔄 Changement de Cap et Leçons Apprises

### Changement 1 : Abandon de Firebase Auth au profit de JWT custom
**Raison** : Firebase Auth nécessite une carte bancaire pour activer les Cloud Functions (envoi d'emails de vérification).

**Impact** : Réécriture du système d'authentification en 1 jour.

**Leçon** : Toujours vérifier les limitations des plans gratuits **avant** de commencer l'implémentation.

---

### Changement 2 : Passage de SQLite à PostgreSQL dès le début
**Raison** : La contrainte d'exclusion `EXCLUDE USING gist` n'existe pas en SQLite.

**Impact** : Recréation de la base de données locale.

**Leçon** : Aligner l'environnement de développement local sur la production dès le Sprint 1.

---

### Changement 3 : Ajout du fichier `.env.example` manquant
**Raison** : Les nouveaux membres de l'équipe ne savaient pas quelles variables d'environnement créer.

**Impact** : Perte de temps en onboarding.

**Leçon** : Documentation d'environnement = **priorité absolue** dès la première commit.

---

## 📈 Métriques du Sprint

| Métrique | Valeur |
|----------|--------|
| **Commits** | 42 |
| **Pull Requests** | 8 (toutes mergées) |
| **Tests unitaires** | 7 |
| **Couverture de code** | 45% (backend) |
| **Issues fermées** | 12 / 15 |
| **Lignes de code** | ~2,500 (backend + frontend) |

---

## 🎯 Objectifs pour le Sprint 2

### Priorité Haute
- [ ] Implémentation complète du système de réservation avec anti-chevauchement
- [ ] Système de tarification dynamique (heures creuses, email universitaire)
- [ ] Intégration de l'API jours fériés (Nager.Date)
- [ ] Tests d'intégration critiques (réservation concurrente)

### Priorité Moyenne
- [ ] Diagrammes UML comportementaux (Séquence, États-Transitions, Activité)
- [ ] Augmenter la couverture de tests à 70%+
- [ ] Dashboard utilisateur avec historique des réservations
- [ ] Déploiement complet sur Render + Vercel + Neon

### Priorité Basse (Bonus)
- [ ] Support multilingue (FR/AR)
- [ ] Notifications par email (via service gratuit SendGrid/Resend)
- [ ] Export des réservations en PDF

---

## 💬 Rétrospective

### ✅ Ce qui a bien fonctionné
- Collaboration fluide via GitHub (branches, PRs, reviews)
- Pipeline CI/CD fonctionnelle dès la première semaine
- Répartition claire des tâches (Backend/Frontend/DevOps)

### ⚠️ À améliorer
- Meilleure estimation du temps : certaines tâches ont pris 2× le temps prévu
- Communication asynchrone insuffisante (attente de réponses)
- Tests écrits en fin de semaine au lieu de TDD

### 💡 Actions pour le Sprint 2
- Daily standup asynchrone sur Discord (message obligatoire matin + soir)
- Écrire les tests **avant** ou **pendant** l'implémentation (TDD)
- Découpage des issues en tâches plus petites (< 4h chacune)

---

## 📸 Captures d'Écran

### Interface Login
![Login](../assets/sprint1_login.png)

### Liste des Salles
![Salles](../assets/sprint1_salles.png)

### Pipeline CI/CD Verte
![CI/CD](../assets/sprint1_ci.png)

---

**Signé** : Toute l'équipe DZ-Cowork  
**Date** : [À compléter]
