import type { SQLiteDatabase } from 'expo-sqlite';

/**
 * Migracje w kolejności wykonywania. Numer ostatniej wykonanej przechowuje sama
 * baza (`PRAGMA user_version`).
 *
 * Wydanej migracji nie zmieniamy, dodajemy następną. Gdy w nowej wersji zmieni się
 * kształt `AssignedRoute` lub `TripStep`, migracja musi poprawić albo usunąć kolumny
 * `*_json`, bo po aktualizacji bez zasięgu aplikacja odczyta plan w starym kształcie.
 */
export const MIGRATIONS: readonly string[] = [
  `
  CREATE TABLE trip (
    id TEXT PRIMARY KEY NOT NULL,
    position INTEGER NOT NULL,
    assignment_id TEXT NOT NULL,
    status TEXT NOT NULL,
    route_json TEXT NOT NULL
  );

  -- Krok należy do trasy, a tę samą trasę może mieć kilka przejazdów,
  -- więc samo id kroku nie jest unikalne.
  CREATE TABLE trip_step (
    trip_id TEXT NOT NULL REFERENCES trip (id) ON DELETE CASCADE,
    id TEXT NOT NULL,
    sequence INTEGER NOT NULL,
    step_json TEXT NOT NULL,
    PRIMARY KEY (trip_id, id)
  );

  -- Bez klucza obcego do trip: niewysłane wpisy muszą przetrwać zniknięcie
  -- przejazdu z listy. AUTOINCREMENT nie używa ponownie numerów, więc id
  -- wyznacza kolejność wysyłania.
  CREATE TABLE outbox (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    trip_id TEXT NOT NULL,
    type TEXT NOT NULL CHECK (
      type IN ('TRIP_START', 'TRIP_FINISH', 'STEP_START', 'STEP_FINISH', 'LOCATION')
    ),
    occurred_at TEXT NOT NULL,
    step_id TEXT,
    latitude REAL,
    longitude REAL,
    speed_kmh REAL,
    rejected_status INTEGER,
    CHECK ((type IN ('STEP_START', 'STEP_FINISH')) = (step_id IS NOT NULL)),
    CHECK ((type = 'LOCATION') = (latitude IS NOT NULL AND longitude IS NOT NULL))
  );
  `,
  // Postęp przejazdu zapisany na telefonie. Bez klucza obcego do trip, żeby
  // przetrwał ponowne pobranie tras.
  `
  CREATE TABLE trip_progress (
    trip_id TEXT PRIMARY KEY NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('IN_PROGRESS', 'COMPLETED')),
    step_id TEXT,
    CHECK ((status = 'IN_PROGRESS') = (step_id IS NOT NULL))
  );
  `,
];

/** Każda migracja wykonuje się w całości albo wcale, razem ze zmianą numeru wersji. */
export function migrate(db: SQLiteDatabase, migrations = MIGRATIONS) {
  const version = db.getFirstSync<{ user_version: number }>('PRAGMA user_version')!.user_version;
  if (version > migrations.length) {
    throw new Error(`Baza ma wersję ${version}, a aplikacja zna tylko ${migrations.length}`);
  }

  for (let next = version; next < migrations.length; next++) {
    db.withTransactionSync(() => {
      db.execSync(migrations[next]);
      db.execSync(`PRAGMA user_version = ${next + 1}`);
    });
  }
}
