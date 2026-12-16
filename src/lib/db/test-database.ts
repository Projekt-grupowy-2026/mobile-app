import { DatabaseSync, type SQLInputValue } from 'node:sqlite';

import type { SQLiteDatabase } from 'expo-sqlite';

/**
 * Baza w pamięci do testów. Ten sam silnik SQLite co w telefonie, ale z Node.js,
 * bo `expo-sqlite` wymaga kodu natywnego. Odtwarza tylko używane metody.
 */
export function openTestDatabase(): SQLiteDatabase {
  // Wyłączamy klucze obce, bo Node włącza je domyślnie, a expo-sqlite nie.
  const db = new DatabaseSync(':memory:', { enableForeignKeyConstraints: false });

  const fake = {
    execSync: (sql: string) => db.exec(sql),
    runSync: (sql: string, params: SQLInputValue[] = []) => db.prepare(sql).run(...params),
    getAllSync: (sql: string, params: SQLInputValue[] = []) => db.prepare(sql).all(...params),
    getFirstSync: (sql: string, params: SQLInputValue[] = []) =>
      db.prepare(sql).get(...params) ?? null,
    withTransactionSync: (task: () => void) => {
      db.exec('BEGIN');
      try {
        task();
        db.exec('COMMIT');
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
    },
  };
  return fake as unknown as SQLiteDatabase;
}
