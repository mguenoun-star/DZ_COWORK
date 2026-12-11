# Esquisses des Maquettes — DZ-Cowork (MVP)

Ce document présente les maquettes filaires (*wireframes*) des 5 écrans clés du MVP **DZ-Cowork** :
1. [Connexion](#1-connexion-login)
2. [Liste des salles](#2-liste-des-salles-salles)
3. [Recherche de disponibilité](#3-recherche-de-disponibilité-recherche)
4. [Confirmation de réservation](#4-confirmation-de-réservation-confirmation)
5. [Mes réservations](#5-mes-réservations-mes-réservations)

---

## Navigation Globale (Barre supérieure)

Présente sur toutes les pages authentifiées :

```text
+-----------------------------------------------------------------------------------+
| [DZ-Cowork]   Salles   Rechercher   Mes réservations (1/2)     [👤 Amine | Sortir] |
+-----------------------------------------------------------------------------------+
```
*(Si rôle = **Gestionnaire**, un bouton `+ Gérer les salles` / `+ Ajouter une salle` apparaît dans l'en-tête.)*

---

## 1. Connexion (`/login`)

Objectif : Permettre à un Étudiant ou un Gestionnaire de s'authentifier via JWT, avec un lien vers l'inscription et un rappel de l'avantage email universitaire.

```text
+-------------------------------------------------------------------+
|                           DZ-Cowork                               |
|         Réservation de Salles de Travail & Espaces d'Étude        |
+-------------------------------------------------------------------+
|                                                                   |
|                 +-------------------------------+                 |
|                 |       Connexion               |                 |
|                 |                               |                 |
|                 |  Email                        |                 |
|                 |  [ etudiant@esi.dz          ] |                 |
|                 |  💡 Email universitaire = -30% |                 |
|                 |                               |                 |
|                 |  Mot de passe                 |                 |
|                 |  [ ••••••••••••             ] |                 |
|                 |                               |                 |
|                 |  [      Se connecter       ]  |                 |
|                 |                               |                 |
|                 |  Pas encore de compte ?       |                 |
|                 |  [ Créer un compte Étudiant ] |                 |
|                 +-------------------------------+                 |
|                                                                   |
|  Comptes démo : etudiant@dzcowork.dz / gestionnaire@dzcowork.dz   |
+-------------------------------------------------------------------+
```

**Éléments clés :**
- Champs : `Email`, `Mot de passe`
- Feedback erreurs : identifiants invalides (`401`), message d'attente si réveil serveur (cold start)
- Lien vers `/register` (inscription avec détection automatique du domaine universitaire)

---

## 2. Liste des salles (`/salles`)

Objectif : Afficher toutes les salles et boxes de révision avec leurs caractéristiques. Les gestionnaires disposent des actions CRUD.

```text
+-----------------------------------------------------------------------------------+
| [DZ-Cowork]   [Salles*]   Rechercher   Mes réservations (1/2)  [👤 Amine | Sortir] |
+-----------------------------------------------------------------------------------+
|                                                                                   |
|  Nos Espaces de Travail                                  [ + Ajouter une salle ]* |
|  Filtres rapides : [ Toutes ] [ Boxes individuels ] [ Salles groupe ]             |
|                                                                                   |
|  +---------------------------+  +---------------------------+  +----------------+ |
|  | Box Révision A1           |  | Salle Cowork Atlas        |  | Salle Projet B | |
|  | [Disponible]              |  | [Disponible]              |  | [Maintenance]  | |
|  |                           |  |                           |  |                | |
|  | 👥 Capacité : 2 pers.     |  | 👥 Capacité : 8 pers.     |  | 👥 6 pers.     | |
|  | 🛠 Wi-Fi, Prises, Lampe   |  | 🛠 Wi-Fi, Projecteur,     |  | 🛠 Wi-Fi, TV,  | |
|  |                           |  |    Tableau blanc, Clim    |  |    Tableau     | |
|  | 💰 300 DA / heure         |  | 💰 800 DA / heure         |  | 💰 600 DA / h  | |
|  |                           |  |                           |  |                | |
|  | [ Voir disponibilités ]   |  | [ Voir disponibilités ]   |  | [ Indisponible]| |
|  | (Modifier | Supprimer)*   |  | (Modifier | Supprimer)*   |  | (Modif | Sup)* | |
|  +---------------------------+  +---------------------------+  +----------------+ |
|                                                                                   |
+-----------------------------------------------------------------------------------+
* Actions visibles uniquement pour le rôle GESTIONNAIRE.
```

**Éléments clés :**
- Carte par salle : nom, statut (`Disponible` / `Fermée` / `Maintenance`), capacité, liste d'équipements, tarif horaire de base
- CTA principal : `Voir disponibilités` (redirige vers `/recherche` pré-rempli avec la salle)
- Actions Gestionnaire : Créer, Modifier, Supprimer une salle

---

## 3. Recherche de disponibilité (`/recherche`)

Objectif : Trouver une salle libre pour une date et un créneau horaire donnés, en affichant les règles tarifaires applicables (heures creuses, email universitaire, week-end/férié).

```text
+-----------------------------------------------------------------------------------+
| [DZ-Cowork]   Salles   [Rechercher*]   Mes réservations (1/2)  [👤 Amine | Sortir] |
+-----------------------------------------------------------------------------------+
|                                                                                   |
|  Rechercher un créneau disponible                                                 |
|  +-----------------------------------------------------------------------------+  |
|  | Date : [ 2026-12-14 ]   Début : [ 09:00 v ]   Fin : [ 11:00 v ]             |  |
|  | Capacité min : [ 4 v ]  Équipements : [x] Wi-Fi  [x] Tableau  [ ] Projecteur|  |
|  |                                                [ 🔍 Rechercher les salles ] |  |
|  +-----------------------------------------------------------------------------+  |
|                                                                                   |
|  ℹ️ Infos créneau : 09:00–11:00 (Heures creuses : -30%) | Jour ouvré normal       |
|  ⚠️ Si jour férié DZ : Bannière "Jour férié : [Nom] — Tarif férié / Fermeture"    |
|                                                                                   |
|  Résultats disponibles (2 salles trouvées) :                                      |
|  +-----------------------------------------------------------------------------+  |
|  | Salle Cowork Atlas  (8 pers.) — Wi-Fi, Projecteur, Tableau blanc            |  |
|  | Base : 1600 DA (2h)  -->  Tarif estimé : 784 DA (-30% creux, -30% univ.)    |  |
|  |                                              [ Réserver ce créneau  --> ]   |  |
|  +-----------------------------------------------------------------------------+  |
|  +-----------------------------------------------------------------------------+  |
|  | Salle Projet Horizon (6 pers.) — Wi-Fi, Tableau blanc                       |  |
|  | Base : 1200 DA (2h)  -->  Tarif estimé : 588 DA (-30% creux, -30% univ.)    |  |
|  |                                              [ Réserver ce créneau  --> ]   |  |
|  +-----------------------------------------------------------------------------+  |
|                                                                                   |
+-----------------------------------------------------------------------------------+
```

**Éléments clés :**
- Critères : `Date`, `Heure de début`, `Heure de fin`, `Capacité min`, `Équipements`
- Indicateurs métier en direct :
  - Détection heures creuses (`08h–11h` : `-30 %`)
  - Détection jour férié algérien / week-end (via table `jours_feries`)
  - Quota restant affiché si l'utilisateur a déjà `2/2` réservations actives (bouton désactivé avec explication)

---

## 4. Confirmation de réservation (`/confirmation`)

Objectif : Présenter le récapitulatif complet et le détail du prix dynamique avant de déclencher la transaction SQL (`POST /api/v1/reservations`), et gérer le cas `409 Conflict`.

```text
+-----------------------------------------------------------------------------------+
| [DZ-Cowork]   Salles   Rechercher   Mes réservations (1/2)     [👤 Amine | Sortir] |
+-----------------------------------------------------------------------------------+
|                                                                                   |
|  < Retour à la recherche                                                          |
|                                                                                   |
|                 +-----------------------------------------------+                 |
|                 |        Confirmer votre réservation            |                 |
|                 +-----------------------------------------------+                 |
|                 | Salle       : Salle Cowork Atlas (8 pers.)    |                 |
|                 | Équipements : Wi-Fi, Projecteur, Tableau      |                 |
|                 | Date        : Lundi 14 Décembre 2026          |                 |
|                 | Créneau     : 09:00 → 11:00 (2 heures)        |                 |
|                 +-----------------------------------------------+                 |
|                 | Détail du tarif :                             |                 |
|                 |   Tarif de base (2h × 800 DA) :   1 600 DA    |                 |
|                 |   Réduction heures creuses (08h-11h) : -30 %  |                 |
|                 |   Réduction email universitaire      : -30 %  |                 |
|                 |   Supplément week-end / jour férié   :   0 %  |                 |
|                 |   -----------------------------------------   |                 |
|                 |   TOTAL À PAYER :                   784 DA    |                 |
|                 +-----------------------------------------------+                 |
|                 | Quota : 1 / 2 réservations actives utilisées  |                 |
|                 |                                               |                 |
|                 | [ Annuler ]      [ ✅ Confirmer réservation ] |                 |
|                 +-----------------------------------------------+                 |
|                                                                                   |
|  [En cas d'erreur HTTP 409 Conflict]                                              |
|  +-----------------------------------------------------------------------------+  |
|  | ⚠️ Conflit de créneau : cette salle vient d'être réservée sur ce créneau.   |  |
|  | [ Actualiser les créneaux disponibles ]                                     |  |
|  +-----------------------------------------------------------------------------+  |
+-----------------------------------------------------------------------------------+
```

**Éléments clés :**
- Transparence totale du calcul tarifaire avant soumission
- Affichage du quota (`X / 2` réservations actives)
- Gestion explicite des retours API :
  - `201 Created` → redirection vers `/mes-reservations` avec toast de succès
  - `409 Conflict` → bannière d'alerte dédiée sans perte des critères de recherche

---

## 5. Mes réservations (`/mes-reservations`)

Objectif : Permettre à l'utilisateur de suivre ses réservations actives (dans la limite du quota de 2), consulter son historique et annuler un créneau.

```text
+-----------------------------------------------------------------------------------+
| [DZ-Cowork]   Salles   Rechercher   [Mes réservations (1/2)*]  [👤 Amine | Sortir] |
+-----------------------------------------------------------------------------------+
|                                                                                   |
|  Mes Réservations                          Quota actif : [ 1 / 2 réservations ]   |
|                                                                                   |
|  Onglets :  [ Actives (1) ]   [ Passées (2) ]   [ Annulées (1) ]                  |
|                                                                                   |
|  +-----------------------------------------------------------------------------+  |
|  | #RES-1042  |  Salle Cowork Atlas                              [ CONFIRMEE ] |  |
|  | 📅 Lundi 14 Décembre 2026   ⏰ 09:00 → 11:00 (2h)                           |  |
|  | 💰 Montant : 784 DA (Heures creuses + Étudiant)                             |  |
|  |                                               [ ❌ Annuler la réservation ] |  |
|  +-----------------------------------------------------------------------------+  |
|                                                                                   |
|  --- Exemple dans l'onglet "Passées" ou "Annulées" ---                            |
|  +-----------------------------------------------------------------------------+  |
|  | #RES-0987  |  Box Révision A1                                  [ ANNULEE ]  |  |
|  | 📅 Vendredi 11 Décembre 2026   ⏰ 14:00 → 16:00 (2h)                        |  |
|  | 💰 Montant : 420 DA                                                         |  |
|  +-----------------------------------------------------------------------------+  |
|                                                                                   |
+-----------------------------------------------------------------------------------+
```

**Éléments clés :**
- Compteur de quota en temps réel (`1 / 2 réservations actives`)
- Filtrage par statut (`CONFIRMEE`, `TERMINEE`, `ANNULEE`)
- Action `Annuler la réservation` (avec modale de confirmation) : passe le statut à `ANNULEE` côté BDD, libère le créneau dans la contrainte `EXCLUDE USING gist` et libère une place dans le quota utilisateur.
