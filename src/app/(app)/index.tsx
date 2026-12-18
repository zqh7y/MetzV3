// The main screen, the first one for someone with an account: a white page. At the very top, under
// the status bar, a still map strip 100 high and the full width, only decoration (the owner's ask of
// 18 December), with a pin for each upcoming meeting whose address has a point, fading into the page
// at its bottom; under it, "Hi," and the person's name (it opens their account) and Metz's logo,
// small; then "Your meetings", the box for Metz AI (PromptBox: one sentence, with a turning ring of
// colours so it reads as a prompt, not a search) with ideas under it, the next meeting, Upcoming and
// Past, and "Create meeting" pinned at the bottom on a soft grey dock with a dashed line. The box's send arrow and "Create meeting" both
// open New meeting with the sentence (handed over in memory, never in the address), which fills it in. It was a map screen like Airbnb's (the map across the top,
// this page as a sheet over its bottom) until the owner took the big map off. Whatever the map shows
// can only be the places organisers typed for their meetings: Metz never asks where anyone is.
// Its look (18 December, step 1 of the owner's "make it look better"): Gemini's drawing of it, which
// the owner liked, in Metz's own pieces: the logo (the Folded Pin and "metz"), a send arrow in the
// sentence box (since, the box for Metz AI), ideas with an emoji, "Next up" on a soft card with how soon it starts on a
// pink-orange pill, and Upcoming and Past as tabs with a line under the chosen one. Not taken from
// the drawing: the photo by the name (no photos in Metz), the buttons for filters and "my location"
// (Metz never asks where anyone is). "Create meeting" has the app's usual corners of 8, a little round
// (the owner's ask of 18 December: "round but not too much"; it was square before).
import { router } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  type TextInputInstance,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAccount } from '@/features/account/AccountProvider';
import { AccountUnavailable } from '@/features/account/AccountUnavailable';
import { MeetingsMap } from '@/features/map/MeetingsMap';
import type { Meeting } from '@/features/meetings/api';
import { handOver } from '@/features/meetings/handoff';
import { problemMessage } from '@/features/meetings/messages';
import { useMeetings } from '@/features/meetings/use-meetings';
import { countdown, describeWhen, isUpcoming } from '@/features/meetings/when';
import {
  Body,
  Button,
  Chip,
  Heading,
  Logo,
  Message,
  NameButton,
  PromptBox,
  Screen,
  Small,
  Title,
  useTheme,
} from '@/ui';
import { accentFill, fadeInto, mapStripHeight } from '@/ui/theme';

const mark = require('../../../assets/images/logo-mark.png');

export default function Home() {
  const { state } = useAccount();

  if (state.status === 'unavailable') return <AccountUnavailable />;
  if (state.status !== 'ready') return <Screen>{null}</Screen>;

  return <MainScreen name={state.account.displayName} />;
}

// Ideas under the sentence box: each starts a sentence to finish. The emoji is only decoration:
// screen readers hear the words.
const IDEAS = [
  { emoji: '🍕', label: 'Pizza night', start: 'Pizza night at ' },
  { emoji: '📚', label: 'Study session', start: 'Study session at ' },
  { emoji: '⚽', label: 'Football', start: 'Football in the park on ' },
  { emoji: '🎂', label: 'Birthday', start: 'Birthday party at ' },
  { emoji: '🍽️', label: 'Dinner', start: 'Dinner with friends at ' },
];

const open = (id: string) => router.push({ pathname: '/meeting/[id]', params: { id } });

