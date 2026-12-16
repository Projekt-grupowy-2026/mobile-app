# Środowisko i uruchomienie

Wersje według stanu na 2026-12-11. Źródłem prawdy są [`package.json`](../package.json) i `pnpm-lock.yaml`.

## Stack technologiczny

| Obszar | Technologia | Wersja |
|---|---|---|
| Język | TypeScript | 6.0 |
| Aplikacja | React Native, React | 0.88, 19.3 |
| Platforma | Expo SDK | 58 |
| Nawigacja | Expo Router | 58 |
| Pobieranie danych | TanStack Query | 5 |
| Typy API | `openapi-typescript`, z kontraktu backendu | 7 |
| Mapa | MapLibre React Native z podkładem OpenFreeMap | 11 |
| Baza lokalna | `expo-sqlite` | 58 |
| Testy | Jest, `jest-expo` | 30, 58 |
| Stan sieci | `expo-network` | 58 |
| GPS w tle | `expo-location`, `expo-task-manager` | 58 |
| CI | GitHub Actions: instalacja, sprawdzenie typów i testy | – |

Planowane: logowanie przez Keycloak (iteracja 5). Szczegóły są w [iteracjach](iteracje.md).

## Wymagane narzędzia

| Narzędzie | Wersja |
|---|---|
| Node.js | 24 |
| pnpm | 10 |
| JDK | 17 lub 21, np. `jbr` z Android Studio |
| Android SDK | platforma 37, build-tools 37.0.0, NDK 27.1 |
| Urządzenie | emulator albo telefon z Androidem 7.0 lub nowszym (API 24) |

Aplikacja nie działa w Expo Go, ponieważ mapa zawiera kod natywny.

## Pierwsze uruchomienie (Windows, PowerShell)

Polecenia wykonujemy w katalogu repozytorium. Ścieżki zakładają domyślną instalację Android Studio.

1. Ustaw zmienne środowiskowe. Działają tylko w bieżącym oknie konsoli.

   ```powershell
   $env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
   $env:JAVA_HOME = "C:\Program Files\Android\Android Studio\jbr"
   ```

2. Podłącz telefon z włączonym debugowaniem USB albo uruchom emulator w osobnym oknie. Pierwsze polecenie wypisuje nazwy dostępnych emulatorów.

   ```powershell
   & "$env:LOCALAPPDATA\Android\Sdk\emulator\emulator.exe" -list-avds
   & "$env:LOCALAPPDATA\Android\Sdk\emulator\emulator.exe" -avd <nazwa>
   ```

3. Zainstaluj zależności, a potem zbuduj i uruchom aplikację.

   ```powershell
   pnpm install
   pnpm android
   ```

Pierwszy build może potrwać kilkanaście minut. Aplikacja otworzy się sama.

## Codzienna praca

Ustaw zmienne i uruchom urządzenie (kroki 1 i 2), a następnie wykonaj `pnpm start` i naciśnij `a`. Serwer zatrzymuje `Ctrl+C`.

`pnpm install` i `pnpm android` powtarzamy po dodaniu biblioteki z kodem natywnym.

## Typowe problemy

| Objaw | Rozwiązanie |
|---|---|
| Build zgłasza brak katalogu biblioteki w `node_modules` | Usuń generowany katalog poleceniem `Remove-Item -Recurse -Force android` i ponów `pnpm android` |
| `pnpm install` trwa bardzo długo albo kończy się błędem `ENOENT` w katalogu `…_tmp_…` | Zatrzymaj serwer `pnpm start` lub `pnpm android`, który blokuje pliki w `node_modules`, i ponów polecenie |
| Build zgłasza nieobsługiwaną wersję Javy | Sprawdź, czy `JAVA_HOME` wskazuje JDK 17 lub 21 |
| `Port 8081 is being used by another process` | Zamknij wcześniej uruchomiony serwer `pnpm start` |
