import type { AssignedTrip, DriverApi } from './driver-api';

const RESPONSE_DELAY_MS = 600;

const PORT_START = 'a0000000-0000-4000-8000-000000000001';
const WAREHOUSE_1 = 'a0000000-0000-4000-8000-000000000002';
const WAREHOUSE_2 = 'a0000000-0000-4000-8000-000000000003';
const PORT_END = 'a0000000-0000-4000-8000-000000000004';

/** Dzisiejsza data o podanej godzinie, żeby przykładowa trasa była zawsze aktualna. */
function today(hours: number, minutes: number): string {
  const date = new Date();
  date.setHours(hours, minutes, 0, 0);
  return date.toISOString();
}

/** Scenariusz A z docs/README.md: Port → Magazyn 1 → Magazyn 2 → Port. */
function scenarioA(): AssignedTrip {
  return {
    tripId: 'b0000000-0000-4000-8000-000000000001',
    assignmentId: 'c0000000-0000-4000-8000-000000000001',
    status: 'PLANNED',
    route: {
      id: 'd0000000-0000-4000-8000-000000000001',
      name: 'Rozwóz z portu do magazynów',
      status: 'ASSIGNED',
      plannedStartAt: today(8, 0),
      startPointName: 'Port Gdańsk',
      startAt: today(8, 0),
      endPointName: 'Port Gdańsk',
      endAt: today(12, 5),
      createdAt: today(6, 0),
      updatedAt: today(6, 0),
      points: [
        {
          id: PORT_START,
          sequence: 1,
          pointType: 'START',
          name: 'Port Gdańsk',
          location: { latitude: 54.3806, longitude: 18.7106 },
        },
        {
          id: WAREHOUSE_1,
          sequence: 2,
          pointType: 'STOP',
          name: 'Magazyn 1, Tczew',
          location: { latitude: 54.0924, longitude: 18.7779 },
          stopType: 'UNLOADING',
        },
        {
          id: WAREHOUSE_2,
          sequence: 3,
          pointType: 'STOP',
          name: 'Magazyn 2, Elbląg',
          location: { latitude: 54.1561, longitude: 19.4045 },
          stopType: 'UNLOADING',
        },
        {
          id: PORT_END,
          sequence: 4,
          pointType: 'END',
          name: 'Port Gdańsk',
          location: { latitude: 54.3806, longitude: 18.7106 },
        },
      ],
    },
    steps: [
      {
        id: 'e0000000-0000-4000-8000-000000000001',
        sequence: 1,
        stepType: 'SEGMENT',
        fromPointId: PORT_START,
        toPointId: WAREHOUSE_1,
        plannedDistanceMeters: 41_000,
        plannedDurationSeconds: 50 * 60,
        plannedArrivalAt: today(8, 50),
      },
      {
        id: 'e0000000-0000-4000-8000-000000000002',
        sequence: 2,
        stepType: 'STOP',
        pointId: WAREHOUSE_1,
        stopType: 'UNLOADING',
        plannedStartAt: today(8, 50),
        plannedDurationSeconds: 30 * 60,
      },
      {
        id: 'e0000000-0000-4000-8000-000000000003',
        sequence: 3,
        stepType: 'SEGMENT',
        fromPointId: WAREHOUSE_1,
        toPointId: WAREHOUSE_2,
        plannedDistanceMeters: 58_000,
        plannedDurationSeconds: 65 * 60,
        plannedArrivalAt: today(10, 25),
      },
      {
        id: 'e0000000-0000-4000-8000-000000000004',
        sequence: 4,
        stepType: 'STOP',
        pointId: WAREHOUSE_2,
        stopType: 'UNLOADING',
        plannedStartAt: today(10, 25),
        plannedDurationSeconds: 20 * 60,
      },
      {
        id: 'e0000000-0000-4000-8000-000000000005',
        sequence: 5,
        stepType: 'SEGMENT',
        fromPointId: WAREHOUSE_2,
        toPointId: PORT_END,
        plannedDistanceMeters: 65_000,
        plannedDurationSeconds: 80 * 60,
        plannedArrivalAt: today(12, 5),
      },
    ],
  };
}

/** Dane przykładowe do czasu podłączenia backendu (iteracja 6). */
export const fakeDriverApi: DriverApi = {
  async sendOutboxItem() {
    await new Promise((resolve) => setTimeout(resolve, RESPONSE_DELAY_MS));
    return process.env.EXPO_PUBLIC_FAKE_API === 'error' ? 500 : 204;
  },

  async listAssignedTrips() {
    await new Promise((resolve) => setTimeout(resolve, RESPONSE_DELAY_MS));

    // Pozwala obejrzeć pozostałe stany ekranu bez zmian w kodzie.
    switch (process.env.EXPO_PUBLIC_FAKE_API) {
      case 'empty':
        return [];
      case 'error':
        throw new Error('Symulowany błąd serwera');
      default:
        return [scenarioA()];
    }
  },
};