function MainScreen({ name }: { name: string }) {
  const { color, radius, space, type } = useTheme();
  const { meetings, problem } = useMeetings(true);
  const [sentence, setSentence] = useState('');
  const [tab, setTab] = useState<'upcoming' | 'past'>('upcoming');
  const box = useRef<TextInputInstance>(null);
  const upcoming = useMemo(
    () => (meetings ?? []).filter((m) => isUpcoming(m.starts_at)),
    [meetings],
  );
  const past = useMemo(
    () => (meetings ?? []).filter((m) => !isUpcoming(m.starts_at)).reverse(),
    [meetings],
  );
  const points = useMemo(
    () =>
      upcoming.flatMap((m) =>
        m.lat !== null && m.lng !== null
          ? [{ id: m.id, lat: m.lat, lng: m.lng, title: m.title }]
          : [],
      ),
    [upcoming],
  );
  const insets = useSafeAreaInsets();
  const stripHeight = insets.top + mapStripHeight;
  const shown = tab === 'upcoming' ? upcoming.slice(1) : past;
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
      top={
        <View style={{ height: stripHeight }}>
          {/* Google's logo and the pins stay above the fade (its terms want the logo seen). */}
          <MeetingsMap
            style={StyleSheet.absoluteFill}
            height={stripHeight}
            topInset={insets.top}
            bottomInset={FADE}
            points={points}
            onPointPress={open}
            still
          />
          <View aria-hidden style={[styles.fade, fadeInto(color.background)]} />
        </View>
      }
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
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="always"
        contentContainerStyle={{ gap: space.sm }}
      >
        {IDEAS.map((idea) => (
          <Chip
            key={idea.label}
            label={`${idea.emoji} ${idea.label}`}
            accessibilityLabel={`Start with: ${idea.label}`}
            onPress={() => {
              setSentence(idea.start);
              box.current?.focus();
            }}
          />
        ))}
      </ScrollView>
      {problem ? <Message>{problemMessage(problem, 'load')}</Message> : null}
      {upcoming[0] ? (
        <NextUp meeting={upcoming[0]} />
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
            <Small center>
              {tab === 'upcoming' ? 'Nothing else coming up.' : 'No past meetings.'}
            </Small>
          ) : (
            shown.map((m) => <MeetingRow key={m.id} meeting={m} soon={tab === 'upcoming'} />)
          )}
        </View>
      ) : null}
    </Screen>
  );
}

// The next meeting on a soft card: "Next up" and how soon it starts on a small pink-orange pill (white
// words on it, the owner's choice, as on the main button), its title, when and where on one line, and
// the mark on a soft pink tile (in step 3, the meeting's kind).
function NextUp({ meeting }: { meeting: Meeting }) {
  const { color, radius, space, type } = useTheme();
  const where = meeting.place_name || meeting.address;
  const soon = countdown(meeting.starts_at, meeting.time_zone);
  return (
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
        <View style={[styles.line, { gap: space.sm }]}>
          <Small muted={false} style={[type.label, { color: color.text }]}>
            Next up
          </Small>
          <View
            style={[
              accentFill(color, false, 90),
              styles.badge,
              { borderRadius: radius.md, paddingHorizontal: space.sm },
            ]}
          >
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
      <View style={[styles.cardText, { gap: space.xs }]}>
        <Body numberOfLines={1}>{meeting.title}</Body>
        <Small>{describeWhen(meeting.starts_at, meeting.time_zone)}</Small>
      </View>
      {soon ? <Small>{countdown(meeting.starts_at, meeting.time_zone)}</Small> : null}
    </Pressable>
  );
}

/** How tall the fade at the map strip's bottom is. */
const FADE = 24;

const styles = StyleSheet.create({
  // Over the map, so taps on it go through to the map's pins.
  fade: { position: 'absolute', left: 0, right: 0, bottom: 0, height: FADE, pointerEvents: 'none' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  name: { flexShrink: 1, alignItems: 'flex-start' },
  card: { flexDirection: 'row', alignItems: 'center', borderWidth: 1 },
  cardText: { flex: 1, minWidth: 0 },
  line: { flexDirection: 'row', alignItems: 'center' },
  badge: { minHeight: 20, justifyContent: 'center' },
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
  tile: { width: 56, height: 56, alignItems: 'center', justifyContent: 'center' },
  tileMark: { width: 32, height: 32 },
});
