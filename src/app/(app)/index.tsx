// The main screen, the first one for someone with an account: the owner's pick of 18 December, a map
// screen like Airbnb's (the map across the top, a pill floating on it, a white sheet with rounded
// corners under it), after he turned down a loud, maximalist one. From the very top of the screen,
// under the status bar: the map, with "Hi," and the person's name on a white pill floating on it
// (it opens their account). Over the map's bottom, the white sheet: "Your meetings", a box for one
// sentence with ideas under it, the next meeting, Upcoming and Past, and "Create meeting" pinned at
// its bottom, which opens New meeting with the sentence (handed over in memory, never in the
// address) and fills it in. The map shows a pin for each meeting whose address has a point.
// The map (Google Maps on Android) starts on the country of the phone's region setting. Whatever it
// will show can only be the places organisers type for their meetings: Metz never asks where anyone
// is.
import { router } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  type TextInputInstance,
  useWindowDimensions,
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
import { describeWhen, isUpcoming } from '@/features/meetings/when';
import {
  Body,
  Button,
  Chip,
  Field,
  Heading,
  Message,
  NameButton,
  Screen,
  Small,
  Title,
  useTheme,
} from '@/ui';
import { contentMaxWidth, mapShare, pillHeight } from '@/ui/theme';

export default function Home() {
  const { state } = useAccount();

  if (state.status === 'unavailable') return <AccountUnavailable />;
  if (state.status !== 'ready') return <Screen>{null}</Screen>;

  return <MapHome name={state.account.displayName} />;
}

// Ideas under the sentence box: each starts a sentence to finish.
const IDEAS = [
  { label: 'Dinner with friends', start: 'Dinner with friends at ' },
  { label: 'Football in the park', start: 'Football in the park on ' },
  { label: 'Study session', start: 'Study session at ' },
  { label: 'Birthday party', start: 'Birthday party at ' },
];

const open = (id: string) => router.push({ pathname: '/meeting/[id]', params: { id } });

