import { openDatabaseSync, type SQLiteDatabase } from 'expo-sqlite';

import { migrate } from './migrations';

let database: SQLiteDatabase | undefined;

/**
 * Jedno połączenie na całą aplikację, otwierane przy pierwszym użyciu.
 *
 * Używamy operacji synchronicznych: trwają milisekundy, a żaden inny kod nie
 * wejdzie w środek transakcji, co przy asynchronicznych jest możliwe.
 */
export function getDatabase(): SQLiteDatabase {
  if (!database) {
    const db = openDatabaseSync('driver.db');
    // Klucze obce są w SQLite domyślnie wyłączone i włącza się je dla połączenia.
    db.execSync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
    migrate(db);
    database = db;
  }
  return database;
}
