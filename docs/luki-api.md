# Luki w kontrakcie API z punktu widzenia aplikacji mobilnej

- **Data:** 2026-12-10
- **Dotyczy:** `docs/api/openapi.yaml` w wersji 1.1.0, backend [PR #37](https://github.com/Projekt-grupowy-2026/backend/pull/37), commit `b598d5c`
- **Adresat:** zespół backendu

Kierowca ma dziś dostęp do sześciu operacji: `listMyAssignedRoutes`, `startTrip`, `finishTrip`, `startTripStep`, `finishTripStep` i `ingestVehicleLocation`. Nie wystarczą one do przeprowadzenia przejazdu od początku do końca.

| Nr | Luka | Co blokuje |
|---|---|---|
| [1](#1-kierowca-nie-dostaje-kroków-trasy) | Brak kroków trasy i ich identyfikatorów | **etap 4** – nie da się zakończyć żadnego przejazdu |
| [2](#2-kierowca-nie-może-odczytać-swojego-przejazdu) | Brak odczytu stanu przejazdu i ETA | **etap 4** – nie da się odtworzyć przejazdu po restarcie |
| [3](#3-nie-można-zgłosić-wyłączenia-udostępniania) | Brak sygnału wyłączenia lokalizacji | **etap 5** – dyspozytor widzi starą pozycję jako bieżącą |
| [4](#4-zdarzenia-nie-mają-czasu-wystąpienia) | Zdarzenia bez czasu wystąpienia | **praca bez zasięgu** – błędne godziny postojów |
| [5](#5-plan-trasy-nie-zawiera-danych-do-wyświetlenia) | Brak czasów, dystansów i geometrii w planie | **etap 6** – niepełna lista odcinków i postojów |
| [6](#6-mniejsze-uwagi) | Trzy mniejsze uwagi | nie blokują |

## Luki blokujące

### 1. Kierowca nie dostaje kroków trasy

**Stan:** `POST /trips/{tripId}/steps/{stepId}/start` i `/finish` przyjmują identyfikator kroku, a krokiem jest odcinek albo postój (`route_step.step_type`: `SEGMENT` lub `STOP`). `GET /driver/routes` zwraca jednak `RoutePlan.points`, czyli punkty `START`, `STOP` i `END`. Odcinków w odpowiedzi nie ma.

**Skutek:** aplikacja nie zna `stepId` odcinka. Według `domain.md` rozpocząć można tylko następny krok, a przejazd kończy się dopiero po zakończeniu wszystkich kroków. Pierwszym krokiem jest odcinek, więc kierowca nie wyjdzie poza początek trasy.

Przykłady w kontrakcie też są niespójne: w `GET /trips/{tripId}/eta` pole `routeStepId` równa się identyfikatorowi punktu, a w `GET /trips` nie odpowiada żadnemu punktowi.

**Propozycja:** dodać do odpowiedzi uporządkowaną listę kroków.

```json
"steps": [
  { "id": "…", "sequence": 1, "stepType": "SEGMENT",
    "fromPointId": "a1a1…", "toPointId": "b2b2…",
    "plannedDistanceMeters": 338000, "plannedDurationSeconds": 14400,
    "plannedArrivalAt": "2026-12-10T12:30:00Z" },
  { "id": "…", "sequence": 2, "stepType": "STOP",
    "pointId": "b2b2…", "stopType": "UNLOADING",
    "plannedStartAt": "2026-12-10T12:30:00Z", "plannedDurationSeconds": 1800 }
]
```

**Do rozstrzygnięcia:** czy odcinki potwierdza aplikacja, czy backend przesuwa je sam przy zdarzeniach postoju. Kontrakt zakłada pierwsze, a [#16](https://github.com/Projekt-grupowy-2026/backend/issues/16) sugeruje drugie. Wariant automatyczny oznacza mniej żądań i mniej błędów przy słabym zasięgu.

### 2. Kierowca nie może odczytać swojego przejazdu

**Stan:** `GET /trips/{tripId}` i `GET /trips/{tripId}/eta` wymagają roli `dispatcher`. Element listy `GET /driver/routes` zawiera tylko `tripId`, `assignmentId` i `route`, bez statusu przejazdu.

**Skutek:**

- po ponownym zalogowaniu lub na innym telefonie nie wiadomo, czy przejazd trwa i który krok jest aktywny,
- po `409` nie da się sprawdzić, czy poprzednie żądanie się powiodło i zgubiła się tylko odpowiedź, czy stan jest naprawdę inny,
- kierowca nie zobaczy ETA ani opóźnienia, których wymaga scenariusz B.

**Propozycja:**

- dopuścić rolę `driver` w `GET /trips/{tripId}` dla własnych przejazdów, zgodnie z [#13](https://github.com/Projekt-grupowy-2026/backend/issues/13); odpowiedź `TripDetails` zawiera już ETA,
- dodać `status` do elementów `GET /driver/routes`.

### 3. Nie można zgłosić wyłączenia udostępniania

**Stan:** pole `sharingState` istnieje w odpowiedziach, ale żadna operacja go nie zmienia. [#15](https://github.com/Projekt-grupowy-2026/backend/issues/15) opisuje taki sygnał i trzy stany (`ACTIVE`, `DISABLED`, `NO_DATA`), a kontrakt zna dwa (`ENABLED`, `DISABLED`).

**Skutek:** gdy kierowca wyłączy lokalizację, backend nie odróżni tego od utraty zasięgu.

**Propozycja:** `PUT /trips/{tripId}/location-sharing` z treścią `{ "state": "DISABLED", "occurredAt": "…" }` i jeden wspólny zestaw stanów.

### 4. Zdarzenia nie mają czasu wystąpienia

**Stan:** operacje `start` i `finish` dla przejazdu oraz kroku nie mają treści żądania.

**Skutek:** postój rozpoczęty bez zasięgu o 10:00 i wysłany o 10:40 zostanie zapisany z godziną 10:40. Zafałszuje to historię postojów i ETA, które zależy od czasu trwania postoju.

**Propozycja:** opcjonalne `{ "occurredAt": "2026-12-10T10:00:00Z" }`. Bez tego pola backend używa własnego zegara, tak jak dziś.

### 5. Plan trasy nie zawiera danych do wyświetlenia

**Stan:** `RoutePoint` ma tylko nazwę, typ i położenie. W odpowiedziach nie ma planowanego czasu postoju, dystansu ani czasu odcinka, choć są w schemacie bazy. Typ `GeoLineString` jest zdefiniowany, ale nic go nie używa.

**Skutek:** lista nie pokaże danych wymaganych w [docs/README.md](README.md), a mapa może narysować tylko linie proste.

**Propozycja:** pola z luki 1 oraz opcjonalne `geometry` typu `GeoLineString` w odcinku. Aplikacja narysuje dowolną otrzymaną linię, więc późniejsze przejście na trasy drogowe nie będzie wymagało zmian po jej stronie.

## 6. Mniejsze uwagi

| Uwaga | Propozycja | Do czasu zmiany |
|---|---|---|
| `speedKmh` jest wymagane, a GPS nie zawsze podaje prędkość | Dopuścić `null` | Wysyłamy `0`; ETA użyje wtedy prędkości planowanej |
| Ponowione wysłanie próbki utworzy duplikat | Ignorować próbkę o tym samym `tripId` i `recordedAt`, zwracając sukces | Duplikaty w historii są możliwe |
| Brak rodzaju postoju „przystanek” (scenariusz B) | Dodać `BUS_STOP` do `stopType` | Pokazujemy „inny” |

## Zachowania do potwierdzenia

Na tych założeniach opiera się kolejka wysyłania:

1. Próbka ze starszym `recordedAt` jest przyjmowana, dopóki przejazd ma status `IN_PROGRESS`.
2. „Ostatnia pozycja” wynika z najnowszego `recordedAt`, a nie z kolejności odebrania.
3. Próbka wysłana przed rozpoczęciem lub po zakończeniu przejazdu dostaje `409` ([#14](https://github.com/Projekt-grupowy-2026/backend/issues/14)).
4. Sesja w Keycloaku przetrwa kilkugodzinny brak zasięgu (zakres `offline_access` albo dłuższa sesja klienta `mobile-app`).
