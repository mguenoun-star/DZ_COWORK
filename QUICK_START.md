# 🚀 Quick Start Guide - DZ-Cowork

Guide de démarrage rapide pour finaliser et tester le projet.

---

## 📋 Prérequis

- Python 3.10+ installé
- Node.js 18+ installé
- Compte Supabase configuré
- Git configuré

---

## 1️⃣ Configuration Backend

### Étape 1: Installer les dépendances Python

```bash
cd backend
pip install -r requirements.txt
```

### Étape 2: Configurer les variables d'environnement

Ouvrir `backend/.env` et remplacer `[YOUR-PASSWORD]` par le vrai mot de passe Supabase:

```env
DATABASE_URL=postgresql://postgres:VOTRE_MOT_DE_PASSE@db.pfcxybaxhwqcpkjrqxbf.supabase.co:5432/postgres
SUPABASE_URL=https://pfcxybaxhwqcpkjrqxbf.supabase.co
SUPABASE_ANON_KEY=sb_publishable_hVZQ94Clc6AGrdvz-iCT-Q_VSq4kQMt
SECRET_KEY=your-secret-key-change-in-production
```

### Étape 3: Appliquer les migrations

```bash
# Vérifier l'état des migrations
alembic current

# Appliquer toutes les migrations
alembic upgrade head

# Vérifier que l'anti-overlap constraint est créé
alembic history
```

### Étape 4: Peupler la base de données

```bash
python seed.py
```

Cela va créer:
- 5 utilisateurs de test
- 6 salles
- 12 jours fériés algériens 2026

### Étape 5: Lancer le serveur backend

```bash
uvicorn app.main:app --reload --port 8000
```

Ouvrir: http://localhost:8000/docs (Swagger UI)

---

## 2️⃣ Configuration Frontend

### Étape 1: Installer les dépendances npm

```bash
cd frontend
npm install
```

### Étape 2: Vérifier les variables d'environnement

Le fichier `frontend/.env` doit contenir:

```env
VITE_API_BASE_URL=http://localhost:8000/api/v1
VITE_SUPABASE_URL=https://pfcxybaxhwqcpkjrqxbf.supabase.co
VITE_SUPABASE_ANON_KEY=sb_publishable_hVZQ94Clc6AGrdvz-iCT-Q_VSq4kQMt
```

### Étape 3: Lancer le serveur frontend

```bash
npm run dev
```

Ouvrir: http://localhost:5173

---

## 3️⃣ Exécuter les Tests

### Tests Backend

```bash
cd backend

# Exécuter tous les tests
pytest tests/ -v

# Avec couverture
pytest tests/ -v --cov=app --cov-report=html

# Tests spécifiques
pytest tests/test_pricing.py -v
pytest tests/test_integration_reservation.py -v
```

Résultats attendus:
- ✅ 8 tests unitaires (pricing)
- ✅ 3 tests d'intégration (reservation)
- ✅ Couverture > 80%

### Tests Frontend (si configurés)

```bash
cd frontend
npm run test
```

---

## 4️⃣ Tester l'API manuellement

### Avec curl (Windows PowerShell)

```powershell
# 1. Inscription
$registerResponse = Invoke-RestMethod -Uri "http://localhost:8000/api/v1/auth/register" -Method Post -ContentType "application/json" -Body '{
  "email": "test@example.com",
  "full_name": "Test User",
  "password": "test12345",
  "role": "ETUDIANT"
}'
$token = $registerResponse.access_token

# 2. Connexion
$loginResponse = Invoke-RestMethod -Uri "http://localhost:8000/api/v1/auth/login" -Method Post -ContentType "application/json" -Body '{
  "email": "student@univ-alger.dz",
  "password": "student123"
}'
$token = $loginResponse.access_token

# 3. Lister les salles
Invoke-RestMethod -Uri "http://localhost:8000/api/v1/rooms" -Method Get

# 4. Prévisualiser le prix
Invoke-RestMethod -Uri "http://localhost:8000/api/v1/reservations/price-preview" -Method Post -ContentType "application/json" -Headers @{Authorization="Bearer $token"} -Body '{
  "room_id": 1,
  "start_time": "2026-01-15T10:00:00",
  "end_time": "2026-01-15T12:00:00"
}'

# 5. Créer une réservation
Invoke-RestMethod -Uri "http://localhost:8000/api/v1/reservations" -Method Post -ContentType "application/json" -Headers @{Authorization="Bearer $token"} -Body '{
  "room_id": 1,
  "start_time": "2026-01-15T10:00:00",
  "end_time": "2026-01-15T12:00:00"
}'

# 6. Mes réservations
Invoke-RestMethod -Uri "http://localhost:8000/api/v1/reservations/my-reservations" -Method Get -Headers @{Authorization="Bearer $token"}

# 7. Lister les jours fériés
Invoke-RestMethod -Uri "http://localhost:8000/api/v1/holidays?year=2026" -Method Get
```

### Avec Swagger UI (recommandé)

