// The main screen, the first one for someone with an account, in the owner's pick "B Stickers" (18
// December): "Hey (name)!" with the round sticker of their initial beside it (it opens their
// account), the "New meeting" ticket, and their plans (none yet: making meetings is phase 3 of
// docs/project/plan-v1.md, the list phase 5).
import { router } from 'expo-router';
import { View } from 'react-native';

import { useAccount } from '@/features/account/AccountProvider';
import { AccountUnavailable } from '@/features/account/AccountUnavailable';
import {
  ActionCard,
  EmptyState,
  Greeting,
  InitialButton,
  Screen,
  SectionTitle,
  useTheme,
} from '@/ui';

export default function Home() {
  const { state } = useAccount();
  const { space } = useTheme();

  if (state.status === 'unavailable') return <AccountUnavailable />;
  if (state.status !== 'ready') return <Screen>{null}</Screen>;

  const name = state.account.displayName;

  return (
    <Screen>
      <View style={{ gap: space.xxl }}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: space.md,
          }}
        >
          <Greeting>{`Hey ${name}!`}</Greeting>
          <InitialButton
            name={name}
            accessibilityLabel="Your account"
            onPress={() => router.push('/account')}
          />
        </View>
        <ActionCard
          title="New meeting"
          words="One sentence in, one link out."
          action="Start writing"
          hint="Opens a new meeting"
          onPress={() => router.push('/new-meeting')}
        />
        <View style={{ gap: space.xl }}>
          <SectionTitle>Your plans</SectionTitle>
          <EmptyState
            sticker={require('../../../assets/stickers/calendar.png')}
            title="No meetings yet"
            words="Meetings you make show up here."
          />
        </View>
      </View>
    </Screen>
  );
}
