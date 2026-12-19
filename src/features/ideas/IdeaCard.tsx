// "Ideas for you" on the main screen: one idea at a time (the owner's picks of 19 December), with
// how many people it suits, about what it costs, how long it takes, the best time of day, what to bring
// and the kind of place (written by us: no search, no location, the owner's choice of 19 December).
// "Use this idea" starts the sentence; "Next idea" shows another.
// Since 19 December (the owner's ask: the screen looked made by an AI, and Gemini's calmer drawings
// had to be read to be understood) a section of the page under a thin line, not a card: the details
// as short labelled rows ("People", "Cost"...) read at a glance, in place of an emoji for each.
// Later that day (the owner's ask: "for somebody who doesn't understand the language") each row got
// a thin grey line icon in front of its label, the time of day's matching it (sunrise, sun, moon...):
// his pick over the phone's emoji ("it looks cheap") and small 3D pictures. Pictures for the eye only,
// so screen readers read the words alone.
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { getLocales } from 'expo-localization';
import { useEffect, useMemo, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';

import { INTERESTS, type InterestId } from '@/features/account/interests';
import { Body, Button, useTheme } from '@/ui';
import { useLessMotion } from '@/ui/motion';
import { controlHeight } from '@/ui/theme';

import { bestIcon, bestText, costText, type DetailIcon, durationText, peopleText } from './details';
import { IDEAS, ideasFor } from './ideas';

/** The labels' column: the longest label ("People", "Where") and a gap, on the base of 4. */
const LABEL_WIDTH = 64;
/** The icons' column in front of the labels, and the icon's size in it, on the base of 4. */
const ICON_WIDTH = 24;
const ICON_SIZE = 20;

/** Each detail's line icon (Lucide's, assets/images/icons/LICENSE-lucide.txt). */
const ICONS: Record<DetailIcon, number> = {
  users: require('../../../assets/images/icons/users.svg'),
  wallet: require('../../../assets/images/icons/wallet.svg'),
  timer: require('../../../assets/images/icons/timer.svg'),
  sunrise: require('../../../assets/images/icons/sunrise.svg'),
  sun: require('../../../assets/images/icons/sun.svg'),
  'cloud-sun': require('../../../assets/images/icons/cloud-sun.svg'),
  moon: require('../../../assets/images/icons/moon.svg'),
  clock: require('../../../assets/images/icons/clock.svg'),
  backpack: require('../../../assets/images/icons/backpack.svg'),
  'map-pin': require('../../../assets/images/icons/map-pin.svg'),
};

export function IdeasForYou({
  interests,
  divider = true,
  onPick,
}: {
  interests: readonly InterestId[];
  /** The thin line above; off when a lined list just above already draws one. */
  divider?: boolean;
  /** The sentence to start in the box for Metz AI. */
  onPick: (sentence: string) => void;
}) {
  const { color, space, type } = useTheme();
  const less = useLessMotion();
  const [seed] = useState(() => Math.floor(Math.random() * 2 ** 31));
  const ideas = useMemo(() => ideasFor(interests, seed, IDEAS.length), [interests, seed]);
  const [at, setAt] = useState(0);
  const idea = ideas[at % ideas.length];
  const [region] = useState(() => getLocales()[0]?.regionCode ?? null);
  // The new idea rises in a little and fades in; all at once when the phone asks for less motion.
  const [shown] = useState(() => new Animated.Value(1));
  useEffect(() => {
    if (at === 0 || less !== false) return;
    shown.setValue(0);
    const rise = Animated.timing(shown, { toValue: 1, duration: 240, useNativeDriver: true });
    rise.start();
    return () => rise.stop();
  }, [at, less, shown]);
  if (!idea) return null;

  const move = {
    opacity: shown,
    transform: [{ translateY: shown.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) }],
  };
  const topic = interestLabel(idea.interest);

  return (
    <View
      style={[
        divider ? { ...styles.section, borderTopColor: color.surface } : null,
        // 24 from the line to the words either way: the screen's gap of 16 and 8 more without it.
        { paddingTop: divider ? space.xl : space.sm, gap: space.lg },
      ]}
    >
      <Animated.View style={[{ gap: space.md }, move]} aria-live="polite">
        <View style={{ gap: space.xs }}>
          <Text style={[type.fieldName, { color: color.link }]}>
            {topic ? `Idea for you · ${topic}` : 'Idea for you'}
          </Text>
          <Text role="heading" aria-level={2} style={[type.cardTitle, { color: color.text }]}>
            {idea.title}
          </Text>
        </View>
        <View style={{ gap: space.sm }}>
          <Detail icon="users" label="People" text={peopleText(idea.people)} />
          <Detail icon="wallet" label="Cost" text={costText(idea.cost, region)} />
          <Detail icon="timer" label="Time" text={durationText(idea.minutes)} />
          <Detail icon={bestIcon(idea.best)} label="When" text={bestText(idea.best)} />
          <Detail icon="backpack" label="Bring" text={idea.bring} />
          <Detail icon="map-pin" label="Where" text={idea.place} />
        </View>
      </Animated.View>

      <View style={[styles.line, { gap: space.sm }]}>
        <CardButton
          label="Use this idea"
          accessibilityLabel={`Use this idea: ${idea.title}`}
          accessibilityHint="Puts it in the box for Metz AI"
          outlined
          onPress={() => onPick(idea.start)}
        />
        <CardButton
          label="Next idea"
          accessibilityHint="Shows another idea"
          onPress={() => setAt((value) => value + 1)}
        />
      </View>
      <Button
        label={interests.length > 0 ? 'Change your interests' : 'Choose your interests'}
        variant="quiet"
        onPress={() => router.push('/interests')}
      />
    </View>
  );
}

