# Guide de Déploiement - DZ-Cowork

Ce guide explique comment déployer l'application DZ-Cowork en utilisant des plateformes 100% gratuites (sans carte bancaire).

---

## 📋 Architecture de Déploiement

```
┌─────────────┐      HTTPS/REST      ┌──────────────┐
│   Browser   │ ───────────────────> │   Vercel     │
│   Client    │                       │  (Frontend)  │
└─────────────┘                       └──────────────┘
                                             │
                                             │ HTTPS/REST
                                             ▼
                                      ┌──────────────┐
                                      │    Render    │
                                      │  (Backend)   │
                                      └──────────────┘
                                             │
                                             │ TLS/PostgreSQL
                                             ▼
                                      ┌──────────────┐
                                      │  Neon.tech   │
                                      │ (PostgreSQL) │
                                      └──────────────┘
```

---

## 1️⃣ Base de Données PostgreSQL - Neon.tech

### Étape 1 : Créer un compte
1. Aller sur [neon.tech](https://neon.tech)
2. S'inscrire avec GitHub (gratuit, pas de carte bancaire)

### Étape 2 : Créer un projet
1. Cliquer sur "New Project"
2. Nom : `dz-cowork`
3. Région : Sélectionner la plus proche (Frankfurt pour l'Algérie)
4. PostgreSQL version : 15 ou 16

### Étape 3 : Récupérer l'URL de connexion
1. Dans le dashboard, copier la **Connection String**
2. Format : `postgresql://user:password@ep-xxx.region.neon.tech/dbname?sslmode=require`
3. **Conserver cette URL** pour le backend

### Note importante
- **3 Go** de stockage gratuit
- Connexions simultanées limitées à **5** (configurer le pool SQLAlchemy en conséquence)
- **Persistant** (contrairement à Render Free PostgreSQL qui expire après 30 jours)

---

## 2️⃣ Backend API - Render

### Étape 1 : Créer un compte
1. Aller sur [render.com](https://render.com)
2. S'inscrire avec GitHub

### Étape 2 : Créer un Web Service
1. Dashboard → "New" → "Web Service"
2. Connecter votre dépôt GitHub `dz-cowork`
3. Configuration :
   - **Name** : `dz-cowork-api`
   - **Region** : Frankfurt (le plus proche)
   - **Branch** : `main`
   - **Root Directory** : `backend`
   - **Runtime** : `Python 3`
   - **Build Command** :
     ```bash
     pip install -r requirements.txt && alembic upgrade head
     ```
   - **Start Command** :
     ```bash
     uvicorn app.main:app --host 0.0.0.0 --port $PORT
     ```
   - **Plan** : Free

### Étape 3 : Variables d'environnement
Ajouter les variables suivantes dans "Environment" :

```env
DATABASE_URL=postgresql://user:password@ep-xxx.neon.tech/dbname?sslmode=require
SECRET_KEY=GENERER_UNE_CLE_SECRETE_FORTE_ICI
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30
API_V1_PREFIX=/api/v1
PROJECT_NAME=DZ-Cowork API
DEBUG=False
HOLIDAYS_API_URL=https://date.nager.at/api/v3
FRONTEND_URL=https://VOTRE-APP.vercel.app
```

**Générer SECRET_KEY** (en local) :
```bash
python -c "import secrets; print(secrets.token_urlsafe(32))"
```

### Étape 4 : Déploiement
1. Cliquer sur "Create Web Service"
2. Render va :
   - Cloner le repo
   - Installer les dépendances
   - Exécuter les migrations Alembic
   - Lancer l'API
3. URL disponible : `https://dz-cowork-api.onrender.com`

### Note importante : Cold Start
- Le service **s'endort** après 15 minutes d'inactivité
- Premier appel après réveil : **~30-50 secondes**
- Solution implémentée : route `/health` + message frontend

---

## 3️⃣ Frontend - Vercel

### Étape 1 : Créer un compte
1. Aller sur [vercel.com](https://vercel.com)
2. S'inscrire avec GitHub

### Étape 2 : Importer le projet
1. Dashboard → "Add New..." → "Project"
2. Importer `dz-cowork` depuis GitHub
3. Configuration :
   - **Framework Preset** : Vite
   - **Root Directory** : `frontend`
   - **Build Command** : `npm run build`
   - **Output Directory** : `dist`

### Étape 3 : Variables d'environnement
Ajouter dans "Environment Variables" :

```env
VITE_API_BASE_URL=https://dz-cowork-api.onrender.com/api/v1
VITE_APP_NAME=DZ-Cowork
VITE_APP_VERSION=1.0.0
```

### Étape 4 : Déploiement
1. Cliquer sur "Deploy"
2. Vercel va :
   - Installer `npm install`
   - Builder avec Vite
   - Déployer sur CDN mondial
3. URL disponible : `https://dz-cowork-xxx.vercel.app`
4. (Optionnel) Configurer un domaine personnalisé gratuit

---

## 4️⃣ CI/CD - GitHub Actions

### Configuration automatique
Le pipeline `.github/workflows/ci.yml` est déjà configuré et s'exécute automatiquement sur :
- Chaque **push** sur `main` ou `develop`
- Chaque **Pull Request** vers ces branches

### Étapes du pipeline
1. **Backend** :
   - Linting (Black, Ruff)
   - Tests (pytest)
2. **Frontend** :
   - Linting (ESLint)
   - Build (Vite)

### Vérifier le statut
- Badge dans le README : `[![CI Pipeline](https://github.com/USER/REPO/actions/workflows/ci.yml/badge.svg)]`
- Onglet "Actions" sur GitHub

---

## 5️⃣ Initialisation des Données

### Exécuter le script de seeding
Une fois le backend déployé :

#### Option A : Via commande locale
```bash
# Depuis votre machine, avec DATABASE_URL de Neon
cd backend
export DATABASE_URL="postgresql://..."
python scripts/seed.py
```

#### Option B : Via Shell Render
1. Render Dashboard → Votre service → "Shell"
2. Exécuter :
   ```bash
   python scripts/seed.py
   ```

Le script va :
- Créer les utilisateurs de test (gestionnaire, étudiant)
- Créer des salles exemples
- Importer les jours fériés 2026 depuis Nager.Date API

---

## 6️⃣ Monitoring et Maintenance

### Logs Backend
- Render Dashboard → "Logs" (temps réel)
- Recherche par mot-clé, filtre par niveau (ERROR, WARNING, INFO)

### Logs Frontend
- Vercel Dashboard → Projet → "Deployments" → Logs
- Logs de build et de runtime (serverless functions si ajoutées)

### Mise à jour
**Déploiement automatique** :
- Chaque push sur `main` déclenche :
  - GitHub Actions (tests)
  - Render redéploie le backend
  - Vercel redéploie le frontend

---

## 🔒 Checklist de Sécurité Pré-Production

- [ ] `SECRET_KEY` unique et fort (32+ caractères)
- [ ] `DEBUG=False` en production
- [ ] CORS configuré avec l'URL exacte du frontend
- [ ] Variables d'environnement **jamais** committées dans Git
- [ ] Migrations Alembic testées en local avant déploiement
- [ ] Comptes de démo avec mots de passe forts (changez `demo123`)
- [ ] Rate limiting activé (optionnel : slowapi pour FastAPI)

---

## 📊 Limites des Plans Gratuits

| Plateforme | Limite Gratuite | Impact |
|------------|-----------------|--------|
| **Neon** | 3 Go, 5 connexions | Suffisant pour projet académique |
| **Render** | 750h/mois, 512 Mo RAM | Cold start après 15 min inactivité |
| **Vercel** | 100 Go bandwidth | Largement suffisant |
| **GitHub Actions** | 2000 min/mois | ~40 builds/mois |

---

## 🆘 Troubleshooting

### Problème : "Application Error" sur Render
- **Cause** : Build ou démarrage échoué
- **Solution** : Vérifier les logs Render, contrôler les migrations Alembic

### Problème : CORS Error dans le navigateur
- **Cause** : URL frontend pas dans `CORS_ORIGINS`
- **Solution** : Ajouter l'URL Vercel dans `FRONTEND_URL` (variable Render)

### Problème : Database Connection Error
- **Cause** : URL Neon incorrecte ou pool saturé
- **Solution** : Vérifier `DATABASE_URL`, réduire `pool_size=3` dans SQLAlchemy

### Problème : Cold Start très long (> 1 minute)
- **Cause** : Migrations Alembic longues au démarrage
- **Solution** : Exécuter migrations une fois manuellement, puis retirer de la Build Command

---

## ✅ Vérification Post-Déploiement

```bash
# Tester l'API
curl https://dz-cowork-api.onrender.com/health

# Tester le frontend
curl https://dz-cowork-xxx.vercel.app

# Tester la documentation API
# Ouvrir dans le navigateur :
https://dz-cowork-api.onrender.com/docs
```

---

**Auteurs** : Équipe DZ-Cowork  
**Dernière mise à jour** : Janvier 2026
