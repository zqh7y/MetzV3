// The app's root: the account state for every screen, and which screens exist at each step.
// Screens for a step the person isn't at are protected (Expo Router removes them), so nobody can
// reach the account screen signed out, or the sign-up screens signed in. The database checks every
// action again: these guards are for the person, not for security.
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { AccountProvider, useAccount } from '@/features/account/AccountProvider';
import { makeGoogle } from '@/features/account/google';
import { supabase } from '@/lib/supabase';
import { useTheme } from '@/ui';
import { useAppFonts } from '@/ui/fonts';
import { hideScrollBars } from '@/ui/hide-scroll-bars';

// Keep the splash screen up until the session has been read from the phone and the font is loaded.
SplashScreen.preventAutoHideAsync().catch(() => undefined);
// No scroll bars anywhere (in a browser; phones hide them in Screen).
hideScrollBars();

// Google sign-in on Android, with the web client ID the build was given (app.config.ts checks it is
// one). None on the web or iOS, or without the ID: the screens then show no Google row.
const google = makeGoogle(process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID);

export default function RootLayout() {
  return (
    <AccountProvider client={supabase} google={google}>
      <Navigator />
    </AccountProvider>
  );
}

function Navigator() {
  const { state } = useAccount();
  const { color } = useTheme();
  // Wait for the session and for the font, so nothing appears in the phone's font and then jumps.
  const fontsReady = useAppFonts();
  const starting = state.status === 'starting' || !fontsReady;

  useEffect(() => {
    if (!starting) SplashScreen.hideAsync().catch(() => undefined);
  }, [starting]);

  if (starting) return null;

  return (
    <>
      {/* Metz is always light: dark clock and icons on the white page. */}
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerShown: false,
          animation: 'fade',
          contentStyle: { backgroundColor: color.background },
        }}
      >
        {/* Exactly one of these three exists at a time. An address the person can't use (also "/"
            signed out: it is the main screen's) opens the first of the root's route files whose
            guard passes, in Expo Router's own order of the files, not this list's: groups and index
            first, then shorter names, ones with [brackets] last. Today that is always the one of
            these three that exists. So never add, without a guard, a root group, a root index, or a
            root screen with a name shorter than finish-sign-up; if one is needed, give these guards
            redirectTo. */}
        <Stack.Protected guard={state.status === 'signed-out'}>
          <Stack.Screen name="(auth)" />
        </Stack.Protected>
        <Stack.Protected guard={state.status === 'needs-account'}>
          <Stack.Screen name="finish-sign-up" />
        </Stack.Protected>
        <Stack.Protected guard={state.status === 'ready' || state.status === 'unavailable'}>
          <Stack.Screen name="(app)" />
        </Stack.Protected>
        <Stack.Screen name="legal/[doc]" options={{ animation: 'slide_from_right' }} />
      </Stack>
    </>
  );
}
