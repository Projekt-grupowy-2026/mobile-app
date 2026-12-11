import { queryOptions, useQuery } from '@tanstack/react-query';

import { fakeDriverApi } from '../../lib/api/fake-driver-api';

const assignedTripsQuery = queryOptions({
  queryKey: ['assigned-trips'],
  queryFn: () => fakeDriverApi.listAssignedTrips(),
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
