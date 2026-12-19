// The main screen, the first one for someone with an account: a white page. At the top, "Hi," and
// the person's name (it opens their account) and Metz's logo, small; then "Your meetings", the box for
// Metz AI (PromptBox: one sentence, with a turning ring of colours so it reads as a prompt, not a
// search), the next meeting with "All meetings" under it, "Ideas for you", and "Create meeting" pinned
// at the bottom on a soft grey dock with a dashed line. The box's send arrow and "Create meeting" both
// open New meeting with the sentence (handed over in memory, never in the address), which fills it in.
// It was a map screen like Airbnb's (the map across the top, this page as a sheet over its bottom)
// until the owner took the big map off, and then a still map strip 100 high at the top, until the
// owner took that off too (18 December): no map here now.
// "Ideas for you" (18 December, the owner's ask for something here that needs no meetings): ideas for
// what to do together, written by us (src/features/ideas/ideas.ts), from the interests the organiser
// chose, one at a time on a big white card (the owner's pick of 19 December, in place of a grid of
// four tiles; first in the main colour, which he found too colourful); "Use this idea" starts the
// sentence in the box. They took the place of the Upcoming and
// Past tabs, now behind "All meetings" (meetings.tsx), and of the five fixed ideas under the box. An
// account that was never asked for its interests sees that step first, once (InterestsScreen).
// Its look (18 December, step 1 of the owner's "make it look better"): Gemini's drawing of it, which
// the owner liked, in Metz's own pieces: the logo (the Folded Pin and "metz"), a send arrow in the
// sentence box (since, the box for Metz AI), "Next up" on a soft card with how soon it starts on a
// pink-orange pill. Not taken from the drawing: the photo by the name (no photos in Metz), the
// buttons for filters and "my location" (Metz never asks where anyone is). "Create meeting" has the
// app's usual corners of 8, a little round (the owner's ask of 18 December: "round but not too much";
// it was square before).
import { router } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { Image, Pressable, StyleSheet, type TextInputInstance, View } from 'react-native';

import { useAccount } from '@/features/account/AccountProvider';
import { AccountUnavailable } from '@/features/account/AccountUnavailable';
import type { InterestId } from '@/features/account/interests';
import { InterestsScreen } from '@/features/account/InterestsScreen';
import { IdeasForYou } from '@/features/ideas/IdeaCard';
import type { Meeting } from '@/features/meetings/api';
import { handOver } from '@/features/meetings/handoff';
import { LiveDot, LiveGlow, useLiveClock, usePulse } from '@/features/meetings/Live';
import { problemMessage } from '@/features/meetings/messages';
import { useMeetings } from '@/features/meetings/use-meetings';
import { countdown, describeWhen, isLive, isUpcoming, pickNextUp } from '@/features/meetings/when';
import {
  Body,
  Button,
  Heading,
  LinkList,
  Logo,
  Message,
  NameButton,
  PromptBox,
  Screen,
  Small,
  Title,
  useTheme,
} from '@/ui';
import { accentFill } from '@/ui/theme';

const mark = require('../../../assets/images/logo-mark.png');

export default function Home() {
  const { state } = useAccount();

  if (state.status === 'unavailable') return <AccountUnavailable />;
  if (state.status !== 'ready') return <Screen>{null}</Screen>;

  // Never asked what they like to do (a new account, or one made before 18 December): asked once.
  if (state.account.interests === null) return <InterestsScreen first />;

  return <MainScreen name={state.account.displayName} interests={state.account.interests} />;
}

const open = (id: string) => router.push({ pathname: '/meeting/[id]', params: { id } });

