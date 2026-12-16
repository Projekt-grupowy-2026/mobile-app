import type { SQLiteDatabase } from 'expo-sqlite';

import { addOutboxItem } from '../../lib/db/outbox-repository';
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
    const next = applyAction(progress, trip.steps, action);
    saveProgress(db, tripId, next);

    // Ta sama transakcja: zmiana stanu i zdarzenia zapisują się razem albo wcale.
    const event = { tripId, occurredAt: new Date().toISOString() };
    if (action === 'START_TRIP') addOutboxItem(db, { ...event, type: 'TRIP_START' });
    if (progress.currentStepId) {
      addOutboxItem(db, { ...event, type: 'STEP_FINISH', stepId: progress.currentStepId });
    }
    if (next.currentStepId) {
      addOutboxItem(db, { ...event, type: 'STEP_START', stepId: next.currentStepId });
    }
    if (action === 'FINISH_TRIP') addOutboxItem(db, { ...event, type: 'TRIP_FINISH' });
  });
}
