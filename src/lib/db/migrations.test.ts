import type { SQLiteDatabase } from 'expo-sqlite';

import { migrate, MIGRATIONS } from './migrations';
import { openTestDatabase } from './test-database';

const version = (db: SQLiteDatabase) =>
  db.getFirstSync<{ user_version: number }>('PRAGMA user_version')!.user_version;

const tables = (db: SQLiteDatabase) =>
  db
    .getAllSync<{ name: string }>(
      "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name",
    )
    .map((row) => row.name);

describe('migrate', () => {
  it('tworzy tabele w pustej bazie i zapisuje wersję', () => {
    const db = openTestDatabase();
    migrate(db);
    expect(tables(db)).toEqual(['outbox', 'trip', 'trip_progress', 'trip_step']);
    expect(version(db)).toBe(MIGRATIONS.length);
  });

  it('nie wykonuje ponownie wykonanych migracji', () => {
    const db = openTestDatabase();
    migrate(db);
    expect(() => migrate(db)).not.toThrow();
  });

  it('wykonuje tylko brakujące migracje i zachowuje dane', () => {
    const db = openTestDatabase();
    const first = 'CREATE TABLE a (x INTEGER); INSERT INTO a VALUES (1);';
    migrate(db, [first]);
    migrate(db, [first, 'ALTER TABLE a ADD COLUMN y INTEGER DEFAULT 2;']);
    expect(db.getAllSync('SELECT x, y FROM a')).toEqual([{ x: 1, y: 2 }]);
    expect(version(db)).toBe(2);
  });

  it('wycofuje w całości migrację, która się nie udała', () => {
    const db = openTestDatabase();
    const migrations = ['CREATE TABLE a (x INTEGER);', 'CREATE TABLE b (x INTEGER); BŁĄD;'];
    expect(() => migrate(db, migrations)).toThrow();
    expect(tables(db)).toEqual(['a']);
    expect(version(db)).toBe(1);
  });

  it('odmawia pracy na bazie z nowszej wersji aplikacji', () => {
    const db = openTestDatabase();
    db.execSync(`PRAGMA user_version = ${MIGRATIONS.length + 1}`);
    expect(() => migrate(db)).toThrow('Baza ma wersję');
  });
});

describe('tabela outbox', () => {
  const insert = (db: SQLiteDatabase, type: string, columns = '', values = '') =>
    db.runSync(
      `INSERT INTO outbox (trip_id, occurred_at, type${columns}) VALUES ('t', '2026-12-11T10:00:00Z', ?${values})`,
      [type],
    );

  function openMigrated() {
    const db = openTestDatabase();
    migrate(db);
    return db;
  }

  it('przyjmuje każdy rodzaj poprawnego wpisu', () => {
    const db = openMigrated();
    insert(db, 'TRIP_START');
    insert(db, 'STEP_START', ', step_id', ", 's'");
    insert(db, 'LOCATION', ', latitude, longitude', ', 54.3, 18.7'); // prędkość może być nieznana
    expect(db.getAllSync('SELECT id FROM outbox')).toHaveLength(3);
  });

  it.each([
    ['nieznany rodzaj', 'UNKNOWN', '', ''],
    ['krok bez identyfikatora', 'STEP_FINISH', '', ''],
    ['przejazd z identyfikatorem kroku', 'TRIP_START', ', step_id', ", 's'"],
    ['próbka bez pozycji', 'LOCATION', '', ''],
    ['próbka bez długości geograficznej', 'LOCATION', ', latitude', ', 54.3'],
  ])('odrzuca: %s', (_, type, columns, values) => {
    expect(() => insert(openMigrated(), type, columns, values)).toThrow('CHECK constraint failed');
  });

  it('nie używa ponownie numeru usuniętego wpisu', () => {
    const db = openMigrated();
    insert(db, 'TRIP_START');
    db.runSync('DELETE FROM outbox');
    insert(db, 'TRIP_FINISH');
    expect(db.getFirstSync('SELECT id FROM outbox')).toEqual({ id: 2 });
  });
});
