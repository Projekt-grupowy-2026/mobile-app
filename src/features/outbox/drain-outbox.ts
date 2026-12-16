import type { SQLiteDatabase } from 'expo-sqlite';

import type { OutboxItem } from '../../lib/api/driver-api';
import { markRejected, oldestPending, removeOutboxItem } from '../../lib/db/outbox-repository';

export type DrainResult = 'empty' | 'retry-later' | 'conflict';

/** Zwraca status HTTP albo `null`, gdy nie ma połączenia. */
export type SendItem = (item: OutboxItem) => Promise<number | null>;

const isTemporary = (status: number) =>
  status === 401 || status === 408 || status === 429 || status >= 500;

/** Zadanie w tle i ekran mogą wywołać wysyłanie naraz. Działa tylko jedno. */
export function createOutboxDrain(
  getDb: () => SQLiteDatabase,
  send: SendItem,
  onChange: () => void = () => {},
) {
  let running: Promise<DrainResult> | null = null;

  async function drain(): Promise<DrainResult> {
    const db = getDb();
    for (;;) {
      const item = oldestPending(db);
      if (!item) return 'empty';

      let status: number | null;
      try {
        status = await send(item);
      } catch {
        status = null;
      }
      if (status === null || isTemporary(status)) return 'retry-later';

      if (status < 300) {
        removeOutboxItem(db, item.id);
      } else if (item.type === 'LOCATION') {
        markRejected(db, item.id, status); // odrzucona próbka nie blokuje kolejnych
      } else {
        return 'conflict';
      }
      onChange();
    }
  }

  return function drainOutbox(): Promise<DrainResult> {
    running ??= drain().finally(() => {
      running = null;
    });
    return running;
  };
}
