// The main screen, the first one for someone with an account: a greeting with their name in
// handwriting, the big violet card for a new meeting, and their meetings (none yet: making meetings
// is phase 3 of docs/project/plan-v1.md, the list phase 5). The square with their initial, at the
// top right, opens their account.
import { router } from 'expo-router';
import { View } from 'react-native';

import { useAccount } from '@/features/account/AccountProvider';
import { AccountUnavailable } from '@/features/account/AccountUnavailable';
import {
  ActionCard,
  CalendarMark,
  EmptyState,
  Greeting,
  Heading,
  InitialButton,
  Screen,
  useTheme,
} from '@/ui';

export default function Home() {
  const { state } = useAccount();
  const { space } = useTheme();

  if (state.status === 'unavailable') return <AccountUnavailable />;
  if (state.status !== 'ready') return <Screen>{null}</Screen>;

  const name = state.account.displayName;

  return (
    <Screen
      action={
        <InitialButton
          name={name}
          accessibilityLabel="Your account"
          onPress={() => router.push('/account')}
        />
      }
    >
      <View style={{ gap: space.xl }}>
        <Greeting>{`Hi, ${name}`}</Greeting>
        <ActionCard
          title="New meeting"
          words="One sentence in, one link out"
          hint="Opens a new meeting"
          onPress={() => router.push('/new-meeting')}
        />
        <View style={{ gap: space.md }}>
          <Heading>Your meetings</Heading>
          <EmptyState
            mark={<CalendarMark />}
            title="No meetings yet"
            words="Meetings you make show up here."
          />
        </View>
      </View>
    </Screen>
  );
}
