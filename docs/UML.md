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


## 2. Diagramme de Classes (Modèle de Données & Domaine)

```mermaid
classDiagram
  class User {
    +UUID id
    +String fullName
    +String email
    +String passwordHash
    +UserRole role
    +DateTime createdAt
    +isUniversityEmail() bool
  }

  class Room {
    +UUID id
    +String name
    +RoomType roomType
    +int capacity
    +int hourlyRateDzd
    +String[] equipments
    +String floorLabel
    +bool closedOnHolidays
    +bool isActive
  }

  class Reservation {
    +UUID id
    +UUID userId
    +UUID roomId
    +DateTime startAt
    +DateTime endAt
    +ReservationStatus status
    +int basePriceDzd
    +decimal discountRate
    +int finalPriceDzd
    +String[] pricingNotes
    +String purpose
    +DateTime createdAt
    +canTransitionTo(target, now, role) bool
  }

  class PublicHoliday {
    +Date holidayDate
    +String nameFr
    +String nameAr
    +String holidayType
    +bool closeRoomsByDefault
    +String source
  }

  class UserRole {
    <<enumeration>>
    ETUDIANT
    GESTIONNAIRE
  }

  class RoomType {
    <<enumeration>>
    OPEN_SPACE
    BOX_REVISION
    SALLE_REUNION
    LABO_TECH
  }

  class ReservationStatus {
    <<enumeration>>
    CONFIRMEE
    ANNULEE
    TERMINEE
  }

  User ..> UserRole : role
  Room ..> RoomType : roomType
  Reservation ..> ReservationStatus : status
  User "1" --> "0..*" Reservation : effectue
  Room "1" --> "0..*" Reservation : concerne
  PublicHoliday "0..*" ..> "0..*" Room : conditionne ouverture/tarif
```

> Reste à implémenter : `PublicHoliday`, `isUniversityEmail()` et `canTransitionTo()`.

---

## 3. Diagramme de Séquence (Flux critique : Réservation Atomique)

```mermaid
sequenceDiagram
  autonumber
  actor Client as Navigateur (React)
  participant Route as API Router (/api/reservations)
  participant Service as ReservationService
  participant Holiday as HolidayService
  participant DB as PostgreSQL (Supabase)

  Client->>Route: POST /api/reservations (Bearer JWT, roomId, startAt, endAt)
  Route->>Service: createReservation(userId, email, roomId, startAt, endAt)
  Service->>Service: validateSlotBounds([startAt, endAt) UTC+1)
  Service->>Holiday: getAllKnownHolidays(year)
  alt Cache expiré
    Holiday-->>NagerDate: GET /PublicHolidays/{year}/DZ (timeout 2000ms)
    alt Timeout ou erreur
      Holiday->>Holiday: Fallback data/jours_feries_dz.json
    end
  end
  Service->>Service: calculateDynamicPrice(-30% creux/uni, +20% WE/férié)
  Service->>DB: BEGIN TRANSACTION
  Service->>DB: SELECT id FROM users WHERE id=$1 FOR UPDATE
  Service->>DB: SELECT id FROM rooms WHERE id=$1 FOR UPDATE
  Service->>DB: SELECT COUNT(*) active WHERE user_id=$1
  alt Quota >= 2
    DB-->>Service: activeCount >= 2
    Service->>DB: ROLLBACK
    Service-->>Client: 409 Conflict (QUOTA_EXCEEDED)
  else Quota < 2
    Service->>DB: INSERT INTO reservations (...)
    alt Violation EXCLUDE USING gist (23P01)
      DB-->>Service: Error 23P01 (chevauchement [start, end))
      Service->>DB: ROLLBACK
      Service-->>Client: 409 Conflict (SLOT_OVERLAP)
    else Succès
      DB-->>Service: COMMIT
      Service-->>Client: 201 Created (ReservationEntity)
    end
  end
```

---

## 4. Diagramme d'États-Transitions (Cycle de vie d'une Réservation)

```mermaid
stateDiagram-v2
  [*] --> CONFIRMEE : Création directe atomique [quota < 2 et sans chevauchement]


  CONFIRMEE --> TERMINEE : Clôture [now >= endAt ou gestionnaire]
  CONFIRMEE --> ANNULEE : Annulation [now < startAt pour étudiant / sans limite pour gestionnaire]

  TERMINEE --> [*]
  ANNULEE --> [*]
```

---

## 5. Diagramme d'Activité (Anti-chevauchement & Tarification Dynamique)

```mermaid
flowchart TD
  Start([Requête réservation startAt, endAt]) --> ValidBounds{startAt < endAt et 08h00-22h00 UTC+1 ?}
  ValidBounds -- Non --> Err422([Rejet 422 ValidationError])
  ValidBounds -- Oui --> LoadHoliday[Charger jours fériés Nager.Date ou fallback JSON]
  LoadHoliday --> CheckClosed{Jour férié ET salle fermée ?}
  CheckClosed -- Oui --> ErrHoliday([Rejet 409 ROOM_CLOSED_HOLIDAY])
  CheckClosed -- Non --> BaseCalc[Calculer base = tarif_horaire x durée]
  BaseCalc --> CheckWE{Vendredi/Samedi OU Jour férié ?}
  CheckWE -- Oui --> Add20[Appliquer majoration +20%]
  CheckWE -- Non --> CheckDisc
  Add20 --> CheckDisc{Créneau dans 08h-11h OU email universitaire ?}
  CheckDisc -- Oui --> Sub30[Appliquer remise -30% non cumulable]
  CheckDisc -- Non --> BeginTx
  Sub30 --> BeginTx[BEGIN + FOR UPDATE user & room]
  BeginTx --> CheckQuota{Réservations actives < 2 ?}
  CheckQuota -- Non --> RollbackQuota([ROLLBACK + 409 QUOTA_EXCEEDED])
  CheckQuota -- Oui --> InsertDB[INSERT INTO reservations]
  InsertDB --> GistCheck{Contrainte GiST tstzrange OK ?}
  GistCheck -- Conflit 23P01 --> RollbackOverlap([ROLLBACK + 409 SLOT_OVERLAP])
  GistCheck -- Succès --> CommitTx([COMMIT + 201 Created])
```

---

## 6. Diagramme de Déploiement (Architecture Gratuite en Ligne)

```mermaid
flowchart LR
  User["Navigateur Client (Desktop / Mobile)"]
  Vercel["Frontend React + Vite (Vercel / Cloudflare Pages)"]
  Render["Backend API Express/Node (Render Web Service Gratuit)"]
  Supabase["PostgreSQL + btree_gist (Supabase Gratuit)"]
  Nager["API Publique Nager.Date"]

  User -->|"HTTPS (TLS 1.3)"| Vercel
  User -->|"HTTPS / REST JSON (JWT Bearer)"| Render
  Render -->|"PostgreSQL sur TLS (Pooler port 6543)"| Supabase
  Render -->|"HTTPS GET timeout 2s (avec fallback local JSON)"| Nager
```
