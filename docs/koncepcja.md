# Koncepcja aplikacji mobilnej

- **Status:** propozycja do przyjęcia przez zespół
- **Data:** 2026-12-10
- **Powiązane dokumenty:** [README](../README.md), [rola repozytorium](README.md), [luki w API](luki-api.md)

Koncepcja opiera się na dokumentacji [backendu](https://github.com/Projekt-grupowy-2026/backend) i [frontendu](https://github.com/Projekt-grupowy-2026/frontend). Kontrakt API i ADR 0002–0004 backendu mają status „Proposed” ([PR #37](https://github.com/Projekt-grupowy-2026/backend/pull/37)), więc mogą się jeszcze zmienić.

## 1. Najważniejsze decyzje

1. **React Native z Expo i TypeScriptem.** Zastępuje wcześniejszy projekt w Kotlinie. W MVP wspieramy Androida.
2. **Aplikacja jest klientem REST API backendu.** Sama nie wystawia API i nie łączy się bezpośrednio z frontendem.
3. **Pozycję odczytujemy co 2 sekundy, a do backendu wysyłamy co 10 sekund.**
4. **Wszystko, co wysyła kierowca, przechodzi przez jedną trwałą kolejkę.** Praca bez zasięgu działa wtedy tak samo jak praca online.
5. **Mapa to MapLibre z podkładem OpenFreeMap**, tak jak we frontendzie. CARTO odrzucamy.
6. **OSRM warto dodać, ale w backendzie** i jako osobną decyzję zespołu.
7. **Przed etapem 4 trzeba uzupełnić kontrakt API.** Szczegóły są w [luki-api.md](luki-api.md).

## 2. Stan obecny

Repozytorium zawiera prototyp w React Native, który zastąpił prototyp w Kotlinie:

- uprawnienia do lokalizacji: odmowa, blokada, lokalizacja przybliżona, wyłączony GPS,
- odczyt pozycji i prędkości w usłudze pierwszoplanowej, niezależnie od ekranu,
- mapa z pozycją pojazdu i kamerą podążającą za nim,
- lista tras i szczegóły przejazdu na danych przykładowych,
- baza SQLite z pobranymi trasami, dostępnymi bez zasięgu,
- przebieg przejazdu i postoje na jednym przycisku, z postępem zapisanym w telefonie,
- trwała kolejka zdarzeń z ponawianiem, na razie wysyłana do atrapy serwera,
- CI ze sprawdzaniem typów i testami.

Brakuje logowania i komunikacji z backendem. Zdarzenia przejazdu nie trafiają jeszcze na serwer.

## 3. Miejsce w systemie

```mermaid
graph LR
  M["Aplikacja mobilna<br/>(kierowca)"] -- "pozycja, prędkość, zdarzenia" --> B["Backend<br/>REST API"]
  B -- "plan trasy, statusy, ETA" --> M
  F["Frontend<br/>(dyspozytor, klient)"] <-- "plany, monitoring" --> B
  M -. logowanie .-> K[Keycloak]
  F -. logowanie .-> K
```

Dyspozytor widzi pozycję kierowcy, bo aplikacja wysłała ją do backendu, a frontend ją stamtąd pobrał.

### Co współdzielimy z frontendem

| Element | Wspólny? |
|---|---|
| Język (TypeScript), React, zasady nazewnictwa plików | tak |
| Typy wygenerowane z `openapi.yaml` | tak, oba repozytoria generują je z tego samego pliku |
| TanStack Query, styl mapy, kolory statusów, teksty | tak |
| Komponenty (shadcn/ui, Tailwind) | nie, działają tylko w przeglądarce |
| MapLibre | ten sam format stylu, ale inna biblioteka komponentów |

## 4. Dlaczego Expo

Expo to zestaw narzędzi i bibliotek do React Native. Daje gotowe moduły do lokalizacji w tle, bazy SQLite, bezpiecznego przechowywania tokenów i logowania, a katalogi `android/` i `ios/` generuje z pliku `app.json`.

Konsekwencje wyboru React Native:

- **Zysk:** jeden język z frontendem i możliwość późniejszego wydania na iOS.
- **Aplikacja nie działa w Expo Go.** MapLibre zawiera kod natywny, więc potrzebny jest własny build (`pnpm android`).
- **Build na iOS wymaga komputera Mac** lub płatnej albo limitowanej usługi EAS Build. Nie był sprawdzany.
- **Pierwszy build jest długi**, bo pobiera narzędzia natywne Androida.

## 5. Mapa, śledzenie i trasy

### Trzy osobne zadania

Wątpliwość, czy MapLibre pozwoli śledzić kierowców, wynika z połączenia trzech różnych rzeczy:

| Zadanie | Kto je wykonuje | Zależy od mapy? |
|---|---|---|
| **Śledzenie** kierowcy | GPS telefonu (`expo-location`) i backend | nie |
| **Wyświetlanie** mapy i pojazdu | silnik MapLibre i podkład (OpenFreeMap lub CARTO) | tak |
| **Przebieg i czas trasy** po drogach | silnik routingu, np. OSRM | nie |

Śledzenie działa także przy wyłączonej mapie i zablokowanym ekranie. Zmiana podkładu ani go nie poprawi, ani nie pogorszy.

CARTO i OpenFreeMap to dostawcy podkładu, a **oba wyświetla MapLibre**. Za płynność odpowiada więc w obu przypadkach ten sam silnik, który rysuje mapę natywnie na karcie graficznej.

### CARTO czy OpenFreeMap

| Kryterium | OpenFreeMap | CARTO |
|---|---|---|
| Klucz API | niepotrzebny | wymagany; bez niego kafelki mają napis „API KEY REQUIRED” |
| Limit | brak limitu zapytań | 5 mln kafelków miesięcznie niekomercyjnie, 1 mln komercyjnie |
| Koszt powyżej limitu | nie dotyczy | od 500 USD miesięcznie (użycie komercyjne) |
| **Mapa w jadącym pojeździe** | brak takiego ograniczenia w regulaminie | **regulamin (pkt 14) mówi, że nie należy tak używać podkładu** |
| Mapa offline | dozwolona, do 3000 kafelków i 50 MB na jedno pobranie | pamięć podręczna do 30 dni, zakaz pobierania masowego |
| Gwarancja działania | brak | brak w wersji darmowej |
| Wygląd | style szczegółowe i stonowane (Liberty, Bright, Positron, Dark) | style stonowane (Voyager, Positron, Dark Matter) |

**Rekomendacja: zostajemy przy OpenFreeMap.** Aplikacja kierowcy z założenia pokazuje mapę w jadącym pojeździe, czego regulamin CARTO wprost nie dopuszcza. Stonowany wygląd zapewnia też styl Positron w OpenFreeMap.

Słabą stroną OpenFreeMap jest brak gwarancji działania. Adres stylu jest dlatego w jednym pliku ([map-style.ts](../src/features/map/map-style.ts)), więc dostawcę zmienia się jedną linią. Gdy mapa się nie załaduje, lista etapów i śledzenie nadal działają.

### OSRM

OSRM nie zastępuje mapy. Wyznacza przebieg drogi, dystans i czas przejazdu, a dziś backend zakłada linie proste. Różnicę widać na trasie z przykładu w kontrakcie API (Gdańsk – Łódź – Warszawa), sprawdzonej na publicznym serwerze OSRM:

| | Linie proste | OSRM |
|---|---|---|
| Gdańsk – Łódź | 293 km | 338 km |
| Łódź – Warszawa | 119 km | 143 km |
| Razem | 412 km | 481 km (około 17% więcej) |

Linie proste zaniżają więc dystans, a ETA wychodzi zbyt optymistyczne. Do tego na mapie trasa biegnie przez pola zamiast drogami.

**Rekomendacja: dodać OSRM po stronie backendu**, który raz, przy zapisie planu, zapisze geometrię, dystans i czas odcinka. Powody:

- dyspozytor, kierowca i algorytm ETA korzystają z tych samych danych,
- aplikacja dostaje gotową linię i widzi ją bez zasięgu,
- publiczny serwer pozwala na **jedno zapytanie na sekundę** i nie daje gwarancji, więc telefony nie mogą odpytywać go bezpośrednio.

Ograniczenia, o których trzeba pamiętać:

- OSRM nie uwzględnia korków,
- standardowy profil dotyczy samochodu osobowego, bez limitów wysokości i masy ciężarówek,
- docelowo potrzebny jest własny serwer; publiczny wystarczy do demonstracji,
- [ADR 0003](https://github.com/Projekt-grupowy-2026/backend/blob/docs/architecture-updates/docs/adr/0003-mvp-eta-algorithm.md) odkłada routing poza MVP i wymaga osobnej decyzji. **Decyduje zespół backendu.**

Aplikacja nie musi na to czekać: rysuje linię, którą dostanie, a gdy jej brak, łączy punkty prostymi.

### Wygoda kierowcy

- Znacznik przesuwa się płynnie między odczytami, a nie skacze.
- Kamera podąża za pojazdem. Po ręcznym przesunięciu mapy przestaje i pokazuje przycisk „Wróć do pozycji”.
- Duże przyciski i czytelny kontrast, bo telefon jest w uchwycie.
- Domyślnie otwiera się lista etapów, nie mapa.
- Nawigację głosową zapewni zewnętrzna aplikacja: przycisk „Nawiguj” otworzy w niej następny punkt. Własna nawigacja jest poza zakresem.

## 6. Architektura

```mermaid
graph TD
  UI[Ekrany i hooki] --> DB[("SQLite:<br/>przejazd, kroki, kolejka")]
  T["Zadanie lokalizacji<br/>(usługa pierwszoplanowa)"] -- próbki co 10 s --> DB
  UI -- zdarzenia kierowcy --> DB
  O[Wysyłanie kolejki] -- najstarszy wpis --> DB
  O --> API[Klient REST]
  Q[TanStack Query] --> API
  Q -- plan trasy, ETA --> DB
```

Ekrany przejazdu czytają z SQLite. Dzięki temu trasa jest widoczna bez zasięgu, a przejazd można odtworzyć po ponownym uruchomieniu.

```text
src/
├── app/              ekrany i nawigacja (Expo Router)
├── features/
│   ├── auth/         logowanie Keycloak, tokeny
│   ├── routes/       lista przydzielonych tras
│   ├── trip/         przebieg przejazdu, postoje, reguły stanu
│   ├── tracking/     GPS w tle, uprawnienia        ← istnieje
│   ├── outbox/       trwała kolejka i wysyłanie
│   └── map/          mapa i styl                   ← istnieje
└── lib/              klient API, baza, wspólne narzędzia
```

Zasady są takie jak we [frontendzie](https://github.com/Projekt-grupowy-2026/frontend/blob/main/docs/architektura.md): pliki małymi literami z myślnikami, nazwane eksporty, podział według funkcji.

| Obszar | Wybór | Instalujemy w |
|---|---|---|
| Podstawa | Expo SDK 58, React Native 0.88, TypeScript | jest |
| Lokalizacja w tle | `expo-location`, `expo-task-manager` | jest |
| Mapa | `@maplibre/maplibre-react-native` | jest |
| Nawigacja | Expo Router | jest |
| Baza lokalna | `expo-sqlite` | jest |
| Pobieranie danych | `fetch` i TanStack Query | TanStack Query jest, `fetch` w etapie 4 |
| Typy API | `openapi-typescript` | jest |
| Logowanie | `expo-auth-session` (PKCE), `expo-secure-store` | etap 4 |
| Testy | Jest z `jest-expo`, Testing Library | Jest dodany, Testing Library w etapie 4 |

## 7. Działanie kluczowych funkcji

### 7.1. Ekrany

| Ekran | Zawartość |
|---|---|
| Logowanie | przycisk otwierający stronę Keycloaka |
| Moje trasy | przydzielone trasy: nazwa, start, koniec, planowana godzina, status |
| Przejazd: lista | odcinki i postoje, wyróżniony bieżący etap, plan i ETA, jeden główny przycisk |
| Przejazd: mapa | punkty, linia trasy, pozycja pojazdu |

Na obu widokach przejazdu stale widać stan udostępniania lokalizacji, liczbę niewysłanych wpisów i przełącznik udostępniania.

### 7.2. Przebieg przejazdu

Trasa Port → Magazyn 1 → Magazyn 2 → Port to pięć kroków: odcinek, postój, odcinek, postój, odcinek. Żeby kierowca nie potwierdzał każdego dwa razy, jeden przycisk zmienia znaczenie zależnie od stanu:

| Stan | Przycisk | Wysyłane zdarzenia |
|---|---|---|
| Przejazd zaplanowany | Rozpocznij trasę | start przejazdu, start odcinka 1 |
| Odcinek w trakcie, dalej postój | Rozpocznij postój | koniec odcinka, start postoju |
| Postój w trakcie | Zakończ postój | koniec postoju, start następnego odcinka |
| Ostatni odcinek w trakcie | Zakończ trasę | koniec odcinka, koniec przejazdu |

Reguły zapisujemy jako czyste funkcje TypeScript bez zależności od Reacta, w całości pokryte testami. Jeśli backend zacznie sam przesuwać odcinki ([luka 1](luki-api.md#1-kierowca-nie-dostaje-kroków-trasy)), znikną z tabeli zdarzenia odcinków.

### 7.3. Kolejka i praca bez zasięgu

Każda próbka i każde zdarzenie najpierw trafia do tabeli `outbox`, a dopiero potem do sieci. **Kolejka jest wspólna i wysyłana w kolejności zapisu**, bo backend ma odrzucać pozycje dla przejazdu nierozpoczętego lub zakończonego (`409`). Wysłanie „zakończ trasę” przed zaległymi pozycjami oznaczałoby ich utratę.

```ts
type OutboxItem = { id: number; tripId: string; occurredAt: string } & (
  | { type: 'TRIP_START' | 'TRIP_FINISH' }
  | { type: 'STEP_START' | 'STEP_FINISH'; stepId: string }
  | { type: 'LOCATION'; latitude: number; longitude: number; speedKmh: number | null }
);

type DrainResult = 'empty' | 'retry-later' | 'conflict';

let running: Promise<DrainResult> | null = null;

/** Zadanie w tle i ekran mogą wywołać wysyłanie naraz. Działa tylko jedno. */
export function drainOutbox(): Promise<DrainResult> {
  running ??= drain().finally(() => {
    running = null;
  });
  return running;
}

async function drain(): Promise<DrainResult> {
  for (;;) {
    const item = await outbox.oldestPending();
    if (!item) return 'empty';

    const status = await sendItem(item); // null = brak połączenia
    if (status === null || status === 401 || status === 408 || status === 429 || status >= 500) {
      return 'retry-later';
    }
    if (status < 300) {
      await outbox.remove(item.id);
    } else if (item.type === 'LOCATION') {
      await outbox.markRejected(item.id, status); // nie blokuje kolejnych
    } else {
      return 'conflict'; // pobierz stan przejazdu i porównaj
    }
  }
}
```

- **Błąd sieci lub serwera:** wpis zostaje, kolejna próba następuje z rosnącym odstępem.
- **Wygasły token (`401`):** klient API odświeża go i ponawia żądanie. Gdy to się nie uda, kolejka czeka na ponowne zalogowanie.
- **Odrzucone zdarzenie:** pobieramy stan z serwera. Jeśli serwer ma już stan docelowy, zgubiła się tylko odpowiedź i wpis usuwamy. W przeciwnym razie pokazujemy kierowcy błąd. Wymaga to zamknięcia [luki 2](luki-api.md#2-kierowca-nie-może-odczytać-swojego-przejazdu).

Godzina bez zasięgu to 360 próbek. Przy założeniu 100 ms na żądanie ich wysłanie zajmie około 36 sekund, więc endpoint zbiorczy nie jest potrzebny w MVP.

### 7.4. GPS w tle

- Usługę pierwszoplanową uruchamia kierowca, gdy aplikacja jest na ekranie. Dzięki temu na Androidzie **nie potrzebujemy uprawnienia do lokalizacji w tle**, o które trudniej uzyskać zgodę użytkownika i Google Play.
- Stałe powiadomienie informuje, że lokalizacja jest udostępniana.
- Odczyt co 2 s służy płynności mapy. Do kolejki trafia jedna próbka na 10 s, bo backend uznaje pozycję za aktualną przez 30 s.
- Po zabiciu aplikacji Android nie wznowi śledzenia sam. Po otwarciu aplikacja wykryje trwający przejazd w SQLite i włączy je ponownie.
- Oszczędzanie baterii u niektórych producentów może zatrzymać usługę. Konieczny jest test na fizycznych telefonach zespołu.

### 7.5. Udostępnianie lokalizacji

Lokalizacja jest zbierana tylko w trakcie przejazdu. Po wyłączeniu przełącznika aplikacja **w ogóle nie odczytuje GPS**, a nie tylko wstrzymuje wysyłanie. Zdarzenia postojów nadal działają. Backend musi się o tym dowiedzieć ([luka 3](luki-api.md#3-nie-można-zgłosić-wyłączenia-udostępniania)).

### 7.6. Logowanie

- Authorization Code z PKCE w przeglądarce systemowej. Aplikacja nie widzi hasła.
- Klient `mobile-app` i adres powrotu `logistics-mobile://` są już w realmie backendu.
- Tokeny trzymamy w `expo-secure-store`. Kopia zapasowa Androida jest wyłączona, żeby nie trafiły do niej dane o pozycjach.

### 7.7. Praca bez gotowego backendu

Endpointów jeszcze nie ma. Klient API dostanie drugą implementację z danymi przykładowymi ze scenariusza A, wybieraną zmienną środowiskową.

Gdy backend będzie działał lokalnie, telefon lub emulator połączymy przez `adb reverse tcp:8080 tcp:8080` i `adb reverse tcp:8280 tcp:8280`. Adres Keycloaka pozostanie wtedy `localhost:8280`, czyli taki sam jak wystawca w tokenie.

## 8. Plan prac

Podział na konkretne zadania i gałęzie jest w [iteracjach](iteracje.md).

Terminy pochodzą z [harmonogramu we frontendzie](https://github.com/Projekt-grupowy-2026/frontend/blob/main/docs/status.md). Etapy 2 i 3 są w części mobilnej opóźnione, dlatego nadrabiamy je na danych przykładowych.

| Etap | Termin | Zakres w aplikacji mobilnej | Gotowe, gdy |
|---|---|---|---|
| 1 | – | projekt React Native, prototyp GPS i mapy | zrobione |
| 2–3 | zaległe | CI, nawigacja, SQLite, dane przykładowe, lista i szczegóły tras | kierowca widzi przykładową trasę także w trybie samolotowym |
| 4 | 10.12–17.12 | logowanie, reguły przejazdu, kolejka, start i koniec trasy | status zmieniony na telefonie trafia do backendu |
| 5 | 17.12–24.12 | wysyłanie co 10 s, przełącznik udostępniania, trasa na mapie | pozycja dociera do backendu przy zablokowanym ekranie |
| 6 | 24.12–31.12 | postoje, bieżący etap, ETA i opóźnienia | da się przejść cały scenariusz A |
| 7 | 31.12–07.01 | testy scenariuszy A i B, utrata zasięgu, test w terenie | 30 minut bez sieci nie powoduje utraty danych |
| 8 | 07.01–14.01 | poprawki i demonstracja | |

Jeśli zabraknie czasu, najpierw upraszczamy mapę, potem wygląd. Kolejki i pracy w tle nie skracamy, bo od nich zależą dane całego systemu.

### Testy

- **Jednostkowe:** reguły przejazdu, przeliczanie jednostek.
- **Kolejka:** kolejność, utrata sieci, `401`, `409` dla próbki i dla zdarzenia.
- **Ręczne na telefonie:** blokada ekranu, obrót, tryb samolotowy, zabicie procesu, odebranie uprawnień.

## 9. Decyzje dla zespołu

1. Czy backend dodaje OSRM w MVP, czy zostają linie proste?
2. Jak zamykamy luki 1 i 2 w API? Blokują etap 4.
3. Czy iOS jest wymagany na demonstracji? Jeśli tak, potrzebny jest Mac lub EAS Build.
4. Czy `pl.projektgrupowy.logistics.driver` może być docelowym identyfikatorem aplikacji?

## 10. Źródła

- OpenFreeMap: [opis usługi](https://openfreemap.org/), [regulamin](https://openfreemap.org/tos/)
- CARTO: [regulamin podkładów](https://carto.com/legal/basemap-terms/) (pkt 3, 9, 12 i 14), [repozytorium stylów](https://github.com/CartoDB/basemap-styles)
- OSRM: [serwer demonstracyjny i limity](https://github.com/Project-OSRM/osrm-backend/wiki/Demo-server)
- MapLibre React Native: [wymagania](https://maplibre.org/maplibre-react-native/docs/setup/getting-started)
- Expo: [lokalizacja w tle](https://docs.expo.dev/versions/latest/sdk/location/)

Regulaminy i limity sprawdzono 2026-12-10.
