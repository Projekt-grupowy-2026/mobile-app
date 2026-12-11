import { Link, Stack } from 'expo-router';
import { StyleSheet } from 'react-native';

import { RouteListScreen } from '../features/routes/route-list-screen';

export default function IndexRoute() {
  return (
    <>
      <Stack.Screen
        options={{
          // Ekran roboczy. Zniknie, gdy śledzenie połączy się z przejazdem (iteracja 7).
          // Margines odsuwa link spod przycisku narzędzi deweloperskich Expo.
          headerRight: () => (
            <Link href="/tracking" style={styles.gpsLink}>
              GPS
            </Link>
          ),
        }}
      />
      <RouteListScreen />
    </>
  );
}

const styles = StyleSheet.create({
  gpsLink: { marginRight: 56, padding: 12, color: '#1d4ed8', fontSize: 16 },
});
