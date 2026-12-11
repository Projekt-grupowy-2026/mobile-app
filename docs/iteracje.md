# Iteracje wdrażania

Plan rozbija [koncepcję](koncepcja.md) na małe kroki. Jedna iteracja to jedna gałąź i jeden pull request, po którym aplikacja nadal się uruchamia. Terminy są propozycją dopasowaną do etapów projektu.

## Przegląd

| Nr | Iteracja | Etap projektu | Termin | Zależy od backendu? |
|---|---|---|---|---|
| 0 | Fundament React Native | 2 | do 11.12 | nie |
| 1 | Nawigacja i lista tras na danych przykładowych | 2–3 | do 13.12 | nie |
| 2 | Baza lokalna | 3 | do 15.12 | nie |
| 3 | Przebieg przejazdu i postoje | 4 i 6 | do 17.12 | nie |
| 4 | Kolejka wysyłania | 4 | do 19.12 | nie |
| 5 | Logowanie | 4 | do 21.12 | tylko lokalny Keycloak |
| 6 | Prawdziwe API | 4 | do 23.12 | **tak, blokujące [luki 1 i 2](luki-api.md)** |
| 7 | GPS wysyłany do backendu | 5 | do 28.12 | tak |
| 8 | Trasa na mapie i ETA | 5 i 6 | do 02.01 | tak |
| 9 | Testy w terenie i wydanie | 7 i 8 | do 14.01 | tak |

Iteracje 1–5 nie czekają na endpointy backendu. Iteracje 4 i 5 mogą robić równolegle dwie osoby. Jeśli luki 1 i 2 nie zostaną zamknięte do 21.12, iteracja 6 się przesunie, a w tym czasie można zrobić mapę z iteracji 8 na danych przykładowych.

## Iteracja 0. Fundament React Native

**Gałąź:** `chore/react-native-setup`

- [x] Projekt Expo w TypeScripcie zamiast Kotlina.
- [x] Prototyp: uprawnienia, GPS w usłudze pierwszoplanowej, mapa.
- [ ] Uruchomienie na telefonie każdej osoby w zespole.
- [x] GitHub Actions: `pnpm install --frozen-lockfile` i `pnpm typecheck` w każdym pull requeście.

**Gotowe, gdy:** każda osoba uruchamia aplikację według README, a CI przechodzi.

## Iteracja 1. Nawigacja i lista tras

**Gałąź:** `feature/route-list`

- [x] Expo Router: ekrany „Moje trasy” i „Przejazd”. Prototyp GPS zostaje jako ekran roboczy.
- [x] Typy w `src/lib/api/` wygenerowane z `openapi.yaml` przez `openapi-typescript`.
- [x] Interfejs `DriverApi` i implementacja `fakeDriverApi` z trasą ze scenariusza A. Brakujące w kontrakcie kroki trasy dodajemy na razie we własnych typach aplikacji.
- [x] TanStack Query: ładowanie, błąd, pusta lista, odświeżanie gestem.

**Gotowe, gdy:** kierowca widzi listę tras i otwiera szczegóły z odcinkami i postojami.

## Iteracja 2. Baza lokalna

**Gałąź:** `feature/local-database`

- [x] `expo-sqlite` z wersjonowanymi migracjami w `src/lib/db/`.
- [x] Tabele `trip`, `trip_step` i `outbox`.
- [x] Pobrane trasy zapisują się w bazie, a ekrany czytają z niej.
- [x] Jest i testy bazy w CI, przeniesione z iteracji 3.

**Gotowe, gdy:** po włączeniu trybu samolotowego i restarcie aplikacji trasa nadal jest widoczna.

## Iteracja 3. Przebieg przejazdu i postoje

**Gałąź:** `feature/trip-progress`

- [ ] Reguły stanu jako czyste funkcje w `src/features/trip/trip-progress.ts`.
- [ ] Jeden główny przycisk: rozpocznij trasę, rozpocznij postój, zakończ postój, zakończ trasę.
- [ ] Wyróżnienie bieżącego etapu i potwierdzenie przed zakończeniem trasy.
- [ ] Testy wszystkich przejść, także niedozwolonych.

**Gotowe, gdy:** scenariusz A da się przejść od początku do końca na danych przykładowych, a restart w połowie nie gubi stanu.

## Iteracja 4. Kolejka wysyłania

**Gałąź:** `feature/outbox`

- [ ] Zapis zdarzenia i zmiany stanu przejazdu w jednej transakcji.
- [ ] `drainOutbox()` z zachowaniem kolejności i ponawianiem.
- [ ] Wyzwalanie: nowy wpis, powrót sieci, otwarcie aplikacji.
- [ ] Licznik niewysłanych wpisów na ekranie przejazdu.
- [ ] Testy: brak sieci, `401`, `409` dla zdarzenia i dla próbki, dwa równoczesne wywołania.

