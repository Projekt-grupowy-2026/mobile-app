import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { AssignedTrip } from '../../lib/api/driver-api';
import { formatDateTime } from '../../lib/format';
import { ScreenMessage } from '../../lib/screen-message';
import { StatusBadge } from './status-badge';
import { useAssignedTrips } from './use-assigned-trips';

export function RouteListScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { data: trips, isPending, isError, refetch } = useAssignedTrips();
  // Osobny stan, bo `isFetching` pokazałby wskaźnik także przy odświeżaniu w tle.
  const [refreshing, setRefreshing] = useState(false);

  async function refresh() {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }

  if (isPending) {
    return <ActivityIndicator style={styles.loader} size="large" accessibilityLabel="Ładowanie tras" />;
  }
  if (!trips) {
    return (
      <ScreenMessage
        title="Nie udało się pobrać tras"
        description="Sprawdź połączenie z internetem i spróbuj ponownie."
        action={{ label: 'Spróbuj ponownie', onPress: () => void refetch() }}
      />
    );
  }

  return (
    <FlatList
      data={trips}
      keyExtractor={(trip) => trip.tripId}
      renderItem={({ item }) => (
        <TripCard
          trip={item}
          onPress={() => router.push({ pathname: '/trips/[tripId]', params: { tripId: item.tripId } })}
        />
      )}
      refreshing={refreshing}
      onRefresh={() => void refresh()}
      ListHeaderComponent={
        isError ? (
          <Text style={styles.staleWarning}>Nie udało się odświeżyć tras. Lista może być nieaktualna.</Text>
        ) : undefined
      }
      ListEmptyComponent={
        <ScreenMessage
          title="Brak przydzielonych tras"
          description="Trasa pojawi się tutaj, gdy przydzieli ją dyspozytor. Pociągnij w dół, aby odświeżyć."
        />
      }
      contentContainerStyle={[styles.list, { paddingBottom: 16 + insets.bottom }]}
    />
  );
}

function TripCard({ trip, onPress }: { trip: AssignedTrip; onPress: () => void }) {
  const { name, startPointName, endPointName, plannedStartAt } = trip.route;

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
    >
      <StatusBadge status={trip.status} />
      <Text style={styles.name}>{name}</Text>
      <Text style={styles.detail}>
        {startPointName} → {endPointName}
      </Text>
      <Text style={styles.detail}>
        Start: {plannedStartAt ? formatDateTime(plannedStartAt) : 'nie ustalono'}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  loader: { flex: 1 },
  list: { flexGrow: 1, padding: 16, gap: 12 },
  staleWarning: { padding: 12, borderRadius: 8, color: '#92400e', backgroundColor: '#fef3c7' },
  card: {
    padding: 16,
    gap: 6,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#d1d5db',
    backgroundColor: '#ffffff',
  },
  cardPressed: { backgroundColor: '#eff6ff' },
  name: { fontSize: 18, fontWeight: '600' },
  detail: { fontSize: 16, color: '#4b5563' },
});
