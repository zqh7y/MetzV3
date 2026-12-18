// The screens for someone signed out: signing up (the first screen, then one step per screen), logging
// in, and a forgotten password. What the steps were told is kept here, in memory, until the person
// signs in (sign-up-flow.tsx).
import { Stack } from 'expo-router';

import { SignUpFlowProvider } from '@/features/account/sign-up-flow';
import { useTheme } from '@/ui';

// Signing up is this group's index, the address "/": where someone signed out starts, and where Expo
// Router sends them from an address they can't use. (A setting naming the start screen isn't enough:
// on the web the group's files load later than the router picks the screen.) Signed in, "/" is
// protected here, and the router opens the account group instead.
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
