import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { StopType, TripStep } from '../../lib/api/driver-api';
import { formatDateTime, formatDistance, formatDuration, formatTime } from '../../lib/format';
import { ScreenMessage } from '../../lib/screen-message';
import { StatusBadge } from '../routes/status-badge';
import { useAssignedTrip } from '../routes/use-assigned-trips';

const STOP_LABELS: Record<StopType, string> = {
  UNLOADING: 'Rozładunek',
  LOADING: 'Załadunek',
  DRIVER_BREAK: 'Przerwa kierowcy',
  OTHER: 'Inny postój',
};

export function TripScreen({ tripId }: { tripId: string }) {
  const insets = useSafeAreaInsets();
  const { data: trip, isPending, refetch } = useAssignedTrip(tripId);

  if (isPending) {
    return (
      <ActivityIndicator style={styles.loader} size="large" accessibilityLabel="Ładowanie przejazdu" />
    );
  }
  if (trip === undefined) {
    return (
      <ScreenMessage
        title="Nie udało się pobrać przejazdu"
        description="Sprawdź połączenie z internetem i spróbuj ponownie."
        action={{ label: 'Spróbuj ponownie', onPress: () => void refetch() }}
      />
    );
  }
  if (trip === null) {
    return (
      <ScreenMessage
        title="Nie znaleziono przejazdu"
        description="Dyspozytor mógł zmienić przydział. Wróć do listy tras i odśwież ją."
      />
    );
  }

  const { route, status } = trip;
  const steps = [...trip.steps].sort((a, b) => a.sequence - b.sequence);
  const pointName = (id: string) =>
    route.points.find((point) => point.id === id)?.name ?? 'Nieznany punkt';

  return (
    <ScrollView contentContainerStyle={[styles.content, { paddingBottom: 16 + insets.bottom }]}>
      <View style={styles.summary}>
        <StatusBadge status={status} />
        <Text style={styles.name}>{route.name}</Text>
        <Text style={styles.detail}>
          Start: {route.plannedStartAt ? formatDateTime(route.plannedStartAt) : 'nie ustalono'}
        </Text>
      </View>

      {steps.map((step) => (
        <StepCard key={step.id} step={step} pointName={pointName} />
      ))}
    </ScrollView>
  );
}

function StepCard({ step, pointName }: { step: TripStep; pointName: (id: string) => string }) {
  if (step.stepType === 'SEGMENT') {
    return (
      <View style={[styles.step, styles.segment]}>
        <Text style={styles.stepType}>{step.sequence}. Odcinek</Text>
        <Text style={styles.stepTitle}>
          {pointName(step.fromPointId)} → {pointName(step.toPointId)}
        </Text>
        <Text style={styles.detail}>
          {formatDistance(step.plannedDistanceMeters)} · {formatDuration(step.plannedDurationSeconds)}
        </Text>
        <Text style={styles.detail}>Planowany przyjazd: {formatTime(step.plannedArrivalAt)}</Text>
      </View>
    );
  }

  return (
    <View style={[styles.step, styles.stop]}>
      <Text style={styles.stepType}>
        {step.sequence}. Postój: {STOP_LABELS[step.stopType]}
      </Text>
      <Text style={styles.stepTitle}>{pointName(step.pointId)}</Text>
      <Text style={styles.detail}>
        Od {formatTime(step.plannedStartAt)} · {formatDuration(step.plannedDurationSeconds)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  loader: { flex: 1 },
  content: { padding: 16, gap: 12 },
  summary: { gap: 6, paddingBottom: 4 },
  name: { fontSize: 22, fontWeight: '700' },
  detail: { fontSize: 16, color: '#4b5563' },
  step: {
    padding: 16,
    gap: 4,
    borderRadius: 12,
    borderLeftWidth: 6,
    backgroundColor: '#ffffff',
  },
  segment: { borderLeftColor: '#1d4ed8' },
  stop: { borderLeftColor: '#d97706' },
  stepType: { fontSize: 14, fontWeight: '600', color: '#4b5563' },
  stepTitle: { fontSize: 18, fontWeight: '600' },
});
