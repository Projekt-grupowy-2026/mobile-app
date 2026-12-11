import { useEffect, useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { VehicleMap } from '../map/vehicle-map';
import {
  LOCATION_READ_INTERVAL_MS,
  restoreTrackingState,
  startLocationUpdates,
  stopLocationUpdates,
} from './location-task';
import { requestTrackingPermission, type TrackingPermission } from './permissions';
import { useTracking } from './tracking-store';

const PROBLEMS: Record<Exclude<TrackingPermission, 'granted'>, string> = {
  denied: 'Bez dostępu do lokalizacji nie można rozpocząć śledzenia.',
  blocked: 'Dostęp do lokalizacji jest zablokowany. Włącz go w ustawieniach aplikacji.',
  imprecise: 'Potrzebna jest dokładna lokalizacja. Włącz ją w ustawieniach aplikacji.',
  'gps-off': 'Lokalizacja w telefonie jest wyłączona. Włącz ją i spróbuj ponownie.',
};

/** Prototyp: uprawnienia, odczyt GPS w tle i pozycja pojazdu na mapie. */
export function TrackingScreen() {
  const { active, lastSample, sampleCount } = useTracking();
  const [problem, setProblem] = useState<string | null>(null);
  const [needsSettings, setNeedsSettings] = useState(false);

  useEffect(() => {
    void restoreTrackingState();
  }, []);

  async function toggle() {
    setProblem(null);
    setNeedsSettings(false);
    try {
      if (active) {
        await stopLocationUpdates();
        return;
      }
      const permission = await requestTrackingPermission();
      if (permission === 'granted') {
        await startLocationUpdates();
      } else {
        setProblem(PROBLEMS[permission]);
        setNeedsSettings(permission === 'blocked' || permission === 'imprecise');
      }
    } catch (error) {
      setProblem(`Nie udało się zmienić stanu śledzenia: ${String(error)}`);
    }
  }

  return (
    <View style={styles.screen}>
      <VehicleMap
        position={lastSample && [lastSample.longitude, lastSample.latitude]}
        updateIntervalMs={LOCATION_READ_INTERVAL_MS}
      />

      <SafeAreaView edges={['bottom', 'left', 'right']} style={styles.panel}>
        <Text style={styles.status}>
          {active ? '● Udostępniasz lokalizację' : '○ Lokalizacja nie jest udostępniana'}
        </Text>

        {active && !lastSample && <Text>Czekam na pozycję GPS…</Text>}
        {lastSample && (
          <Text>
            {lastSample.latitude.toFixed(6)}, {lastSample.longitude.toFixed(6)}
            {'\n'}Prędkość:{' '}
            {lastSample.speedKmh === null ? 'brak danych' : `${lastSample.speedKmh.toFixed(1)} km/h`}
            {'\n'}Odczyty: {sampleCount}
          </Text>
        )}

        {problem && <Text style={styles.problem}>{problem}</Text>}
        {needsSettings && (
          <Pressable accessibilityRole="button" onPress={() => void Linking.openSettings()}>
            <Text style={styles.link}>Otwórz ustawienia</Text>
          </Pressable>
        )}

        <Pressable
          accessibilityRole="button"
          onPress={() => void toggle()}
          style={[styles.button, active && styles.buttonStop]}
        >
          <Text style={styles.buttonText}>{active ? 'Zatrzymaj' : 'Rozpocznij'}</Text>
        </Pressable>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#ffffff' },
  panel: { padding: 16, gap: 12 },
  status: { fontSize: 18, fontWeight: '600' },
  problem: { color: '#b91c1c' },
  link: { color: '#1d4ed8', fontWeight: '600', paddingVertical: 12 },
  button: {
    minHeight: 56,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: '#1d4ed8',
  },
  buttonStop: { backgroundColor: '#b91c1c' },
  buttonText: { color: '#ffffff', fontSize: 18, fontWeight: '600' },
});
