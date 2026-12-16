import type { SQLiteDatabase } from 'expo-sqlite';

import { readTrips, saveProgress } from '../../lib/db/trip-repository';
import { applyAction, nextAction, type TripAction } from './trip-progress';

/**
 * Wykonuje akcję na stanie zapisanym w bazie, nie na tym z ekranu. Gdy stan już
 * się zmienił (np. drugie dotknięcie tego samego przycisku), nic nie robi.
 */
export function advanceTrip(db: SQLiteDatabase, tripId: string, action: TripAction) {
  db.withTransactionSync(() => {
    const trip = readTrips(db).find((item) => item.tripId === tripId);
    if (!trip) return;

    const progress = { status: trip.status, currentStepId: trip.currentStepId ?? null };
    if (nextAction(progress, trip.steps) !== action) return;
    saveProgress(db, tripId, applyAction(progress, trip.steps, action));
  });
}
