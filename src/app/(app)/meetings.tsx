// Every meeting of the organiser, from "All meetings" on the main screen: Upcoming (the next one
// first) and Past (the latest first) as tabs with a line under the chosen one, each meeting a grey
// row with its title and when, and for upcoming ones how soon. These were on the main screen until
// the owner asked for something there that doesn't need any meetings (18 December): ideas from the
// organiser's interests took their place, and the list moved here.
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useAccount } from '@/features/account/AccountProvider';
import { AccountUnavailable } from '@/features/account/AccountUnavailable';
import type { Meeting } from '@/features/meetings/api';
import { problemMessage } from '@/features/meetings/messages';
import { useMeetings } from '@/features/meetings/use-meetings';
import { countdown, describeWhen, isUpcoming } from '@/features/meetings/when';
import { Body, Message, Screen, Small, Title, useTheme } from '@/ui';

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
        <View style={{ gap: space.sm }}>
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
            shown.map((m) => <MeetingRow key={m.id} meeting={m} soon={tab === 'upcoming'} />)
          )}
        </View>
      ) : null}
    </Screen>
  );
}

function MeetingRow({ meeting, soon }: { meeting: Meeting; soon: boolean }) {
  const { color, radius, space } = useTheme();
  return (
    <Pressable
      role="button"
      accessibilityHint="Opens the meeting"
      onPress={() => open(meeting.id)}
      style={({ pressed }) => [
        styles.line,
        {
          backgroundColor: pressed ? color.surfacePressed : color.surface,
          borderRadius: radius.md,
          paddingHorizontal: space.md,
          paddingVertical: space.sm,
          gap: space.md,
        },
      ]}
    >
      <View style={[styles.rowText, { gap: space.xs }]}>
        <Body numberOfLines={1}>{meeting.title}</Body>
        <Small>{describeWhen(meeting.starts_at, meeting.time_zone)}</Small>
      </View>
      {soon ? <Small>{countdown(meeting.starts_at, meeting.time_zone)}</Small> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  line: { flexDirection: 'row', alignItems: 'center' },
  rowText: { flex: 1, minWidth: 0 },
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
