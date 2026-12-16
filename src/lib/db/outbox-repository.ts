import type { SQLiteDatabase } from 'expo-sqlite';

import type { NewOutboxItem, OutboxItem } from '../api/driver-api';

type OutboxRow = {
  id: number;
  trip_id: string;
  type: OutboxItem['type'];
  occurred_at: string;
  step_id: string | null;
  latitude: number | null;
  longitude: number | null;
  speed_kmh: number | null;
};

export function addOutboxItem(db: SQLiteDatabase, item: NewOutboxItem) {
  db.runSync(
    'INSERT INTO outbox (trip_id, type, occurred_at, step_id, latitude, longitude, speed_kmh) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [
      item.tripId,
      item.type,
      item.occurredAt,
      'stepId' in item ? item.stepId : null,
      'latitude' in item ? item.latitude : null,
      'longitude' in item ? item.longitude : null,
      'speedKmh' in item ? item.speedKmh : null,
    ],
  );
}

function toItem(row: OutboxRow): OutboxItem {
  const base = { id: row.id, tripId: row.trip_id, occurredAt: row.occurred_at };
  if (row.type === 'LOCATION') {
    return {
      ...base,
      type: row.type,
      latitude: row.latitude!,
      longitude: row.longitude!,
      speedKmh: row.speed_kmh,
    };
  }
  if (row.type === 'STEP_START' || row.type === 'STEP_FINISH') {
    return { ...base, type: row.type, stepId: row.step_id! };
  }
  return { ...base, type: row.type };
}

/** Najstarszy wpis do wysłania. Odrzucone przez serwer są pomijane. */
export function oldestPending(db: SQLiteDatabase): OutboxItem | null {
  const row = db.getFirstSync<OutboxRow>(
    'SELECT * FROM outbox WHERE rejected_status IS NULL ORDER BY id LIMIT 1',
  );
  return row ? toItem(row) : null;
}

export function countPending(db: SQLiteDatabase): number {
  return db.getFirstSync<{ count: number }>(
    'SELECT COUNT(*) AS count FROM outbox WHERE rejected_status IS NULL',
  )!.count;
}

export function removeOutboxItem(db: SQLiteDatabase, id: number) {
  db.runSync('DELETE FROM outbox WHERE id = ?', [id]);
}

export function markRejected(db: SQLiteDatabase, id: number, status: number) {
  db.runSync('UPDATE outbox SET rejected_status = ? WHERE id = ?', [status, id]);
}
