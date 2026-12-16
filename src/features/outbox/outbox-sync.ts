import * as Network from 'expo-network';
import { useEffect, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';

import { fakeDriverApi } from '../../lib/api/fake-driver-api';
import { getDatabase } from '../../lib/db/database';
import { countPending } from '../../lib/db/outbox-repository';
import { createOutboxDrain } from './drain-outbox';

const FIRST_RETRY_MS = 5_000;
const MAX_RETRY_MS = 5 * 60_000;

type OutboxState = { pending: number; conflict: boolean };

let state: OutboxState = { pending: 0, conflict: false };
const listeners = new Set<() => void>();

function update(next: Partial<OutboxState> = {}) {
  state = { ...state, pending: countPending(getDatabase()), ...next };
  listeners.forEach((listener) => listener());
}

const drainOutbox = createOutboxDrain(
  getDatabase,
  async (item) => {
    // Atrapa serwera nie używa sieci, więc brak połączenia sprawdzamy tutaj.
    const { isConnected } = await Network.getNetworkStateAsync();
    return isConnected === false ? null : fakeDriverApi.sendOutboxItem(item);
  },
  () => update(),
);

let retryTimer: ReturnType<typeof setTimeout> | undefined;
let retryDelay = FIRST_RETRY_MS;

/** Wysyła kolejkę teraz. Po nieudanej próbie ponawia z rosnącym odstępem. */
export async function syncOutbox() {
  clearTimeout(retryTimer);
  try {
    update();
    const result = await drainOutbox();
    update({ conflict: result === 'conflict' });
    if (result === 'retry-later') {
      clearTimeout(retryTimer);
      retryTimer = setTimeout(() => void syncOutbox(), retryDelay);
      retryDelay = Math.min(retryDelay * 2, MAX_RETRY_MS);
    } else {
      retryDelay = FIRST_RETRY_MS;
    }
  } catch (error) {
    console.warn('Nie udało się wysłać kolejki:', error);
  }
}

/** Wyzwalacze: otwarcie aplikacji i powrót sieci. */
export function useOutboxTriggers() {
  useEffect(() => {
    void syncOutbox();
    const appState = AppState.addEventListener('change', (next) => {
      if (next === 'active') void syncOutbox();
    });
    const network = Network.addNetworkStateListener(({ isConnected }) => {
      if (isConnected) void syncOutbox();
    });
    return () => {
      appState.remove();
      network.remove();
    };
  }, []);
}

export function useOutbox() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => state,
  );
}