1. Ouvrir http://localhost:8000/docs
2. Cliquer sur "Authorize" en haut à droite
3. Utiliser les endpoints avec l'interface graphique

---

## 5️⃣ Vérifier les Contraintes Métier

### Anti-overlap Constraint

```bash
# Dans psql ou Supabase SQL Editor
SELECT 
  c.conname AS constraint_name,
  pg_get_constraintdef(c.oid) AS constraint_definition
FROM pg_constraint c
JOIN pg_class t ON c.conrelid = t.oid
WHERE t.relname = 'reservations' AND c.contype = 'x';
```

Devrait afficher: `EXCLUDE USING gist (room_id WITH =, tsrange(start_time, end_time) WITH &&)`

### Dynamic Pricing

Créer des réservations et vérifier:
- ✅ Off-peak (08:00-11:00): -30%
- ✅ University email (@univ-*.*): -30%
- ✅ Weekend (Sat/Sun): +20%
- ✅ Holiday: +20%

### Quota (2 max)

Essayer de créer 3 réservations avec le même utilisateur:
- ✅ 1ère réservation: succès
- ✅ 2ème réservation: succès
- ❌ 3ème réservation: erreur 400 "Vous avez déjà 2 réservations actives"

---

## 6️⃣ Déploiement

### Backend sur Render

1. Aller sur https://render.com
2. New > Web Service
3. Connecter le repo GitHub `dz_cowwork`
4. Configurer:
   - **Name:** `dz-cowork-api`
   - **Root Directory:** `backend`
   - **Build Command:** `pip install -r requirements.txt`
   - **Start Command:** `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
   - **Environment Variables:**
     ```
     DATABASE_URL=postgresql://...
     SUPABASE_URL=https://...
     SUPABASE_ANON_KEY=sb_publishable_...
     SECRET_KEY=generate-secure-key-here
     ```
5. Deploy

### Frontend sur Vercel

1. Aller sur https://vercel.com
2. New Project > Import `dz_cowwork` repo
3. Configurer:
   - **Framework Preset:** Vite
   - **Root Directory:** `frontend`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
   - **Environment Variables:**
     ```
     VITE_API_BASE_URL=https://dz-cowork-api.onrender.com/api/v1
     VITE_SUPABASE_URL=https://...
     VITE_SUPABASE_ANON_KEY=sb_publishable_...
     ```
4. Deploy

---

## 7️⃣ Comptes de Test

Après avoir exécuté `seed.py`:

| Email | Password | Role | Réductions |
|-------|----------|------|-----------|
| manager@dzcowork.dz | manager123 | Gestionnaire | Aucune |
| student@univ-alger.dz | student123 | Étudiant | -30% (email universitaire) |
| yacine@univ-alger.dz | student123 | Étudiant | -30% (email universitaire) |
| wail@univ-alger.dz | student123 | Étudiant | -30% (email universitaire) |
| user@gmail.com | user123 | Étudiant | Aucune |

---

## 🐛 Dépannage

### Erreur: "relation 'reservations' does not exist"
```bash
cd backend
alembic upgrade head
```

### Erreur: "extension btree_gist does not exist"
Le migration devrait créer l'extension automatiquement. Sinon:
```sql
CREATE EXTENSION IF NOT EXISTS btree_gist;
```

### Erreur: "No module named 'app'"
```bash
# S'assurer d'être dans le dossier backend
cd backend
# Réinstaller les dépendances
pip install -r requirements.txt
```

### Tests échouent en SQLite
C'est normal. Les tests d'intégration simulent le comportement PostgreSQL.
Pour tester avec PostgreSQL:
```python
# Dans test_integration_reservation.py
TEST_DATABASE_URL = "postgresql://postgres:password@localhost:5432/test_db"
```

---

## 📚 Documentation

- **API Docs:** http://localhost:8000/docs (Swagger UI)
- **ReDoc:** http://localhost:8000/redoc
- **Architecture:** docs/ADR.md
- **Deployment:** docs/DEPLOYMENT.md
- **Status:** STATUS_MVP.md

---

## ✅ Checklist Finale

Avant de soumettre le projet:

- [ ] Migrations appliquées sur Supabase
- [ ] Base de données peuplée (seed.py)
- [ ] Tests passent (8 unit + 3 integration)
- [ ] Backend déployé sur Render
- [ ] Frontend déployé sur Vercel
- [ ] UML diagrams créés (6 diagrammes)
- [ ] Documentation complète
- [ ] README.md mis à jour avec URLs de déploiement
- [ ] SPRINT_1.md et SPRINT_2.md remplis

---

## 🎯 Estimation Temps

| Tâche | Temps |
|-------|-------|
| Configuration backend | 10 min |
| Configuration frontend | 5 min |
| Tests | 5 min |
| UML diagrams | 90 min |
| Déploiement | 35 min |
| Documentation | 30 min |
| **TOTAL** | **~3 heures** |

Bon courage! 🚀
