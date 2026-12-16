# mobile-app

Aplikacja mobilna systemu logistycznego – interfejs dla **kierowcy** realizującego trasę.

## Za co odpowiada

- Wyświetlanie przydzielonego planu trasy (na mapie i jako lista odcinków i postojów).
- Rozpoczynanie i kończenie realizacji trasy oraz potwierdzanie postojów.
- Pobieranie lokalizacji GPS i prędkości z telefonu i przesyłanie ich do serwera.
- Kontrola udostępniania danych przez kierowcę.

Aplikacja korzysta z REST API backendu. Nie wystawia własnego API i nie łączy się bezpośrednio z aplikacją webową.

## Stan prac

Działa lista przydzielonych tras i szczegóły przejazdu na danych przykładowych, zapisywane w telefonie i dostępne bez zasięgu, przebieg przejazdu z postojami, kolejka zdarzeń wysyłana na razie do atrapy serwera oraz prototyp GPS: uprawnienia, odczyt pozycji i prędkości w tle, pojazd na mapie. Logowanie, i komunikacja z backendem są zaplanowane w [iteracjach](docs/iteracje.md).

## Powiązane repozytoria

- [backend](https://github.com/Projekt-grupowy-2026/backend) – serwer i API, z którego korzysta aplikacja.
- [frontend](https://github.com/Projekt-grupowy-2026/frontend) – aplikacja webowa dla dyspozytora i klienta.

## Dokumentacja

- [Rola repozytorium w projekcie](docs/README.md)
- [Środowisko i uruchomienie](docs/srodowisko.md) – stack, wymagane narzędzia, instrukcja krok po kroku
- [Koncepcja aplikacji](docs/koncepcja.md) – architektura, działanie funkcji, plan prac
- [Iteracje wdrażania](docs/iteracje.md) – kolejność prac i warunki ukończenia
- [Luki w kontrakcie API](docs/luki-api.md) – uwagi dla zespołu backendu

## Stack technologiczny

| Obszar | Technologia |
|---|---|
| Aplikacja | React Native 0.88, Expo SDK 58, TypeScript |
| Platformy | Android 7.0+ (API 24); iOS możliwy później, niesprawdzony |
| Nawigacja | Expo Router |
| Pobieranie danych | TanStack Query |
| Komunikacja | REST API z odświeżaniem przez odpytywanie, bez WebSocketów w MVP |
| Baza lokalna | SQLite (`expo-sqlite`) |
| Testy | Jest |
| Logowanie | Keycloak, OIDC z PKCE – planowane |
| Mapa | MapLibre z podkładem OpenFreeMap |
| Pakiety | pnpm |

## Uruchomienie

Wymagania: Node.js 24, pnpm 10, JDK 17 lub 21, Android SDK oraz telefon z włączonym debugowaniem USB albo emulator.

1. Ustaw zmienne `ANDROID_HOME` (katalog Android SDK) i `JAVA_HOME` (JDK 17 lub 21, np. `jbr` z katalogu Android Studio).
2. Zainstaluj zależności i uruchom aplikację:

   ```sh
   pnpm install
   pnpm android
   ```

Pierwszy build trwa długo, bo pobiera narzędzia natywne Androida. Przy kolejnych zmianach w TypeScripcie wystarczy `pnpm start`.

Aplikacja **nie działa w Expo Go**, ponieważ mapa zawiera kod natywny.

| Polecenie | Działanie |
|---|---|
| `pnpm android` | buduje i uruchamia aplikację na Androidzie |
| `pnpm start` | uruchamia serwer deweloperski dla zainstalowanej aplikacji |
| `pnpm typecheck` | sprawdza typy; uruchamia się też w każdym pull requeście |
| `pnpm test` | uruchamia testy; działają też w każdym pull requeście |
| `pnpm api:types` | generuje typy API z kontraktu backendu |
| `pnpm dlx expo-doctor` | sprawdza zgodność zależności i konfiguracji |

Biblioteki Expo i natywne dodajemy przez `pnpm exec expo install <pakiet>`, które dobiera zgodną wersję. Katalogów `android/` i `ios/` nie edytujemy ani nie commitujemy: generuje je Expo na podstawie [`app.json`](app.json).

## Dane i kontrakt API

Do czasu podłączenia backendu trasy pochodzą z [`fake-driver-api.ts`](src/lib/api/fake-driver-api.ts). Pozostałe stany ekranów można obejrzeć, ustawiając zmienną w pliku `.env.local` i uruchamiając ponownie `pnpm start --clear`:

| `EXPO_PUBLIC_FAKE_API` | Efekt |
|---|---|
| brak | trasa ze scenariusza A |
| `empty` | pusta lista |
| `error` | błąd pobierania; widać trasy zapisane wcześniej w telefonie |

Pobrane trasy trafiają do bazy SQLite, a ekrany czytają z niej. Zmianę struktury bazy dodajemy jako nową migrację na końcu listy w [`migrations.ts`](src/lib/db/migrations.ts).

Pliku `src/lib/api/schema.d.ts` nie edytujemy ręcznie. Skrypt `api:types` w `package.json` wskazuje konkretny commit backendu. Po zmianie kontraktu aktualizujemy go i uruchamiamy `pnpm api:types`.

## Lokalizacja i praca w tle

- **Częstotliwość:** odczyt co 2 sekundy na potrzeby mapy, wysyłanie do backendu co **10 sekund** (planowane). Backend uznaje pozycję za aktualną przez 30 sekund.
- **Praca w tle:** usługa pierwszoplanowa z powiadomieniem odczytuje GPS także przy zablokowanym ekranie. Uruchamia ją kierowca, dlatego nie potrzebujemy uprawnienia do lokalizacji w tle.
- **Brak zasięgu:** zdarzenia trafiają do kolejki w SQLite i są wysyłane w kolejności zapisu po odzyskaniu połączenia. Pozycje GPS dołączą do niej później (iteracja 7).

## Mapa i trasy

- **Podkład:** OpenFreeMap, ten sam co we frontendzie. Nie wymaga klucza API. Adres stylu jest w [`map-style.ts`](src/features/map/map-style.ts).
- **Przebieg trasy:** pochodzi z backendu. Aplikacja sama nie wyznacza tras. W MVP backend zakłada linie proste, a użycie OSRM jest [propozycją do decyzji](docs/koncepcja.md#osrm).
- **Nawigacja głosowa:** poza zakresem, zapewni ją zewnętrzna aplikacja.
