import * as Location from 'expo-location';
import { PermissionsAndroid, Platform } from 'react-native';

export type TrackingPermission = 'granted' | 'denied' | 'blocked' | 'imprecise' | 'gps-off';

export async function requestTrackingPermission(): Promise<TrackingPermission> {
  const permission = await Location.requestForegroundPermissionsAsync();

  if (!permission.granted) {
    return permission.canAskAgain ? 'denied' : 'blocked';
  }
  if (permission.android?.accuracy === 'coarse') {
    return 'imprecise';
  }
  if (!(await Location.hasServicesEnabledAsync())) {
    return 'gps-off';
  }
  if (Platform.OS === 'android' && Platform.Version >= 33) {
    // Odmowa ukrywa tylko powiadomienie. Śledzenie działa dalej.
    await PermissionsAndroid.request('android.permission.POST_NOTIFICATIONS');
  }
  return 'granted';
}
