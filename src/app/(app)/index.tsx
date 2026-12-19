// The main screen, the first one for someone with an account: a white page. At the top, "Hi," and
// the person's name (it opens their account) and Metz's logo, small; then the box for Metz AI
// (PromptBox), the next meeting as a ticket with "All meetings" under it, "Ideas for you", and "Create
// meeting" pinned at the bottom on a soft grey dock with a dashed line. A tap on the box opens New
// meeting, where the sentence is written with its steps (the owner's ask of 19 December, "On tap");
// "Use this idea" opens it too, with the idea's start handed over in memory, never in the address.
// It was a map screen like Airbnb's until the owner took the big map off, and then a still map strip
// at the top, until he took that off too (18 December): no map here now.
// "Ideas for you" (18 December, the owner's ask for something here that needs no meetings): ideas for
// what to do together, written by us (src/features/ideas/), from the interests the organiser chose,
// one at a time; "Use this idea" starts the sentence in New meeting. They took the place of the Upcoming
// and Past tabs, now behind "All meetings" (meetings.tsx). An account that was never asked for its
// interests sees that step first, once (InterestsScreen).
// Its look since 19 December (the owner's ask: it looked made by an AI; Gemini's calmer "Warm Ticket"
// drawings, which he found hard to understand because they had to be read): calm, and read at a
// glance: no emoji tiles, no "Your meetings" title, and the box for Metz AI keeps its ring of colours
// (the owner's ask: "it's the AI part"). Next up is a ticket (Ticket.tsx, also in All meetings and
// on the meeting's own screen): the time big, the day and how soon beside it, a torn edge, then the
// title and the place. "Create meeting" is the plain main colour, like every main button since.
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useAccount } from '@/features/account/AccountProvider';
import { AccountUnavailable } from '@/features/account/AccountUnavailable';
import type { InterestId } from '@/features/account/interests';
import { InterestsScreen } from '@/features/account/InterestsScreen';
import { IdeasForYou } from '@/features/ideas/IdeaCard';
import { handOver } from '@/features/meetings/handoff';
import { useLiveClock } from '@/features/meetings/Live';
import { problemMessage } from '@/features/meetings/messages';
import { useMeetings } from '@/features/meetings/use-meetings';
import { Ticket } from '@/features/meetings/Ticket';
import { isLive, isUpcoming, pickNextUp } from '@/features/meetings/when';
import {
  Button,
  Heading,
  LinkList,
  Logo,
  Message,
  NameButton,
  PromptBox,
  Screen,
  useTheme,
} from '@/ui';

export default function Home() {
  const { state } = useAccount();
  // Whether the interests step showed here, so the main screen slides in after it like a new screen.
  const [asked, setAsked] = useState(false);

  if (state.status === 'unavailable') return <AccountUnavailable />;
  if (state.status !== 'ready') return <Screen>{null}</Screen>;

  // Never asked what they like to do (a new account, or one made before 18 December): asked once.
  if (state.account.interests === null) {
    if (!asked) setAsked(true);
    return <InterestsScreen first />;
  }

  return (
    <MainScreen
      name={state.account.displayName}
      interests={state.account.interests}
      slide={asked}
    />
  );
}

const open = (id: string) => router.push({ pathname: '/meeting/[id]', params: { id } });

function MainScreen({
  name,
  interests,
  slide,
}: {
  name: string;
  interests: readonly InterestId[];
  /** Slides in like a new screen: after the interests step, which it takes the place of. */
  slide: boolean;
}) {
  const { color, space, type } = useTheme();
  const { meetings, problem } = useMeetings(true);
  const upcoming = useMemo(
    () => (meetings ?? []).filter((m) => isUpcoming(m.starts_at)),
    [meetings],
  );
  // Read again at each start and three-hour mark, so "Next up" and "Happening now" change by themselves.
  const now = useLiveClock(upcoming.map((m) => m.starts_at));
  const next = pickNextUp(upcoming, now);
  const create = () => router.push('/new-meeting');

  return (
    <Screen
      dock
      // Its parts rise in one after another whenever it appears (the owner's ask of 19 December).
      rise
      enter={slide ? 'forward' : undefined}
      footer={
        <Button label="Create meeting" accessibilityHint="Opens a new meeting" onPress={create} />
      }
    >
      <View style={[styles.header, { gap: space.md }]}>
        {/* Shrinks before the logo does: a long name ends in "…". */}
        <View style={styles.name}>
          <NameButton name={name} onPress={() => router.push('/account')} />
        </View>
        <Logo />
      </View>
      <PromptBox
        label="What's the plan? One sentence for Metz AI"
        example="Pizza at Dana's tomorrow at 19:30, bring 50 shekels."
        hint="Opens New meeting"
        onOpen={create}
      />
      {problem ? <Message>{problemMessage(problem, 'load')}</Message> : null}
      {next || (meetings && meetings.length === 0) ? (
        <View style={{ gap: space.sm }}>
          <Heading style={[type.fieldName, { color: color.textMuted }]}>Next up</Heading>
          {next ? (
            <Ticket
              meeting={next}
              live={isLive(next.starts_at, now)}
              onPress={() => open(next.id)}
            />
          ) : (
            // Before any meeting: a row like "All meetings" (the owner's ask), opening New meeting.
            <LinkList
              lined
              items={[{ label: 'No meetings yet', note: 'Create one', onPress: create }]}
            />
          )}
        </View>
      ) : null}
      {meetings && meetings.length > 0 ? (
        <LinkList
          lined
          items={[
            { label: `All meetings (${meetings.length})`, onPress: () => router.push('/meetings') },
          ]}
        />
      ) : null}
      <IdeasForYou
        interests={interests}
        // Its own line only while no row above ends in one ("All meetings", "No meetings yet").
        divider={!meetings}
        onPick={(start) => {
          handOver(start);
          create();
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  name: { flexShrink: 1, alignItems: 'flex-start' },
});
