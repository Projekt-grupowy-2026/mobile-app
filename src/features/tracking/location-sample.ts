import type { LocationObject } from 'expo-location';

/** Próbka w jednostkach kontraktu API: km/h i czas pomiaru z urządzenia. */
export type LocationSample = {
  recordedAt: string;
  latitude: number;
  longitude: number;
  /** `null`, gdy GPS nie podał prędkości. */
  speedKmh: number | null;
};

export function toLocationSample({ coords, timestamp }: LocationObject): LocationSample {
  // iOS zgłasza brak prędkości jako wartość ujemną, Android jako null.
  const hasSpeed = coords.speed !== null && coords.speed >= 0;

  return {
    recordedAt: new Date(timestamp).toISOString(),
    latitude: coords.latitude,
    longitude: coords.longitude,
    speedKmh: hasSpeed ? coords.speed! * 3.6 : null,
  };
}
