import { queryOptions, useQuery } from '@tanstack/react-query';

import { fakeDriverApi } from '../../lib/api/fake-driver-api';
import { getDatabase } from '../../lib/db/database';
import { readTrips, replaceTrips } from '../../lib/db/trip-repository';

/**
 * Ekrany zawsze dostają dane z bazy lokalnej: najpierw ostatnio zapisane, a po
 * udanym pobraniu nowe. Gdy pobranie się nie uda, zapisane dane zostają.
 */
export const assignedTripsQuery = queryOptions({
  queryKey: ['assigned-trips'],
  queryFn: async () => {
    const trips = await fakeDriverApi.listAssignedTrips();
    const db = getDatabase();
    replaceTrips(db, trips);
    return readTrips(db);
  },
  // Pusta baza to brak danych, a nie pusta lista, więc ekran pokaże ładowanie.
  initialData: () => {
    const trips = readTrips(getDatabase());
    return trips.length > 0 ? trips : undefined;
  },
  // Zapisane dane są od razu nieaktualne, więc pobranie rusza przy wejściu na ekran.
  initialDataUpdatedAt: 0,
});

export function useAssignedTrips() {
  return useQuery(assignedTripsQuery);
}

/** Backend nie ma odczytu pojedynczego przejazdu dla kierowcy, więc wybieramy go z listy. */
export function useAssignedTrip(tripId: string) {
  return useQuery({
    ...assignedTripsQuery,
    select: (trips) => trips.find((trip) => trip.tripId === tripId) ?? null,
  });
}