function MainScreen({ name, interests }: { name: string; interests: readonly InterestId[] }) {
  const { color, radius, space } = useTheme();
  const { meetings, problem } = useMeetings(true);
  const [sentence, setSentence] = useState('');
  const box = useRef<TextInputInstance>(null);
  const upcoming = useMemo(
    () => (meetings ?? []).filter((m) => isUpcoming(m.starts_at)),
    [meetings],
  );
  // Read again at each start and three-hour mark, so "Next up" and "Happening now" change by themselves.
  const now = useLiveClock(upcoming.map((m) => m.starts_at));
  const next = pickNextUp(upcoming, now);
  const create = () => {
    if (sentence.trim()) handOver(sentence);
    setSentence('');
    router.push('/new-meeting');
  };
  const cardLook = {
    backgroundColor: color.canvas,
    borderColor: color.surface,
    borderRadius: radius.lg,
    padding: space.lg,
  };

  return (
    <Screen
      dock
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
      <Title>Your meetings</Title>
      <PromptBox
        ref={box}
        label="What's the plan? One sentence for Metz AI"
        example="Pizza at Dana's tomorrow at 19:30, bring 50 shekels."
        value={sentence}
        onChangeText={setSentence}
        onSend={create}
        sendLabel="Make a meeting from this sentence"
        maxLength={500}
      />
      {problem ? <Message>{problemMessage(problem, 'load')}</Message> : null}
      {next ? (
        <NextUp meeting={next} live={isLive(next.starts_at, now)} />
      ) : meetings && meetings.length === 0 ? (
        <View style={[styles.card, cardLook, { gap: space.md }]}>
          <View style={[styles.cardText, { gap: space.xs }]}>
            <Heading>No meetings yet</Heading>
            <Body muted>Write one sentence, get one link to share.</Body>
          </View>
          <MarkTile />
        </View>
      ) : null}
      {meetings && meetings.length > 0 ? (
        <LinkList
          items={[
            { label: `All meetings (${meetings.length})`, onPress: () => router.push('/meetings') },
          ]}
        />
      ) : null}
      <IdeasForYou
        interests={interests}
        onPick={(sentence) => {
          setSentence(sentence);
          box.current?.focus();
        }}
      />
    </Screen>
  );
}

// The next meeting on a soft card: "Next up" and how soon it starts on a small pink-orange pill (white
// words on it, the owner's choice, as on the main button), its title, when and where on one line, and
// the mark on a soft pink tile (in step 3, the meeting's kind). For the first three hours after it
// starts, "Happening now" with a pulsing dot, and a soft glow breathing around the card (Live.tsx).
function NextUp({ meeting, live }: { meeting: Meeting; live: boolean }) {
  const { color, radius, space, type } = useTheme();
  const where = meeting.place_name || meeting.address;
  const pulse = usePulse(live);
  const soon = live ? 'Happening now' : countdown(meeting.starts_at, meeting.time_zone);
  return (
    <View>
      {live ? <LiveGlow pulse={pulse} radius={radius.lg} /> : null}
      <Pressable
        role="button"
        accessibilityLabel={`Next up, ${soon}: ${meeting.title}`}
        accessibilityHint="Opens the meeting"
        onPress={() => open(meeting.id)}
        style={({ pressed }) => [
          styles.card,
          {
            backgroundColor: pressed ? color.surface : color.canvas,
            borderColor: color.surface,
            borderRadius: radius.lg,
            padding: space.lg,
            gap: space.md,
          },
        ]}
      >
        <View style={[styles.cardText, { gap: space.xs }]}>
          <View style={[styles.line, styles.wrap, { columnGap: space.sm, rowGap: space.xs }]}>
            <Small muted={false} style={[type.label, { color: color.text }]}>
              Next up
            </Small>
            <View
              style={[
                accentFill(color, false, 90),
                styles.badge,
                { borderRadius: radius.md, paddingHorizontal: space.sm, gap: space.xs },
              ]}
            >
              {live ? <LiveDot pulse={pulse} /> : null}
              <Small muted={false} style={[type.badge, { color: color.onAccent }]}>
                {soon}
              </Small>
            </View>
          </View>
          <Heading style={type.labelLarge} numberOfLines={2}>
            {meeting.title}
          </Heading>
          <Body muted numberOfLines={2}>
            {describeWhen(meeting.starts_at, meeting.time_zone)}
            {where ? ` · ${where}` : ''}
          </Body>
        </View>
        <MarkTile />
      </Pressable>
    </View>
  );
}

/** The Folded Pin on a soft pink square, at a card's end. Only decoration. */
function MarkTile() {
  const { color, radius } = useTheme();
  return (
    <View
      aria-hidden
      style={[styles.tile, { backgroundColor: color.accentSoft, borderRadius: radius.md }]}
    >
      <Image source={mark} style={styles.tileMark} />
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  name: { flexShrink: 1, alignItems: 'flex-start' },
  card: { flexDirection: 'row', alignItems: 'center', borderWidth: 1 },
  cardText: { flex: 1, minWidth: 0 },
  line: { flexDirection: 'row', alignItems: 'center' },
  // On a narrow phone the pill goes under "Next up" instead of squeezing it onto two lines; the ideas
  // go two to a row.
  wrap: { flexWrap: 'wrap' },
  spread: { justifyContent: 'space-between' },
  badge: { minHeight: 20, flexDirection: 'row', alignItems: 'center' },
  tile: { width: 56, height: 56, alignItems: 'center', justifyContent: 'center' },
  tileMark: { width: 32, height: 32 },
});
