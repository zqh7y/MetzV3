// The main screen, the first one for someone with an account: the owner's pick of 18 December, a map
// screen like Airbnb's (the map across the top, a pill floating on it, a white sheet with rounded
// corners under it), after he turned down a loud, maximalist one. From the very top of the screen,
// under the status bar: the map, with "Hi," and the person's name on a white pill floating on it
// (it opens their account). Over the map's bottom, the white sheet: "Your meetings", for now a card
// saying there are none (making meetings is phase 3 of docs/project/plan-v1.md), and "Create
// meeting" pinned at its bottom, which opens New meeting.
// The map (Google Maps on Android) starts on the country of the phone's region setting. Whatever it
// will show can only be the places organisers type for their meetings: Metz never asks where anyone
// is.
import { router } from 'expo-router';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAccount } from '@/features/account/AccountProvider';
import { AccountUnavailable } from '@/features/account/AccountUnavailable';
import { MeetingsMap } from '@/features/map/MeetingsMap';
import { Body, Button, Heading, NameButton, Screen, Title, useTheme } from '@/ui';
import { contentMaxWidth, mapShare, pillHeight } from '@/ui/theme';

export default function Home() {
  const { state } = useAccount();

  if (state.status === 'unavailable') return <AccountUnavailable />;
  if (state.status !== 'ready') return <Screen>{null}</Screen>;

  return <MapHome name={state.account.displayName} />;
}

function MapHome({ name }: { name: string }) {
  const { color, radius, shadow, space } = useTheme();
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
              onPress={() => router.push('/new-meeting')}
            />
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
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
