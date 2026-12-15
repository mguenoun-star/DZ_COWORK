# Diagrammes UML — DZ-Cowork (MVP)

## 1. Diagramme de Cas d'Utilisation

```mermaid
flowchart LR
    Etudiant(["Étudiant"])
    Gestionnaire(["Gestionnaire"])

    subgraph System["Système DZ-Cowork (MVP)"]
        direction TB
        UC_Auth(["S'authentifier (Login / Register)"])
        UC_List(["Consulter la liste des salles"])
        UC_Search(["Rechercher disponibilité (date / heure)"])
        UC_Reserve(["Réserver un créneau"])
        UC_MyRes(["Consulter mes réservations"])
        UC_Cancel(["Annuler une réservation"])

        Inc_Price(["Calculer tarif dynamique et jours fériés"])
        Inc_Quota(["Vérifier quota (max 2 actives)"])
        Inc_Overlap(["Vérifier anti-chevauchement GiST (BDD)"])

        UC_CRUD(["CRUD des salles (Créer / Modifier / Supprimer)"])
        UC_ViewAll(["Consulter toutes les réservations"])
        UC_Holidays(["Importer jours fériés (Nager.Date / JSON)"])
    end

    Etudiant --> UC_Auth
    Etudiant --> UC_List
    Etudiant --> UC_Search
    Etudiant --> UC_Reserve
    Etudiant --> UC_MyRes
    Etudiant --> UC_Cancel

    Gestionnaire --> UC_Auth
    Gestionnaire --> UC_List
    Gestionnaire --> UC_CRUD
    Gestionnaire --> UC_ViewAll
    Gestionnaire --> UC_Holidays

    UC_Search -. "«include»" .-> Inc_Price
    UC_Reserve -. "«include»" .-> Inc_Price
    UC_Reserve -. "«include»" .-> Inc_Quota
    UC_Reserve -. "«include»" .-> Inc_Overlap
```

---

## 2. Diagramme de Séquence — Réservation d'un Créneau

```mermaid
sequenceDiagram
    autonumber
    actor Etudiant as Étudiant
    participant Frontend
    participant Backend
    participant BDD as BDD (PostgreSQL)

    Etudiant->>Frontend: Sélectionne salle + créneau (startAt, endAt) et clique sur "Confirmer"
    Frontend->>Backend: POST /api/v1/reservations (JWT, salle_id, startAt, endAt)

    Note over Backend: Validation JWT, bornes horaires (08h00-22h00 UTC+1) et jours fériés

    Backend->>BDD: BEGIN + FOR UPDATE (user, room)
    Backend->>BDD: SELECT COUNT(*) réservations actives (user_id)
    BDD-->>Backend: Nombre de réservations actives (vérifie quota < 2)

    Note over Backend: Calcul tarif dynamique (+20% week-end/férié, -30% 08h-11h ou email univ.)

    Backend->>BDD: INSERT INTO reservations (contrainte GiST tstzrange)

    alt 201 Created — Contrainte GiST OK (aucun chevauchement)
        BDD-->>Backend: Ligne insérée (reservation_id, statut = CONFIRMEE)
        Backend->>BDD: COMMIT
        BDD-->>Backend: Transaction validée
        Backend-->>Frontend: HTTP 201 Created {id, salle, startAt, endAt, montant, statut}
        Frontend-->>Etudiant: Affiche confirmation et met à jour "Mes réservations"
    else 409 Conflict — Conflit 23P01 (chevauchement détecté par la BDD)
        BDD-->>Backend: Erreur ExclusionViolation 23P01 (SLOT_OVERLAP)
        Backend->>BDD: ROLLBACK
        BDD-->>Backend: Transaction annulée
        Backend-->>Frontend: HTTP 409 Conflict {"code": "SLOT_OVERLAP", "detail": "Créneau déjà réservé"}
        Frontend-->>Etudiant: Affiche alerte de conflit et propose d'actualiser
    end
```
