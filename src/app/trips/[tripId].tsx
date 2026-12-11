import { useLocalSearchParams } from 'expo-router';

import { TripScreen } from '../../features/trip/trip-screen';

export default function TripRoute() {
  const { tripId } = useLocalSearchParams<{ tripId: string }>();
  return <TripScreen tripId={tripId} />;
}