function MapHome({ name }: { name: string }) {
  const { color, radius, shadow, space, type } = useTheme();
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
  const shown = tab === 'upcoming' ? upcoming.slice(1) : past;
  const create = () => {
    if (sentence.trim()) handOver(sentence);
    setSentence('');
    router.push('/new-meeting');
  };
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  // Where the sheet starts, and the map under it: the map runs on under the sheet's rounded top
  // corners, so streets show around them.
  const sheetTop = Math.round(height * mapShare);
  const mapHeight = sheetTop + radius.xl;
  const pillTop = insets.top + space.md;

  return (
    <View style={[styles.fill, { backgroundColor: color.background }]}>
      <MeetingsMap
        style={[styles.map, { height: mapHeight }]}
        height={mapHeight}
        topInset={pillTop + pillHeight + space.md}
        bottomInset={radius.xl}
        points={points}
        onPointPress={open}
      />
      <View
        style={[
          styles.pillRow,
          {
            top: pillTop,
            paddingLeft: space.xl + insets.left,
            paddingRight: space.xl + insets.right,
          },
        ]}
      >
        <NameButton name={name} onPress={() => router.push('/account')} />
      </View>
      <View
        style={[
          styles.fill,
          shadow.sheet,
          {
            marginTop: sheetTop,
            backgroundColor: color.background,
            borderTopLeftRadius: radius.xl,
            borderTopRightRadius: radius.xl,
          },
        ]}
      >
        <ScrollView
          style={styles.fill}
          contentContainerStyle={[
            styles.scroll,
            { paddingHorizontal: space.xl, paddingTop: space.xl, paddingBottom: space.lg },
          ]}
        >
          <View style={[styles.content, { gap: space.lg }]}>
            <Title center>Your meetings</Title>
            <Field
              ref={box}
              label="What's the plan? One sentence"
              example="Pizza at Dana's tomorrow at 19:30, bring 50 shekels."
              value={sentence}
              onChangeText={setSentence}
              maxLength={500}
              multiline
              autoCapitalize="sentences"
              autoCorrect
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
                  label={idea.label}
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
              <Pressable
                role="button"
                accessibilityHint="Opens the meeting"
                onPress={() => open(upcoming[0].id)}
                style={({ pressed }) => [
                  shadow.card,
                  {
                    backgroundColor: pressed ? color.surface : color.background,
                    borderRadius: radius.lg,
                    padding: space.xl,
                    gap: space.xs,
                  },
                ]}
              >
                <Small>Next up</Small>
                <Heading>{upcoming[0].title}</Heading>
                <Body muted>{describeWhen(upcoming[0].starts_at, upcoming[0].time_zone)}</Body>
                {upcoming[0].place_name || upcoming[0].address ? (
                  <Body muted>{upcoming[0].place_name || upcoming[0].address}</Body>
                ) : null}
              </Pressable>
            ) : meetings && meetings.length === 0 ? (
              <View
                style={[
                  shadow.card,
                  {
                    backgroundColor: color.background,
                    borderRadius: radius.lg,
                    padding: space.xl,
                    gap: space.xs,
                  },
                ]}
              >
                <Heading style={styles.center}>No meetings yet</Heading>
                <Body muted center>
                  Write one sentence, get one link to share. Your meetings show up here.
                </Body>
              </View>
            ) : null}
            {meetings && meetings.length > 0 ? (
              <View style={{ gap: space.sm }}>
                <View role="tablist" style={[styles.tabs, { gap: space.sm }]}>
                  {(['upcoming', 'past'] as const).map((which) => (
                    <Pressable
                      key={which}
                      role="tab"
                      aria-selected={tab === which}
                      onPress={() => setTab(which)}
                      style={({ pressed }) => [
                        styles.tab,
                        {
                          borderRadius: radius.md,
                          backgroundColor:
                            tab === which
                              ? color.text
                              : pressed
                                ? color.surfacePressed
                                : color.surface,
                        },
                      ]}
                    >
                      <Small
                        muted={false}
                        style={[
                          type.label,
                          { color: tab === which ? color.background : color.text },
                        ]}
                      >
                        {which === 'upcoming'
                          ? `Upcoming (${upcoming.length})`
                          : `Past (${past.length})`}
                      </Small>
                    </Pressable>
                  ))}
                </View>
                {shown.length === 0 ? (
                  <Small center>
                    {tab === 'upcoming' ? 'Nothing else coming up.' : 'No past meetings.'}
                  </Small>
                ) : (
                  shown.map((m) => <MeetingRow key={m.id} meeting={m} />)
                )}
              </View>
            ) : null}
          </View>
        </ScrollView>
        {/* The pinned button's place, spaced as Screen's footer (src/ui/Screen.tsx), which this
            screen doesn't use: its map has to run under the status bar. */}
        <View
          style={{
            paddingHorizontal: space.xl,
            paddingTop: space.sm,
            paddingBottom: space.md + insets.bottom,
          }}
        >
          <View style={styles.content}>
            <Button
              label="Create meeting"
              square
              accessibilityHint="Opens a new meeting"
              onPress={create}
            />
          </View>
        </View>
      </View>
    </View>
  );
}

function MeetingRow({ meeting }: { meeting: Meeting }) {
  const { color, radius, space } = useTheme();
  return (
    <Pressable
      role="button"
      accessibilityHint="Opens the meeting"
      onPress={() => open(meeting.id)}
      style={({ pressed }) => ({
        backgroundColor: pressed ? color.surfacePressed : color.surface,
        borderRadius: radius.md,
        paddingHorizontal: space.md,
        paddingVertical: space.sm,
        gap: space.xs,
      })}
    >
      <Body numberOfLines={1}>{meeting.title}</Body>
      <Small>{describeWhen(meeting.starts_at, meeting.time_zone)}</Small>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  tabs: { flexDirection: 'row' },
  tab: { flex: 1, minHeight: 36, alignItems: 'center', justifyContent: 'center' },
  map: { position: 'absolute', top: 0, left: 0, right: 0 },
  // The pill, in the middle of the screen's width; touches around it reach the map.
  pillRow: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    pointerEvents: 'box-none',
  },
  scroll: { flexGrow: 1, alignItems: 'center' },
  content: { width: '100%', maxWidth: contentMaxWidth, alignSelf: 'center' },
  center: { textAlign: 'center' },
});
