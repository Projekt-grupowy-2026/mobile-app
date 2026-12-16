import { useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { StopType, TripStep } from '../../lib/api/driver-api';
import { syncOutbox, useOutbox } from '../outbox/outbox-sync';
import { getDatabase } from '../../lib/db/database';
import { readTrips } from '../../lib/db/trip-repository';
import { formatDateTime, formatDistance, formatDuration, formatTime } from '../../lib/format';
import { ScreenMessage } from '../../lib/screen-message';
import { StatusBadge } from '../routes/status-badge';
import { assignedTripsQuery, useAssignedTrip } from '../routes/use-assigned-trips';
import { advanceTrip } from './advance-trip';
import { nextAction, stepState, type StepState, type TripAction } from './trip-progress';

const ACTION_LABELS: Record<TripAction, string> = {
  START_TRIP: 'Rozpocznij trasę',
  START_STOP: 'Rozpocznij postój',
  FINISH_STOP: 'Zakończ postój',
  NEXT_SEGMENT: 'Rozpocznij następny odcinek',
  FINISH_TRIP: 'Zakończ trasę',
};

const STATE_LABELS: Record<StepState, string> = {
  DONE: '✓ Wykonany',
  CURRENT: '● Bieżący etap',
  PENDING: 'Oczekuje',
};

/** Po zmianie etapu przycisk zmienia znaczenie, więc przez chwilę nie reaguje. */
const PRESS_LOCK_MS = 1_000;

const STOP_LABELS: Record<StopType, string> = {
  UNLOADING: 'Rozładunek',
  LOADING: 'Załadunek',
  DRIVER_BREAK: 'Przerwa kierowcy',
  OTHER: 'Inny postój',
};

export function TripScreen({ tripId }: { tripId: string }) {
  const insets = useSafeAreaInsets();
  const { data: trip, isPending, refetch } = useAssignedTrip(tripId);
  const queryClient = useQueryClient();
  const outbox = useOutbox();
  // Ref blokuje od razu, stan tylko wyszarza przycisk po odświeżeniu ekranu.
  const lock = useRef(false);
  const [locked, setLocked] = useState(false);

  function perform(action: TripAction) {
    if (lock.current) return;
    lock.current = true;
    setLocked(true);
    try {
      const db = getDatabase();
      advanceTrip(db, tripId, action);
      queryClient.setQueryData(assignedTripsQuery.queryKey, readTrips(db));
      void syncOutbox();
    } catch (error) {
      Alert.alert('Nie udało się zapisać', String(error));
    } finally {
      setTimeout(() => {
        lock.current = false;
        setLocked(false);
      }, PRESS_LOCK_MS);
    }
  }

  function press(action: TripAction) {
    if (action !== 'FINISH_TRIP') {
      perform(action);
      return;
    }
    Alert.alert('Zakończyć trasę?', 'Tej operacji nie można cofnąć.', [
      { text: 'Anuluj', style: 'cancel' },
      { text: 'Zakończ', style: 'destructive', onPress: () => perform(action) },
    ]);
  }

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
  const progress = { status, currentStepId: trip.currentStepId ?? null };
  const action = nextAction(progress, steps);

  return (
    <View style={styles.screen}>
    <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.summary}>
        <StatusBadge status={status} />
        <Text style={styles.name}>{route.name}</Text>
        <Text style={styles.detail}>
          Start: {route.plannedStartAt ? formatDateTime(route.plannedStartAt) : 'nie ustalono'}
        </Text>
        {outbox.pending > 0 && <Text style={styles.detail}>Niewysłane wpisy: {outbox.pending}</Text>}
        {outbox.conflict && (
          <Text style={styles.conflict}>Serwer odrzucił zdarzenie. Skontaktuj się z dyspozytorem.</Text>
        )}
      </View>

      {steps.map((step) => (
        <StepCard
          key={step.id}
          step={step}
          state={stepState(progress, steps, step.id)}
          pointName={pointName}
        />
      ))}
    </ScrollView>
    {action && (
      <View style={[styles.footer, { paddingBottom: 16 + insets.bottom }]}>
        <Pressable
          accessibilityRole="button"
          disabled={locked}
          onPress={() => press(action)}
          style={[styles.button, locked && styles.buttonLocked]}
        >
          <Text style={styles.buttonText}>{ACTION_LABELS[action]}</Text>
        </Pressable>
      </View>
    )}
    </View>
  );
}

type StepCardProps = { step: TripStep; state: StepState; pointName: (id: string) => string };

function StepCard({ step, state, pointName }: StepCardProps) {
  const current = state === 'CURRENT' && styles.current;
  const stateLabel = (
    <Text style={[styles.stepType, state === 'CURRENT' && styles.currentLabel]}>
      {STATE_LABELS[state]}
    </Text>
  );

  if (step.stepType === 'SEGMENT') {
    return (
      <View style={[styles.step, styles.segment, current]}>
        {stateLabel}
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
    <View style={[styles.step, styles.stop, current]}>
      {stateLabel}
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
  conflict: { fontSize: 16, color: '#b91c1c' },
  screen: { flex: 1 },
  footer: { paddingHorizontal: 16, paddingTop: 12, backgroundColor: '#ffffff' },
  button: {
    minHeight: 56,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: '#1d4ed8',
  },
  buttonLocked: { opacity: 0.5 },
  buttonText: { color: '#ffffff', fontSize: 18, fontWeight: '600' },
  current: { backgroundColor: '#eff6ff' },
  currentLabel: { color: '#1d4ed8' },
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
