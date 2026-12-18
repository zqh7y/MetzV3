// The screens for someone signed out: signing up (the first screen, then one step per screen), logging
// in, and a forgotten password. What the steps were told is kept here, in memory, until the person
// signs in (sign-up-flow.tsx).
import { Stack } from 'expo-router';

import { SignUpFlowProvider } from '@/features/account/sign-up-flow';
import { useTheme } from '@/ui';

// Signing up is this group's index: where someone signed out starts. The address "/" belongs to the
// signed-in group's main screen; signed out, it and any other address they can't use open this
// group, at this anchor (src/app/_layout.tsx says how Expo Router picks it, and what would change
// that). (A setting naming the start screen isn't enough: on the web the group's files load later
// than the router picks the screen.)
export const unstable_settings = { anchor: 'index' };

export default function AuthLayout() {
  const { color } = useTheme();
  return (
    <SignUpFlowProvider>
      <Stack
        screenOptions={{
          headerShown: false,
          animation: 'slide_from_right',
          contentStyle: { backgroundColor: color.background },
        }}
      />
    </SignUpFlowProvider>
  );
}
