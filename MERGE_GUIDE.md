# Guide de Merge - chore/setup-repo → main

## ✨ Option 1 : Via Pull Request (RECOMMANDÉ) 

### Pourquoi utiliser une Pull Request ?
- ✅ Permet la **revue de code** par les autres membres de l'équipe
- ✅ Crée un **historique** des changements discutés
- ✅ Permet d'ajouter des **commentaires** et des **suggestions**
- ✅ Les **tests CI/CD** s'exécutent automatiquement
- ✅ Bonne pratique professionnelle

### Étapes :

#### 1. Pousser la branche chore/setup-repo vers GitHub

```bash
# Vérifier que vous êtes sur la bonne branche
git branch

# Si pas sur chore/setup-repo, basculer dessus
git checkout chore/setup-repo

# Pousser la branche vers GitHub
git push -u origin chore/setup-repo
```

#### 2. Créer la Pull Request sur GitHub

1. Aller sur votre dépôt GitHub : https://github.com/VOTRE-USERNAME/dz-cowork

2. GitHub va détecter automatiquement le push et afficher un bouton jaune :
   **"Compare & pull request"** → Cliquer dessus

   OU aller dans l'onglet **"Pull requests"** → **"New pull request"**

3. Configurer la PR :
   - **Base** : `main` ← **Compare** : `chore/setup-repo`
   - **Titre** : `chore: Initial project structure and configuration`
   - **Description** : 
     ```markdown
     ## 📋 Description
     
     Mise en place de la structure initiale complète du projet DZ-Cowork.
     
     ## ✅ Changements inclus
     
     ### Backend
     - Structure FastAPI avec séparation models/routes/services/schemas
     - Configuration JWT et variables d'environnement
     - Requirements.txt avec toutes les dépendances
     - Configuration Black + Ruff pour le linting
     - Tests unitaires de base
     
     ### Frontend
     - Configuration React + Vite + Tailwind CSS
     - Structure composants/pages/services/utils
     - Configuration ESLint + Prettier
     - Page d'accueil de base
     
     ### CI/CD
     - Pipeline GitHub Actions complète
     - Linting backend (Black + Ruff)
     - Tests backend (pytest)
     - Linting frontend (ESLint)
     - Build frontend (Vite)
     
     ### Documentation
     - README.md professionnel
     - ADR (Journal des Décisions d'Architecture)
     - Guide de déploiement (DEPLOYMENT.md)
     - Templates rapports de sprint
     
     ### Configuration
     - .gitignore complet (.env, node_modules, .venv, __pycache__)
     - .env.example pour backend et frontend
     
     ## 🧪 Tests
     
     - [ ] `npm install` dans frontend/ réussi
     - [ ] `npm run build` dans frontend/ réussi
     - [ ] Pipeline CI/CD verte
     - [ ] Documentation relue
     
     ## 👥 Reviewers
     
     @membre1 @membre2 @membre3
     
     ## 📝 Checklist
     
     - [x] Code suit les conventions de linting
     - [x] .env.example à jour
     - [x] Documentation complète
     - [ ] Tests passent (à vérifier par CI)
     - [ ] Revue par au moins 1 membre
     ```

4. **Assigner des reviewers** (membres de l'équipe)

5. **Ajouter des labels** : `chore`, `sprint-1`, `documentation`

6. Cliquer sur **"Create pull request"**

#### 3. Attendre la revue et les validations

- Les membres de l'équipe vont **relire le code**
- Ils peuvent ajouter des **commentaires** ou des **suggestions**
- La **pipeline CI/CD** va s'exécuter automatiquement
- Répondre aux commentaires et faire des corrections si nécessaire

#### 4. Merger la Pull Request

Une fois approuvée par au moins 1 reviewer :

1. Cliquer sur le bouton vert **"Merge pull request"**
2. Choisir la méthode de merge :
   - **Create a merge commit** (recommandé) : Préserve tout l'historique
   - **Squash and merge** : Fusionne tous les commits en un seul
   - **Rebase and merge** : Réécrit l'historique de manière linéaire
3. Confirmer le merge
4. **Supprimer la branche** `chore/setup-repo` (optionnel mais recommandé)

#### 5. Mettre à jour votre dépôt local

```bash
# Basculer sur main
git checkout main

# Récupérer les dernières modifications
git pull origin main

# (Optionnel) Supprimer la branche locale
git branch -d chore/setup-repo
```

---

## ⚡ Option 2 : Merge Local Direct (Plus rapide mais moins recommandé)

### ⚠️ Attention
Cette méthode **ne permet pas la revue de code** et est déconseillée en équipe.
Utilisez-la seulement si vous êtes seul ou pour des changements mineurs.

### Étapes :

```bash
# 1. Basculer sur la branche main
git checkout main

# 2. Merger chore/setup-repo dans main
git merge chore/setup-repo

# 3. Résoudre les conflits s'il y en a (peu probable ici)
# Si des conflits apparaissent, les résoudre puis :
# git add .
# git commit -m "Resolve merge conflicts"

# 4. Pousser main vers GitHub
git push origin main

# 5. (Optionnel) Supprimer la branche locale
git branch -d chore/setup-repo

# 6. (Optionnel) Supprimer la branche remote
git push origin --delete chore/setup-repo
```

---

## 🎯 Workflow Recommandé pour les Futures Branches

Pour chaque nouvelle fonctionnalité :

```bash
# 1. Créer une branche depuis main à jour
git checkout main
git pull origin main
git checkout -b feat/nom-fonctionnalite

# 2. Travailler et commiter
git add .
git commit -m "feat: description"

# 3. Pousser et créer une PR
git push -u origin feat/nom-fonctionnalite
# Puis créer la PR sur GitHub

# 4. Après merge de la PR, mettre à jour main local
git checkout main
git pull origin main
git branch -d feat/nom-fonctionnalite
```

---

## 📌 Convention de Nommage des Branches

- `feat/nom-fonctionnalite` : Nouvelle fonctionnalité
- `fix/nom-bug` : Correction de bug
- `docs/nom-doc` : Documentation
- `chore/nom-tache` : Tâches techniques (config, outils)
- `test/nom-test` : Ajout de tests
- `refactor/nom` : Refactoring de code

---

## 🔍 Vérifier que tout est OK

Après le merge :

```bash
# Vérifier les branches
git branch -a

# Vérifier l'historique
git log --oneline --graph

# Vérifier que vous êtes sur main
git branch

# Vérifier qu'il n'y a pas de modifications en attente
git status
```

---

## ✅ Résumé : Quelle méthode choisir ?

| Critère | Pull Request | Merge Direct |
|---------|--------------|--------------|
| **Revue de code** | ✅ Oui | ❌ Non |
| **CI/CD automatique** | ✅ Oui | ⚠️ Manuel |
| **Historique propre** | ✅ Oui | ⚠️ Dépend |
| **Discussions** | ✅ Oui | ❌ Non |
| **Rapidité** | ⚠️ Moyen | ✅ Rapide |
| **Recommandé pour** | Équipe, production | Solo, tests |

**🌟 Recommandation** : **Utilisez toujours les Pull Requests** pour un projet en équipe !

---

**Auteurs** : Équipe DZ-Cowork  
**Date** : Janvier 2026
