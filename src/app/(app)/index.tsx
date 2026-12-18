// The main screen, the first one for someone with an account, in the owner's pick "C Editorial" (18
// December), like a magazine's front page on cream paper: today's date with the round initial that
// opens their account, "Good evening, (name).", a photo with "Start writing" (New meeting) under
// it, and their plans (none yet: making meetings is phase 3 of docs/project/plan-v1.md, the list
// phase 5; meetings get no photos, his choice).
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { AppState, StyleSheet, View } from 'react-native';

import { useAccount } from '@/features/account/AccountProvider';
import { AccountUnavailable } from '@/features/account/AccountUnavailable';
import {
  ActionCard,
  EmptyState,
  Greeting,
  InitialButton,
  Overline,
  Screen,
  SectionTitle,
  useTheme,
} from '@/ui';
import { dayLine, helloFor } from '@/ui/greeting';

export default function Home() {
  const { state } = useAccount();
  const { color, space } = useTheme();
  // The phone's clock, read again each time the screen comes back into view (from another screen, or
  // the app from the background), so the greeting and the date follow it.
  const [now, setNow] = useState(() => new Date());
  useFocusEffect(useCallback(() => setNow(new Date()), []));
  useEffect(() => {
    const watch = AppState.addEventListener('change', (appState) => {
      if (appState === 'active') setNow(new Date());
    });
    return () => watch.remove();
  }, []);

  if (state.status === 'unavailable') return <AccountUnavailable />;
  if (state.status !== 'ready') return <Screen paper>{null}</Screen>;

  const name = state.account.displayName;

  return (
    <Screen paper>
      <View style={{ gap: space.xxl }}>
        <View style={{ gap: space.xl }}>
          <View
            style={[
              styles.masthead,
              { gap: space.md, paddingBottom: space.md, borderColor: color.rule },
            ]}
          >
            <Overline style={styles.date}>{dayLine(now)}</Overline>
            <InitialButton
              name={name}
              accessibilityLabel="Your account"
              onPress={() => router.push('/account')}
            />
          </View>
          <Greeting hello={helloFor(now)} name={name} />
          <ActionCard
            photo={require('../../../assets/photos/friends.jpg')}
            caption="One sentence in, one link out."
            title="Plan a meetup in one sentence."
            words="Where, when and what to bring, in one link you can send anywhere."
            action="Start writing"
            hint="Opens a new meeting"
            onPress={() => router.push('/new-meeting')}
          />
        </View>
        <View>
          <SectionTitle>Your plans</SectionTitle>
          <EmptyState title="No meetings yet" words="Meetings you make show up here." />
        </View>
      </View>
    </Screen>
  );
}

// The top row, with a thin line under it as thin as the "or" divider's (OrDivider). A long date on a
// narrow phone with big text wraps, so the initial never leaves the screen.
const styles = StyleSheet.create({
  date: { flexShrink: 1 },
  masthead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: StyleSheet.hairlineWidth * 2,
  },
});
