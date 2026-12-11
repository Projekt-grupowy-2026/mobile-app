import { useSyncExternalStore } from 'react';

import type { LocationSample } from './location-sample';

type TrackingState = {
  active: boolean;
  lastSample: LocationSample | null;
  sampleCount: number;
};

const initialState: TrackingState = { active: false, lastSample: null, sampleCount: 0 };

let state = initialState;
const listeners = new Set<() => void>();

function update(next: TrackingState) {
  state = next;
  listeners.forEach((listener) => listener());
}

/** Stan poza komponentami, bo próbki przychodzą także wtedy, gdy ekranu nie ma. */
export const trackingStore = {
  addSample(sample: LocationSample) {
    update({ active: true, lastSample: sample, sampleCount: state.sampleCount + 1 });
  },
  setActive(active: boolean) {
    update(active ? { ...state, active } : initialState);
  },
};

export function useTracking() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => state,
  );
}
