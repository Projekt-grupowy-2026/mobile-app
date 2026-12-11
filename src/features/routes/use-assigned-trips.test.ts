import { QueryClient, QueryObserver } from '@tanstack/react-query';

import type { AssignedTrip } from '../../lib/api/driver-api';
import { fakeDriverApi } from '../../lib/api/fake-driver-api';
import { getDatabase } from '../../lib/db/database';
import { migrate } from '../../lib/db/migrations';
import { openTestDatabase } from '../../lib/db/test-database';
import { readTrips, replaceTrips } from '../../lib/db/trip-repository';
import { assignedTripsQuery } from './use-assigned-trips';

jest.mock('../../lib/db/database', () => ({ getDatabase: jest.fn() }));

let saved: AssignedTrip;
let fresh: AssignedTrip;
let client: QueryClient;
let unsubscribe: (() => void) | undefined;

beforeAll(async () => {
  [saved] = await fakeDriverApi.listAssignedTrips();
  fresh = { ...saved, status: 'IN_PROGRESS' };
});

beforeEach(() => {
  const db = openTestDatabase();
  db.execSync('PRAGMA foreign_keys = ON');
  migrate(db);
  jest.mocked(getDatabase).mockReturnValue(db);
});

afterEach(() => {
  unsubscribe?.();
  client.clear();
  jest.restoreAllMocks();
});

/** Nowy QueryClient odpowiada ponownemu uruchomieniu aplikacji: pamięć jest pusta, baza zostaje. */
function openScreen() {
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const observer = new QueryObserver(client, assignedTripsQuery);
  const first = observer.getCurrentResult();
  const settled = new Promise<ReturnType<typeof observer.getCurrentResult>>((resolve) => {
    unsubscribe = observer.subscribe((result) => {
      if (result.fetchStatus === 'idle') resolve(result);
    });
  });
  return { first, settled };
}

const serverReturns = (trips: AssignedTrip[]) =>
  jest.spyOn(fakeDriverApi, 'listAssignedTrips').mockResolvedValue(trips);
const serverFails = () =>
  jest.spyOn(fakeDriverApi, 'listAssignedTrips').mockRejectedValue(new Error('brak sieci'));

it('bez sieci po restarcie pokazuje zapisane trasy i zgłasza błąd odświeżania', async () => {
  replaceTrips(getDatabase(), [saved]);
  serverFails();

  const { first, settled } = openScreen();
  expect(first.data).toEqual([saved]);
  expect(await settled).toMatchObject({ isError: true, data: [saved] });
  expect(readTrips(getDatabase())).toEqual([saved]);
});

it('po udanym pobraniu podmienia zapisane trasy na ekranie i w bazie', async () => {
  replaceTrips(getDatabase(), [saved]);
  serverReturns([fresh]);

  const { first, settled } = openScreen();
  expect(first.data).toEqual([saved]);
  expect((await settled).data).toEqual([fresh]);
  expect(readTrips(getDatabase())).toEqual([fresh]);
});

it('przy pierwszym uruchomieniu pokazuje ładowanie, a nie pustą listę', async () => {
  serverReturns([saved]);

  const { first, settled } = openScreen();
  expect(first).toMatchObject({ isPending: true, data: undefined });
  expect((await settled).data).toEqual([saved]);
});

it('przy pierwszym uruchomieniu bez sieci zgłasza błąd', async () => {
  serverFails();
  expect(await openScreen().settled).toMatchObject({ isError: true, data: undefined });
});

it('usuwa zapisane trasy, gdy serwer zwróci pustą listę', async () => {
  replaceTrips(getDatabase(), [saved]);
  serverReturns([]);

  expect((await openScreen().settled).data).toEqual([]);
  expect(readTrips(getDatabase())).toEqual([]);
});
