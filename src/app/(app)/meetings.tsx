// Every meeting of the organiser, from "All meetings" on the main screen: Upcoming (the next one
// first) and Past (the latest first) as tabs with a line under the chosen one, each meeting a ticket
// like the main screen's Next up (Ticket.tsx; since 19 December, the owner's ask, in place of grey
// rows): its time big, the day, how soon (or "Over"), its title and place. These were on the main
// screen until the owner asked for something there that doesn't need any meetings (18 December):
// ideas from the organiser's interests took their place, and the list moved here.
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useAccount } from '@/features/account/AccountProvider';
import { AccountUnavailable } from '@/features/account/AccountUnavailable';
import { problemMessage } from '@/features/meetings/messages';
import { useMeetings } from '@/features/meetings/use-meetings';
import { Ticket } from '@/features/meetings/Ticket';
import { isLive, isUpcoming } from '@/features/meetings/when';
import { Message, Screen, Small, Title, useTheme } from '@/ui';

const open = (id: string) => router.push({ pathname: '/meeting/[id]', params: { id } });

export default function Meetings() {
  const { state } = useAccount();
  if (state.status === 'unavailable') return <AccountUnavailable back />;
  if (state.status !== 'ready') return <Screen back>{null}</Screen>;
  return <MeetingList />;
}

function MeetingList() {
  const { color, space, type } = useTheme();
  const { meetings, problem } = useMeetings(true);
  const [tab, setTab] = useState<'upcoming' | 'past'>('upcoming');
  const upcoming = useMemo(
    () => (meetings ?? []).filter((m) => isUpcoming(m.starts_at)),
    [meetings],
  );
  const past = useMemo(
    () => (meetings ?? []).filter((m) => !isUpcoming(m.starts_at)).reverse(),
    [meetings],
  );
  const shown = tab === 'upcoming' ? upcoming : past;

  return (
    <Screen back>
      <Title>All meetings</Title>
      {problem ? <Message>{problemMessage(problem, 'load')}</Message> : null}
      {meetings ? (
        <View style={{ gap: space.md }}>
          <View role="tablist" style={[styles.tabs, { borderBottomColor: color.surface }]}>
            {(['upcoming', 'past'] as const).map((which) => (
              <Pressable
                key={which}
                role="tab"
                aria-selected={tab === which}
                onPress={() => setTab(which)}
                style={({ pressed }) => [
                  styles.tab,
                  {
                    borderBottomColor: tab === which ? color.text : 'transparent',
                    backgroundColor: pressed ? color.surface : 'transparent',
                  },
                ]}
              >
                <Small
                  muted={false}
                  style={[type.label, { color: tab === which ? color.text : color.textMuted }]}
                >
                  {which === 'upcoming' ? `Upcoming (${upcoming.length})` : `Past (${past.length})`}
                </Small>
              </Pressable>
            ))}
          </View>
          {shown.length === 0 ? (
            <Small center>{tab === 'upcoming' ? 'Nothing coming up.' : 'No past meetings.'}</Small>
          ) : (
            shown.map((m) => (
              <Ticket
                key={m.id}
                meeting={m}
                live={isLive(m.starts_at)}
                onPress={() => open(m.id)}
              />
            ))
          )}
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  // A finger's 44 high; the chosen tab's line sits on the row's own (1 under 2).
  tabs: { flexDirection: 'row', borderBottomWidth: 1 },
  tab: {
    flex: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderBottomWidth: 2,
    marginBottom: -1,
  },
});
