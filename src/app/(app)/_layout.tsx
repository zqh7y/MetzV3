// The screens for someone with an account: the main screen (this group's index, the address "/"),
// a new meeting (not built yet: phase 3 of docs/project/plan-v1.md), and the account.
// This group also opens when the account couldn't be loaded ("unavailable"), which can be a session
// that has no account yet (no age check, no terms accepted). So every screen here shows
// AccountUnavailable unless the account is "ready", and the database checks every action again.
import { Stack } from 'expo-router';

import { useTheme } from '@/ui';

// The main screen is the first: the screen someone signed in lands on, and the one under any other
// screen of this group opened by its address, so Back always leads to it.
export const unstable_settings = { anchor: 'index' };

export default function AppLayout() {
  const { color } = useTheme();
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
        contentStyle: { backgroundColor: color.background },
      }}
    />
  );
}
