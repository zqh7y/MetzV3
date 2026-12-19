import { createClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

import { authStorage } from './auth-storage';
import { PREVIEW_URL, previewFetch } from './preview-backend';
import { isPublishableSupabaseKey } from './supabase-key';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabasePublishableKey = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

if (!supabaseUrl || !supabasePublishableKey) {
  throw new Error(
    'Missing Supabase config. Copy .env.example to .env.local and fill in EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY.',
  );
}

// Only the publishable key may ever be in the app. Secret keys bypass row level security.
if (!isPublishableSupabaseKey(supabasePublishableKey)) {
  throw new Error(
    'EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY must be exactly the Supabase publishable key. Never a secret key.',
  );
}

if (!__DEV__ && !supabaseUrl.startsWith('https://')) {
  throw new Error('The Supabase URL must use https in release builds.');
}

export const supabase = createClient(supabaseUrl, supabasePublishableKey, {
  auth: {
    storage: authStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
  // Test builds only (the online preview and the demo APK): their made-up address is answered by a
  // pretend backend on the phone. A build with the real address never uses it.
  ...(supabaseUrl === PREVIEW_URL ? { global: { fetch: previewFetch } } : {}),
});

// On the phone, only refresh the session while the app is in the foreground.
if (Platform.OS !== 'web') {
  AppState.addEventListener('change', (state) => {
    if (state === 'active') {
      supabase.auth.startAutoRefresh();
    } else {
      supabase.auth.stopAutoRefresh();
    }
  });
}
