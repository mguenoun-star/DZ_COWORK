# 🔗 Configuration Supabase pour DZ-Cowork

## ✅ Informations Supabase Détectées

```
📍 URL API REST: https://pfcxybaxhwqcpkjrqxbf.supabase.co/rest/v1/
🔑 API Key (anon): sb_publishable_hVZQ94Clc6AGrdvz-iCT-Q_VSq4kQMt
🗄️ Database URL: postgresql://postgres:[PASSWORD]@db.pfcxybaxhwqcpkjrqxbf.supabase.co:5432/postgres
```

---

## 🔧 Étape 1 : Récupérer Votre Mot de Passe Database

### Via Supabase Dashboard

1. **Aller sur** : https://supabase.com/dashboard

2. **Ouvrir votre projet** : `pfcxybaxhwqcpkjrqxbf`

3. **Aller dans** : Settings → Database

4. **Section "Connection String"** :
   - Choisir **"URI"**
   - Copier la chaîne complète qui ressemble à :
     ```
     postgresql://postgres:MOT_DE_PASSE_ICI@db.pfcxybaxhwqcpkjrqxbf.supabase.co:5432/postgres
     ```

5. **Ou créer un nouveau mot de passe** :
   - Aller dans **Settings → Database**
   - Section **"Reset database password"**
   - Générer un nouveau mot de passe
   - **⚠️ IMPORTANT** : Copiez-le immédiatement !

---

## 📝 Étape 2 : Configurer backend/.env

### Ouvrir le fichier `backend/.env` et remplacer `[YOUR-PASSWORD]` :

```bash
# Remplacer [YOUR-PASSWORD] par votre vrai mot de passe
DATABASE_URL=postgresql://postgres:VOTRE_MOT_DE_PASSE_ICI@db.pfcxybaxhwqcpkjrqxbf.supabase.co:5432/postgres
```

### Exemple complet de `backend/.env` :

```env
# Database Configuration (Supabase PostgreSQL)
DATABASE_URL=postgresql://postgres:ton_mot_de_passe_supabase@db.pfcxybaxhwqcpkjrqxbf.supabase.co:5432/postgres

# Supabase Configuration
SUPABASE_URL=https://pfcxybaxhwqcpkjrqxbf.supabase.co
SUPABASE_ANON_KEY=sb_publishable_hVZQ94Clc6AGrdvz-iCT-Q_VSq4kQMt

# JWT Configuration
SECRET_KEY=dz-cowork-secret-key-production-2026
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30

# API Configuration
API_V1_PREFIX=/api/v1
PROJECT_NAME=DZ-Cowork API
DEBUG=True

# External API Configuration
HOLIDAYS_API_URL=https://date.nager.at/api/v3

# CORS Configuration
FRONTEND_URL=http://localhost:5173
```

---

## 🗄️ Étape 3 : Créer les Tables dans Supabase

### Option A : Avec Alembic (Recommandé)

```bash
# 1. Installer les dépendances
cd backend
pip install -r requirements.txt

# 2. Créer une migration initiale
alembic revision --autogenerate -m "initial schema"

# 3. Appliquer les migrations
alembic upgrade head
```

### Option B : SQL Direct dans Supabase

1. Aller sur **Supabase Dashboard → SQL Editor**

2. Exécuter ce SQL pour créer les tables de base :

```sql
-- Extension pour anti-chevauchement des réservations
CREATE EXTENSION IF NOT EXISTS btree_gist;

-- Table Users
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    hashed_password VARCHAR(255) NOT NULL,
    full_name VARCHAR(255),
    role VARCHAR(50) DEFAULT 'ETUDIANT',
    is_active BOOLEAN DEFAULT TRUE,
    is_university_email BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Table Salles
CREATE TABLE IF NOT EXISTS salles (
    id SERIAL PRIMARY KEY,
    nom VARCHAR(255) NOT NULL,
    capacite INTEGER NOT NULL,
    equipements TEXT[],
    tarif_base DECIMAL(10, 2) NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Table Reservations
CREATE TABLE IF NOT EXISTS reservations (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    salle_id INTEGER REFERENCES salles(id) ON DELETE CASCADE,
    date_debut TIMESTAMP NOT NULL,
    date_fin TIMESTAMP NOT NULL,
    tarif_applique DECIMAL(10, 2) NOT NULL,
    statut VARCHAR(50) DEFAULT 'CONFIRMEE',
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    
    -- Contrainte anti-chevauchement
    CONSTRAINT no_overlap_reservations EXCLUDE USING gist (
        salle_id WITH =,
        tsrange(date_debut, date_fin) WITH &&
    ) WHERE (statut != 'ANNULEE')
);

-- Table Jours Fériés
CREATE TABLE IF NOT EXISTS jours_feries (
    id SERIAL PRIMARY KEY,
    date DATE UNIQUE NOT NULL,
    libelle VARCHAR(255) NOT NULL,
    pays VARCHAR(10) DEFAULT 'DZ',
    created_at TIMESTAMP DEFAULT NOW()
);

-- Index pour les performances
CREATE INDEX IF NOT EXISTS idx_reservations_user ON reservations(user_id);
CREATE INDEX IF NOT EXISTS idx_reservations_salle ON reservations(salle_id);
CREATE INDEX IF NOT EXISTS idx_reservations_dates ON reservations(date_debut, date_fin);
CREATE INDEX IF NOT EXISTS idx_jours_feries_date ON jours_feries(date);

-- Données de test
INSERT INTO users (email, hashed_password, full_name, role, is_university_email)
VALUES 
    ('gestionnaire@dzcowork.dz', '$2b$12$dummy', 'Gestionnaire Test', 'GESTIONNAIRE', FALSE),
    ('etudiant@esi.dz', '$2b$12$dummy', 'Étudiant Test', 'ETUDIANT', TRUE)
ON CONFLICT (email) DO NOTHING;

INSERT INTO salles (nom, capacite, equipements, tarif_base)
VALUES 
    ('Salle A', 10, ARRAY['WiFi', 'Projecteur', 'Tableau'], 500.00),
    ('Salle B', 6, ARRAY['WiFi', 'Tableau'], 300.00),
    ('Box 1', 2, ARRAY['WiFi'], 150.00)
ON CONFLICT DO NOTHING;
```

