import MapLibreGL from '@maplibre/maplibre-react-native';
import * as Notifications from 'expo-notifications';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SettingsProvider } from '../context/SettingsContext';
import { AuthProvider } from '../context/AuthContext';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

export default function RootLayout() {
  useEffect(() => {
    if ('setTelemetryEnabled' in MapLibreGL && typeof MapLibreGL.setTelemetryEnabled === 'function') {
      MapLibreGL.setTelemetryEnabled(false);
    }
  }, []);

  return (
    <AuthProvider>
      <SettingsProvider>
        <GestureHandlerRootView style={{ flex: 1 }}>
          <StatusBar style="dark" />
          <Stack screenOptions={{ headerShown: false }} />
        </GestureHandlerRootView>
      </SettingsProvider>
    </AuthProvider>
  );
}
