import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';

import { toLocationSample } from './location-sample';
import { trackingStore } from './tracking-store';

const LOCATION_TASK = 'driver-location';

/** Odczyt co 2 s daje płynny znacznik na mapie. Do backendu trafi próbka co 10 s. */
export const LOCATION_READ_INTERVAL_MS = 2_000;

TaskManager.defineTask<{ locations: Location.LocationObject[] }>(
  LOCATION_TASK,
  async ({ data, error }) => {
    if (error) {
      console.warn('Błąd odczytu lokalizacji:', error.message);
      return;
    }
    // System może dostarczyć kilka pozycji naraz.
    // Tu w następnym etapie trafi zapis do trwałej kolejki.
    for (const location of data.locations) {
      trackingStore.addSample(toLocationSample(location));
    }
  },
);

/**
 * Uruchamia odczyt GPS w usłudze pierwszoplanowej. Wymaga uprawnienia do
 * lokalizacji i wywołania, gdy aplikacja jest na ekranie.
 */
export async function startLocationUpdates() {
  await Location.startLocationUpdatesAsync(LOCATION_TASK, {
    accuracy: Location.Accuracy.BestForNavigation,
    timeInterval: LOCATION_READ_INTERVAL_MS,
    distanceInterval: 0,
    showsBackgroundLocationIndicator: true,
    pausesUpdatesAutomatically: false,
    activityType: Location.ActivityType.AutomotiveNavigation,
    foregroundService: {
      notificationTitle: 'Udostępniasz lokalizację',
      notificationBody: 'Dyspozytor widzi pozycję pojazdu w trakcie przejazdu.',
      killServiceOnDestroy: false,
    },
  });
  trackingStore.setActive(true);
}

export async function stopLocationUpdates() {
  if (await Location.hasStartedLocationUpdatesAsync(LOCATION_TASK)) {
    await Location.stopLocationUpdatesAsync(LOCATION_TASK);
  }
  trackingStore.setActive(false);
}

/** Po ponownym otwarciu aplikacji odczytuje, czy śledzenie nadal trwa. */
export async function restoreTrackingState() {
  trackingStore.setActive(await Location.hasStartedLocationUpdatesAsync(LOCATION_TASK));
}