---

## 🧪 Étape 4 : Tester la Connexion

### Test 1 : Connexion à la Base

```bash
cd backend
python -c "from app.database import engine; print('✅ Connexion réussie!'); engine.dispose()"
```

### Test 2 : Lancer le serveur FastAPI

```bash
cd backend
uvicorn app.main:app --reload
```

Ouvrir : http://localhost:8000
Vous devriez voir : `{"message": "Bienvenue sur l'API DZ-Cowork"}`

### Test 3 : Documentation API

Ouvrir : http://localhost:8000/docs
Vous devriez voir la documentation Swagger

---

## 🌐 Étape 5 : Configurer le Frontend

### Créer `frontend/.env` :

```env
# API Backend
VITE_API_BASE_URL=http://localhost:8000/api/v1

# Supabase (optionnel si vous voulez utiliser Supabase Auth côté frontend)
VITE_SUPABASE_URL=https://pfcxybaxhwqcpkjrqxbf.supabase.co
VITE_SUPABASE_ANON_KEY=sb_publishable_hVZQ94Clc6AGrdvz-iCT-Q_VSq4kQMt

# App
VITE_APP_NAME=DZ-Cowork
VITE_APP_VERSION=1.0.0
```

### Lancer le frontend :

```bash
cd frontend
npm install
npm run dev
```

Ouvrir : http://localhost:5173

---

## 🚀 Étape 6 : Déployer sur Render avec Supabase

### Variables d'environnement Render :

Quand vous déployez sur Render, ajouter ces variables :

```
DATABASE_URL=postgresql://postgres:VOTRE_MOT_DE_PASSE@db.pfcxybaxhwqcpkjrqxbf.supabase.co:5432/postgres
SUPABASE_URL=https://pfcxybaxhwqcpkjrqxbf.supabase.co
SUPABASE_ANON_KEY=sb_publishable_hVZQ94Clc6AGrdvz-iCT-Q_VSq4kQMt
SECRET_KEY=GENERER_UNE_CLE_FORTE_POUR_PRODUCTION
FRONTEND_URL=https://votre-app.vercel.app
DEBUG=False
```

---

## 🔐 Sécurité : Récupérer la Service Role Key (Optionnel)

Pour des opérations admin avancées :

1. **Supabase Dashboard** → **Settings** → **API**
2. Copier la **service_role key** (commençant par `eyJhbG...`)
3. ⚠️ **Ne JAMAIS exposer cette clé côté frontend !**
4. L'utiliser uniquement côté backend

```env
SUPABASE_SERVICE_ROLE_KEY=eyJhbG...
```

---

## ✅ Vérification Finale

```bash
# Backend
✅ backend/.env existe avec le bon DATABASE_URL
✅ Tables créées dans Supabase
✅ uvicorn app.main:app --reload fonctionne
✅ http://localhost:8000/docs accessible

# Frontend
✅ frontend/.env existe
✅ npm run dev fonctionne
✅ http://localhost:5173 accessible
```

---

## 🆘 Troubleshooting

### ❌ "password authentication failed"
**Problème** : Mot de passe incorrect dans DATABASE_URL

**Solution** : Vérifier le mot de passe dans Supabase Dashboard → Settings → Database

### ❌ "connection refused"
**Problème** : URL de connexion incorrecte

**Solution** : Vérifier que l'URL est bien `db.pfcxybaxhwqcpkjrqxbf.supabase.co`

### ❌ "permission denied for schema public"
**Problème** : Droits insuffisants

**Solution** : Utiliser le mot de passe du role `postgres` (database password)

### ❌ "extension btree_gist does not exist"
**Problème** : Extension non activée

**Solution** : 
```sql
CREATE EXTENSION IF NOT EXISTS btree_gist;
```

---

## 📚 Ressources

- **Supabase Dashboard** : https://supabase.com/dashboard
- **Supabase Docs** : https://supabase.com/docs
- **Connection Pooling** : https://supabase.com/docs/guides/database/connecting-to-postgres#connection-pooler

---

**🎉 Votre projet DZ-Cowork est maintenant connecté à Supabase !**

Équipe : GUENOUN MASTIGAS, YACINE Boudrissa, KIHAL WAIL
