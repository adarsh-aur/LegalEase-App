import React, { useEffect, useState } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import {
  useFonts,
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
} from '@expo-google-fonts/plus-jakarta-sans';
import * as SplashScreen from 'expo-splash-screen';
import { theme } from '@/theme/tokens';
import { useSettingsStore } from '@/state/settings';
import { useSessionStore } from '@/state/session';
import { getHealth, getSetupStatus, getUserPreferences } from '@/api/endpoints';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const router = useRouter();
  const segments = useSegments();

  const [fontsLoaded] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
  });

  const initSettings = useSettingsStore((s) => s.initSettings);
  const onboardingDone = useSettingsStore((s) => s.onboardingDone);
  const userId = useSettingsStore((s) => s.userId);
  const setServerStatus = useSessionStore((s) => s.setServerStatus);

  const [ready, setReady] = useState(false);

  useEffect(() => {
    async function bootstrap() {
      try {
        await initSettings();

        // F0: Probe server health with 4s timeout
        try {
          const health = await getHealth();
          const setup = await getSetupStatus().catch(() => null);
          setServerStatus(setup, true);

          const uid = useSettingsStore.getState().userId;
          if (uid) {
            getUserPreferences(uid).catch(() => {});
          }
        } catch {
          // Server unreachable -> record state without crash
          setServerStatus(null, false);
        }
      } finally {
        setReady(true);
      }
    }

    bootstrap();
  }, [initSettings, setServerStatus]);

  const themeMode = useSettingsStore((s) => s.themeMode);
  const isDark = themeMode === 'dark';

  const hasRedirectedRef = React.useRef(false);

  useEffect(() => {
    if (fontsLoaded && ready) {
      SplashScreen.hideAsync().catch(() => {});

      // On initial app launch only: direct user to the landing page (/onboarding) once.
      // Once on onboarding, user clicks "Continue to LegalEase" -> routes to '/' (main page).
      if (!hasRedirectedRef.current) {
        hasRedirectedRef.current = true;
        const inOnboarding = segments[0] === 'onboarding';
        if (!inOnboarding) {
          router.replace('/onboarding');
        }
      }
    }
  }, [fontsLoaded, ready, segments, router]);

  if (!fontsLoaded || !ready) {
    return null;
  }

  return (
    <SafeAreaProvider>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: isDark ? '#0B0F17' : theme.bg },
          animation: 'fade',
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="onboarding" />
        <Stack.Screen name="emergency" options={{ presentation: 'modal' }} />
        <Stack.Screen name="language" options={{ presentation: 'modal' }} />
        <Stack.Screen name="help/index" />
        <Stack.Screen name="help/confirm" />
        <Stack.Screen name="help/result" />
        <Stack.Screen name="lawyer/index" />
        <Stack.Screen name="lawyer/register" />
        <Stack.Screen name="lawyer/record" />
        <Stack.Screen name="lawyer/verify" />
        <Stack.Screen name="lawyer/brief" />
        <Stack.Screen name="history" />
        <Stack.Screen name="settings/index" />
        <Stack.Screen name="settings/server" />
        <Stack.Screen name="settings/voice" />
        <Stack.Screen name="settings/privacy" />
        <Stack.Screen name="settings/activity" />
        <Stack.Screen name="settings/activity-detail" />
        <Stack.Screen name="settings/diagnostics" />
      </Stack>
    </SafeAreaProvider>
  );
}
