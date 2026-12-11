# Diagrammes UML — DZ-Cowork

Ce document regroupe les diagrammes UML de conception du MVP **DZ-Cowork** (Réservation de Salles de Travail & Espaces d'Étude), générés en images PNG dans `docs/images/`.

---

## 1. Diagramme de Cas d'Utilisation (MVP)

### Acteurs
- **Étudiant** *(utilisateur principal)* : Étudiant ou freelance souhaitant rechercher des espaces disponibles, réserver des créneaux et gérer ses réservations (quota max : 2 réservations actives). Bénéficie d'une réduction de `-30 %` avec un email universitaire ou aux heures creuses (`08h–11h`).
- **Gestionnaire** *(administrateur)* : Responsable des espaces de coworking/révision. Gère le catalogue des salles (CRUD), suit les réservations et gère les jours fériés / fermetures.

![Diagramme de cas d'utilisation (MVP)](./images/use_case_mvp.png)

### Résumé des Cas d'Utilisation du MVP

| Cas d'utilisation | Acteur(s) | Description & Règles Métier |
|---|---|---|
| **S'authentifier** | Étudiant, Gestionnaire | Inscription (détection email universitaire) et connexion via JWT (`ETUDIANT` / `GESTIONNAIRE`). |
| **Consulter la liste des salles** | Étudiant, Gestionnaire | Affichage des salles/boxes avec capacité, équipements et tarif horaire de base. |
| **CRUD des salles** | Gestionnaire | Création, modification et suppression/désactivation des salles (capacité, équipements, statut). |
| **Rechercher disponibilité** | Étudiant | Filtrage par date, heure de début/fin, capacité et équipements ; aperçu du tarif dynamique. |
| **Réserver un créneau** | Étudiant | Réservation atomique avec vérification du quota (≤ 2 actives), jours fériés, tarif dynamique et anti-chevauchement SQL. |
| **Consulter mes réservations** | Étudiant | Historique et réservations actives/annulées de l'utilisateur connecté. |
| **Annuler une réservation** | Étudiant | Passage du statut à `ANNULEE` (libère immédiatement le créneau et le quota). |
| **Importer jours fériés DZ** | Gestionnaire | Import via `jours_feries_dz.json` / API Nager.Date pour bloquer les fermetures ou appliquer le tarif week-end/férié. |

---

## 2. Diagramme de Séquence — Réservation d'un Créneau

Ce diagramme détaille le flux de réservation entre **Étudiant**, **Frontend**, **Backend** et **BDD** (PostgreSQL avec contrainte `EXCLUDE USING gist`), incluant le bloc `alt` pour les retours **201 Created** et **409 Conflict**.

![Diagramme de séquence — Réservation d'un créneau](./images/sequence_reservation.png)

### Détails Techniques de la Séquence
- **Anti-chevauchement atomique** : La vérification est garantie au niveau PostgreSQL par la contrainte d'exclusion GiST (`EXCLUDE USING gist (salle_id WITH =, tsrange(date_debut, date_fin) WITH &&) WHERE (statut != 'ANNULEE')`), éliminant toute *race condition* en cas de requêtes concurrentes (cf. [ADR.md](./ADR.md)).
- **Code `201 Created`** : Retourné uniquement après validation du `COMMIT` SQL.
- **Code `409 Conflict`** : Retourné immédiatement après `ROLLBACK` dès que PostgreSQL lève une violation de contrainte d'exclusion.
