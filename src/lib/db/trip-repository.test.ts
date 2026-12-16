import type { SQLiteDatabase } from 'expo-sqlite';

import type { AssignedTrip } from '../api/driver-api';
import { fakeDriverApi } from '../api/fake-driver-api';
import { migrate } from './migrations';
import { openTestDatabase } from './test-database';
import { readTrips, replaceTrips } from './trip-repository';

let db: SQLiteDatabase;
let sample: AssignedTrip;

beforeAll(async () => {
  [sample] = await fakeDriverApi.listAssignedTrips();
});

beforeEach(() => {
  db = openTestDatabase();
  db.execSync('PRAGMA foreign_keys = ON');
  migrate(db);
});

it('odczytuje dokładnie to, co zapisano', () => {
  replaceTrips(db, [sample]);
  expect(readTrips(db)).toEqual([sample]);
});

it('zachowuje kolejność przejazdów z serwera i porządkuje kroki', () => {
  const second = { ...sample, tripId: 'a', steps: [...sample.steps].reverse() };
  replaceTrips(db, [sample, second]);

  const trips = readTrips(db);
  expect(trips.map((trip) => trip.tripId)).toEqual([sample.tripId, 'a']);
  expect(trips[1].steps).toEqual(sample.steps);
});

it('pozwala dwóm przejazdom mieć tę samą trasę i te same kroki', () => {
  replaceTrips(db, [sample, { ...sample, tripId: 'drugi' }]);
  expect(readTrips(db).map((trip) => trip.steps.length)).toEqual([5, 5]);
});

it('usuwa przejazdy spoza listy razem z krokami', () => {
  replaceTrips(db, [sample]);
  replaceTrips(db, []);
  expect(readTrips(db)).toEqual([]);
  expect(db.getAllSync('SELECT * FROM trip_step')).toEqual([]);
});

it('nie usuwa niewysłanych wpisów przejazdu, który zniknął z listy', () => {
  replaceTrips(db, [sample]);
  db.runSync("INSERT INTO outbox (trip_id, type, occurred_at) VALUES (?, 'TRIP_START', '2026-12-11T10:00:00Z')", [
    sample.tripId,
  ]);
  replaceTrips(db, []);
  expect(db.getAllSync('SELECT * FROM outbox')).toHaveLength(1);
});

it('po błędzie zapisu zostawia poprzednie dane', () => {
  replaceTrips(db, [sample]);
  expect(() => replaceTrips(db, [{ ...sample, tripId: 'x' }, { ...sample, tripId: 'x' }])).toThrow();
  expect(readTrips(db)).toEqual([sample]);
});

it('traktuje treść z serwera jako dane, a nie SQL', () => {
  const malicious = "'); DROP TABLE trip; --";
  const trip = { ...sample, tripId: malicious, route: { ...sample.route, name: malicious } };
  replaceTrips(db, [trip]);
  expect(readTrips(db)).toEqual([trip]);
});
