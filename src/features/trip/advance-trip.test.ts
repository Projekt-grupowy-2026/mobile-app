import type { SQLiteDatabase } from 'expo-sqlite';

import type { AssignedTrip } from '../../lib/api/driver-api';
import { fakeDriverApi } from '../../lib/api/fake-driver-api';
import { migrate } from '../../lib/db/migrations';
import { openTestDatabase } from '../../lib/db/test-database';
import { readTrips, replaceTrips } from '../../lib/db/trip-repository';
import { advanceTrip } from './advance-trip';

let db: SQLiteDatabase;
let sample: AssignedTrip;

beforeAll(async () => {
  [sample] = await fakeDriverApi.listAssignedTrips();
});

beforeEach(() => {
  db = openTestDatabase();
  db.execSync('PRAGMA foreign_keys = ON');
  migrate(db);
  replaceTrips(db, [sample]);
});

const read = () => readTrips(db)[0];

it('zapisuje postęp, który przetrwa ponowne pobranie tras', () => {
  advanceTrip(db, sample.tripId, 'START_TRIP');
  replaceTrips(db, [sample]);
  expect(read()).toMatchObject({ status: 'IN_PROGRESS', currentStepId: sample.steps[0].id });
});

it('ignoruje powtórzoną akcję', () => {
  advanceTrip(db, sample.tripId, 'START_TRIP');
  advanceTrip(db, sample.tripId, 'START_TRIP');
  expect(read().currentStepId).toBe(sample.steps[0].id);
});

it('nie zapisuje niczego dla nieznanego przejazdu', () => {
  advanceTrip(db, 'brak', 'START_TRIP');
  expect(db.getAllSync('SELECT * FROM trip_progress')).toEqual([]);
});

const events = () =>
  db.getAllSync<{ type: string }>('SELECT type FROM outbox ORDER BY id').map((row) => row.type);

it('dopisuje do kolejki zdarzenia w kolejności całego przejazdu', () => {
  const actions = ['START_TRIP', 'START_STOP', 'FINISH_STOP', 'START_STOP', 'FINISH_STOP', 'FINISH_TRIP'] as const;
  actions.forEach((action) => advanceTrip(db, sample.tripId, action));

  const change = ['STEP_FINISH', 'STEP_START'];
  expect(events()).toEqual([
    'TRIP_START',
    'STEP_START',
    ...change,
    ...change,
    ...change,
    ...change,
    'STEP_FINISH',
    'TRIP_FINISH',
  ]);
});

it('gdy nie da się zapisać zdarzenia, nie zmienia też stanu', () => {
  db.execSync("CREATE TRIGGER fail BEFORE INSERT ON outbox BEGIN SELECT RAISE(ABORT, 'x'); END");
  expect(() => advanceTrip(db, sample.tripId, 'START_TRIP')).toThrow();
  expect(read().status).toBe('PLANNED');
});
