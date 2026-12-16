import type { SQLiteDatabase } from 'expo-sqlite';

import { migrate } from '../../lib/db/migrations';
import { addOutboxItem, countPending } from '../../lib/db/outbox-repository';
import { openTestDatabase } from '../../lib/db/test-database';
import { createOutboxDrain, type SendItem } from './drain-outbox';

const occurredAt = '2026-12-16T10:00:00Z';
let db: SQLiteDatabase;

beforeEach(() => {
  db = openTestDatabase();
  migrate(db);
  addOutboxItem(db, { tripId: 't', type: 'TRIP_START', occurredAt });
  addOutboxItem(db, { tripId: 't', type: 'STEP_START', stepId: 's', occurredAt });
});

const drainWith = (send: SendItem) => createOutboxDrain(() => db, send)();

it('wysyła wpisy po kolei i je usuwa', async () => {
  const sent: string[] = [];
  const result = await drainWith(async (item) => {
    sent.push(item.type);
    return 204;
  });
  expect(result).toBe('empty');
  expect(sent).toEqual(['TRIP_START', 'STEP_START']);
  expect(countPending(db)).toBe(0);
});

it.each([null, 401, 408, 429, 500])('zostawia wpisy do ponowienia przy statusie %s', async (status) => {
  expect(await drainWith(async () => status)).toBe('retry-later');
  expect(countPending(db)).toBe(2);
});

it('traktuje wyjątek wysyłania jak brak sieci', async () => {
  const send = async () => {
    throw new Error('sieć');
  };
  expect(await drainWith(send)).toBe('retry-later');
  expect(countPending(db)).toBe(2);
});

it('po odrzuconym zdarzeniu (409) zatrzymuje kolejkę', async () => {
  const send = jest.fn(async () => 409);
  expect(await drainWith(send)).toBe('conflict');
  expect(send).toHaveBeenCalledTimes(1);
  expect(countPending(db)).toBe(2);
});

it('odrzuconą próbkę (409) pomija i wysyła dalej', async () => {
  db.runSync('DELETE FROM outbox');
  addOutboxItem(db, {
    tripId: 't',
    type: 'LOCATION',
    latitude: 54.3,
    longitude: 18.7,
    speedKmh: null,
    occurredAt,
  });
  addOutboxItem(db, { tripId: 't', type: 'TRIP_FINISH', occurredAt });

  const result = await drainWith(async (item) => (item.type === 'LOCATION' ? 409 : 204));
  expect(result).toBe('empty');
  expect(db.getAllSync('SELECT type, rejected_status FROM outbox')).toEqual([
    { type: 'LOCATION', rejected_status: 409 },
  ]);
});

it('przy dwóch równoczesnych wywołaniach wysyła każdy wpis raz', async () => {
  const send = jest.fn(async () => 204);
  const drain = createOutboxDrain(() => db, send);
  await Promise.all([drain(), drain()]);
  expect(send).toHaveBeenCalledTimes(2);
});
