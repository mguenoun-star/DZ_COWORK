

```mermaid
flowchart TD
  Start(["Requête réservation startAt, endAt"]) --> ValidBounds{"startAt < endAt et 08h00-22h00 UTC+1 ?"}
  ValidBounds -- Non --> Err422(["Rejet 422 ValidationError"])
  ValidBounds -- Oui --> LoadHoliday["Charger jours fériés Nager.Date ou fallback JSON"]
  LoadHoliday --> CheckClosed{"Jour férié ET salle fermée ?"}
  CheckClosed -- Oui --> ErrHoliday(["Rejet 409 ROOM_CLOSED_HOLIDAY"])
  CheckClosed -- Non --> BaseCalc["Calculer base = tarif_horaire x durée"]
  BaseCalc --> CheckWE{"Vendredi/Samedi OU Jour férié ?"}
  CheckWE -- Oui --> Add20["Appliquer majoration +20%"]
  CheckWE -- Non --> CheckDisc
  Add20 --> CheckDisc{"Créneau dans 08h-11h OU email universitaire ?"}
  CheckDisc -- Oui --> Sub30["Appliquer remise -30% non cumulable"]
  CheckDisc -- Non --> BeginTx
  Sub30 --> BeginTx["BEGIN + FOR UPDATE user et room"]
  BeginTx --> CheckQuota{"Réservations actives < 2 ?"}
  CheckQuota -- Non --> RollbackQuota(["ROLLBACK + 409 QUOTA_EXCEEDED"])
  CheckQuota -- Oui --> InsertDB["INSERT INTO reservations"]
  InsertDB --> GistCheck{"Contrainte GiST tstzrange OK ?"}
  GistCheck -- "Conflit 23P01" --> RollbackOverlap(["ROLLBACK + 409 SLOT_OVERLAP"])
  GistCheck -- Succès --> CommitTx(["COMMIT + 201 Created"])
```