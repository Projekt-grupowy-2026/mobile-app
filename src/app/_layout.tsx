import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

const queryClient = new QueryClient();

export default function RootLayout() {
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
