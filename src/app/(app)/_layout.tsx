// The screens for someone with an account. For now that is the account itself; making meetings comes
// next (phase 3 of docs/project/plan-v1.md).
import { Stack } from 'expo-router';

import { useTheme } from '@/ui';

export const unstable_settings = { anchor: 'account' };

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