const interestLabel = (id: InterestId) => INTERESTS.find((interest) => interest.id === id)?.label;

/**
 * One detail: its line icon (for the eye only), its label in grey, then its words; a long one wraps
 * under itself, not under the label.
 */
function Detail({ icon, label, text }: { icon: DetailIcon; label: string; text: string }) {
  const { color, space, type } = useTheme();
  return (
    <View style={[styles.line, styles.top, { gap: space.sm }]}>
      <View aria-hidden style={[styles.icon, { height: type.body.lineHeight }]}>
        <Image
          source={ICONS[icon]}
          style={styles.iconImage}
          accessibilityElementsHidden
          aria-hidden
        />
      </View>
      <Text style={[type.label, styles.label, { color: color.textMuted }]}>{label}</Text>
      <Body style={styles.grow}>{text}</Body>
    </View>
  );
}

/**
 * A button under the idea: outlined is white with the boxes' soft edge and dark words; the other has
 * no edge and the links' pink words, quieter.
 */
function CardButton({
  label,
  accessibilityLabel,
  accessibilityHint,
  outlined = false,
  onPress,
}: {
  label: string;
  accessibilityLabel?: string;
  accessibilityHint: string;
  outlined?: boolean;
  onPress: () => void;
}) {
  const { color, radius, space, type } = useTheme();
  return (
    <Pressable
      role="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityHint={accessibilityHint}
      onPress={onPress}
      style={({ pressed }) => [
        styles.cardButton,
        {
          minHeight: controlHeight,
          borderRadius: radius.md,
          paddingHorizontal: space.md,
          borderColor: outlined ? color.fieldEdge : 'transparent',
          backgroundColor: pressed ? color.surfacePressed : color.field,
        },
      ]}
    >
      <Text style={[type.button, { color: outlined ? color.text : color.link }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  section: { borderTopWidth: 1 },
  line: { flexDirection: 'row', alignItems: 'center' },
  top: { alignItems: 'flex-start' },
  // At least the column's width, so the words start in one line; wider with a large text size.
  label: { minWidth: LABEL_WIDTH },
  // The icon sits in the middle of the first line's height, so it lines up with the label.
  icon: { width: ICON_WIDTH, alignItems: 'center', justifyContent: 'center' },
  iconImage: { width: ICON_SIZE, height: ICON_SIZE },
  grow: { flex: 1, minWidth: 0 },
  cardButton: { flex: 1, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
});
