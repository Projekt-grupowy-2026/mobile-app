import type { components, operations } from './schema';

export type ExecutionStatus = components['schemas']['ExecutionStatus'];
export type RoutePoint = components['schemas']['RoutePoint'];
export type StopType = NonNullable<RoutePoint['stopType']>;

type AssignedRoute =
  operations['listMyAssignedRoutes']['responses'][200]['content']['application/json']['items'][number];

/**
 * Kroków trasy nie ma jeszcze w kontrakcie. Kształt pochodzi z propozycji
 * w docs/luki-api.md (luka 1). Gdy backend ją przyjmie, typy zastąpią wygenerowane.
 */
type TripStepBase = {
  id: string;
  sequence: number;
  plannedDurationSeconds: number;
};

export type SegmentStep = TripStepBase & {
  stepType: 'SEGMENT';
  fromPointId: string;
  toPointId: string;
  plannedDistanceMeters: number;
  plannedArrivalAt: string;
};

export type StopStep = TripStepBase & {
  stepType: 'STOP';
  pointId: string;
  stopType: StopType;
  plannedStartAt: string;
};

export type TripStep = SegmentStep | StopStep;

/** Przejazd przydzielony kierowcy. `status` i `steps` wykraczają poza kontrakt (luki 1 i 2). */
export type AssignedTrip = AssignedRoute & {
  status: ExecutionStatus;
  steps: TripStep[];
};

/** Zdarzenie lub próbka czekające w telefonie na wysłanie. */
export type NewOutboxItem = { tripId: string; occurredAt: string } & (
  | { type: 'TRIP_START' | 'TRIP_FINISH' }
  | { type: 'STEP_START' | 'STEP_FINISH'; stepId: string }
  | { type: 'LOCATION'; latitude: number; longitude: number; speedKmh: number | null }
);

export type OutboxItem = NewOutboxItem & { id: number };

export interface DriverApi {
  listAssignedTrips(): Promise<AssignedTrip[]>;
  /** Zwraca status HTTP albo `null`, gdy nie ma połączenia. */
  sendOutboxItem(item: OutboxItem): Promise<number | null>;
}
