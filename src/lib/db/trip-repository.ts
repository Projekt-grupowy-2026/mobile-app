import type { SQLiteDatabase } from 'expo-sqlite';

import type { AssignedTrip, TripStep } from '../api/driver-api';

type TripRow = { id: string; assignment_id: string; status: string; route_json: string };
type StepRow = { trip_id: string; step_json: string };

/** Zastępuje zapisane przejazdy listą z serwera. Przejazdy spoza listy znikają. */
export function replaceTrips(db: SQLiteDatabase, trips: AssignedTrip[]) {
  db.withTransactionSync(() => {
    db.runSync('DELETE FROM trip');
    trips.forEach((trip, position) => {
      db.runSync(
        'INSERT INTO trip (id, position, assignment_id, status, route_json) VALUES (?, ?, ?, ?, ?)',
        [trip.tripId, position, trip.assignmentId, trip.status, JSON.stringify(trip.route)],
      );
      for (const step of trip.steps) {
        db.runSync('INSERT INTO trip_step (trip_id, id, sequence, step_json) VALUES (?, ?, ?, ?)', [
          trip.tripId,
          step.id,
          step.sequence,
          JSON.stringify(step),
        ]);
      }
    });
  });
}

/** Przejazdy w kolejności z serwera, każdy z krokami według `sequence`. */
export function readTrips(db: SQLiteDatabase): AssignedTrip[] {
  const stepsByTrip = new Map<string, TripStep[]>();
  for (const row of db.getAllSync<StepRow>('SELECT trip_id, step_json FROM trip_step ORDER BY sequence')) {
    const steps = stepsByTrip.get(row.trip_id) ?? [];
    steps.push(JSON.parse(row.step_json) as TripStep);
    stepsByTrip.set(row.trip_id, steps);
  }

  return db
    .getAllSync<TripRow>('SELECT id, assignment_id, status, route_json FROM trip ORDER BY position')
    .map((row) => ({
      tripId: row.id,
      assignmentId: row.assignment_id,
      status: row.status as AssignedTrip['status'],
      route: JSON.parse(row.route_json) as AssignedTrip['route'],
      steps: stepsByTrip.get(row.id) ?? [],
    }));
}