**Gotowe, gdy:** zdarzenia wykonane bez sieci wysyłają się po jej odzyskaniu, po kolei i bez braków.

## Iteracja 5. Logowanie

**Gałąź:** `feature/keycloak-login`

- [ ] `expo-auth-session` z PKCE, klient `mobile-app`, adres `logistics-mobile://`.
- [ ] Tokeny w `expo-secure-store`, odświeżanie i ponowienie żądania po `401`.
- [ ] Sprawdzenie roli `driver`; inne role widzą czytelny komunikat.
- [ ] Wylogowanie z ostrzeżeniem, gdy w kolejce są niewysłane wpisy.

**Gotowe, gdy:** `driver1` loguje się przez lokalny Keycloak i pozostaje zalogowany po restarcie aplikacji.

## Iteracja 6. Prawdziwe API

**Gałąź:** `feature/backend-api`
**Wymaga:** luk [1](luki-api.md#1-kierowca-nie-dostaje-kroków-trasy) i [2](luki-api.md#2-kierowca-nie-może-odczytać-swojego-przejazdu) oraz backendu [#8](https://github.com/Projekt-grupowy-2026/backend/issues/8), [#11](https://github.com/Projekt-grupowy-2026/backend/issues/11), [#12](https://github.com/Projekt-grupowy-2026/backend/issues/12) i [#13](https://github.com/Projekt-grupowy-2026/backend/issues/13)

- [ ] Implementacja `DriverApi` na `fetch`, wybierana zmienną środowiskową.
- [ ] Obsługa błędów `application/problem+json`.
- [ ] Uzgodnienie stanu z serwerem po `409`.
- [ ] HTTP dozwolone tylko w buildzie deweloperskim.

**Gotowe, gdy:** trasa przydzielona przez dyspozytora pojawia się na telefonie, a jej rozpoczęcie widać w backendzie.

## Iteracja 7. GPS wysyłany do backendu

**Gałąź:** `feature/location-upload`
**Wymaga:** backendu [#14](https://github.com/Projekt-grupowy-2026/backend/issues/14) i [#15](https://github.com/Projekt-grupowy-2026/backend/issues/15)

- [ ] Śledzenie włącza się z początkiem trasy i wyłącza z jej końcem.
- [ ] Jedna próbka na 10 sekund trafia do kolejki, także z zadania w tle.
- [ ] Przełącznik udostępniania zatrzymuje odczyt GPS i zgłasza to do backendu.
- [ ] Wznowienie śledzenia po ponownym otwarciu aplikacji w trakcie przejazdu.

**Gotowe, gdy:** przez 30 minut przy zablokowanym ekranie fizycznego telefonu próbki docierają do backendu co 10 sekund.

## Iteracja 8. Trasa na mapie i ETA

**Gałąź:** `feature/trip-map`
**Wymaga:** backendu [#17](https://github.com/Projekt-grupowy-2026/backend/issues/17) i [luki 5](luki-api.md#5-plan-trasy-nie-zawiera-danych-do-wyświetlenia)

- [ ] Punkty i linia trasy. Linia prosta, gdy backend nie poda geometrii.
- [ ] Wyłączenie podążania po przesunięciu mapy i przycisk „Wróć do pozycji”.
- [ ] ETA i opóźnienia na liście etapów, odświeżane przez odpytywanie.
- [ ] Przycisk „Nawiguj” otwierający zewnętrzną aplikację.

**Gotowe, gdy:** kierowca widzi swoją pozycję względem trasy i aktualne ETA każdego kolejnego punktu.

## Iteracja 9. Testy w terenie i wydanie

**Gałęzie:** `fix/…` dla każdego błędu

- [ ] Pełne scenariusze A i B razem z dyspozytorem i backendem.
- [ ] 30 minut bez sieci, zabicie aplikacji, odebranie uprawnień, obrót ekranu.
- [ ] Przejazd samochodem z pasażerem obsługującym telefon: zużycie baterii i płynność mapy.
- [ ] Podpisany plik APK i instrukcja demonstracji.

**Gotowe, gdy:** oba scenariusze przechodzą dwa razy z rzędu bez ingerencji w dane.

## Zasady

1. Iterację uznajemy za skończoną, gdy spełnia warunek „Gotowe, gdy” na fizycznym telefonie.
2. Bibliotekę dodajemy w iteracji, która jej potrzebuje.
3. Po dodaniu biblioteki z kodem natywnym każdy musi ponownie wykonać `pnpm install` i `pnpm android`.
4. Przy braku czasu najpierw ograniczamy iterację 8. Iteracji 4 i 7 nie skracamy.
