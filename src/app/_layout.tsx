import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { type ErrorBoundaryProps, Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { useOutboxTriggers } from '../features/outbox/outbox-sync';
import { ScreenMessage } from '../lib/screen-message';

const queryClient = new QueryClient();

export default function RootLayout() {
  useOutboxTriggers();

  return (
    <QueryClientProvider client={queryClient}>
      <Stack screenOptions={{ contentStyle: { backgroundColor: '#f3f4f6' } }}>
        <Stack.Screen name="index" options={{ title: 'Moje trasy' }} />
        <Stack.Screen name="trips/[tripId]" options={{ title: 'Przejazd' }} />
        <Stack.Screen name="tracking" options={{ title: 'Prototyp GPS' }} />
      </Stack>
      <StatusBar style="dark" />
    </QueryClientProvider>
  );
}

/** Błąd poza zapytaniami, np. nieudana migracja bazy. Bez tego aplikacja by się zamknęła. */
export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  console.error(error);
  return (
    <ScreenMessage
      title="Wystąpił błąd aplikacji"
      description="Spróbuj ponownie. Jeśli to nie pomoże, uruchom aplikację od nowa."
      action={{ label: 'Spróbuj ponownie', onPress: () => void retry() }}
    />
  );
}
