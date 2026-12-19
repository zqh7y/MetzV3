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
// The idea can be swiped left for the next one (the owner's ask of 19 December): it follows the
// finger, and past a quarter of the screen (or a quick flick) it leaves to the left and the next idea
// comes in from the right; "Next idea" does the same. With less motion asked for, the swipe still
// works and the idea simply changes.
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { getLocales } from 'expo-localization';
import { useEffect, useMemo, useState } from 'react';
import {
  Animated,
  Easing,
  PanResponder,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';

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
/** How far a swipe must go to change the idea (or a quarter of the screen, if less), and a flick's speed. */
const SWIPE_BY = 96;
const FLICK_SPEED = 0.5;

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
  /** How the sentence starts, for New meeting. */
  onPick: (sentence: string) => void;
}) {
  const { color, space, type } = useTheme();
  const less = useLessMotion();
  const [seed] = useState(() => Math.floor(Math.random() * 2 ** 31));
  const ideas = useMemo(() => ideasFor(interests, seed, IDEAS.length), [interests, seed]);
  const [at, setAt] = useState(0);
  const idea = ideas[at % ideas.length];
  const [region] = useState(() => getLocales()[0]?.regionCode ?? null);
  const { width } = useWindowDimensions();
  // Where the idea is across the screen: 0 in place, below 0 leaving to the left.
  const [x] = useState(() => new Animated.Value(0));
  // The next idea comes in from the right and fades in; at once when the phone asks for less motion.
  useEffect(() => {
    if (at === 0 || less !== false) {
      x.setValue(0);
      return;
    }
    x.setValue(width / 2);
    const come = Animated.timing(x, {
      toValue: 0,
      duration: 240,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    come.start();
    return () => come.stop();
  }, [at, less, x, width]);
  // While the idea leaves, a second swipe or tap waits.
  const [leaving, setLeaving] = useState(false);
  const { next, swipe } = useMemo(() => {
    const next = () => {
      if (leaving) return;
      if (less !== false) {
        x.setValue(0);
        setAt((value) => value + 1);
        return;
      }
      setLeaving(true);
      Animated.timing(x, {
        toValue: -width,
        duration: 200,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }).start(() => {
        setLeaving(false);
        setAt((value) => value + 1);
      });
    };
    const back = () => Animated.spring(x, { toValue: 0, useNativeDriver: true }).start();
    const swipe = PanResponder.create({
      // Only a sideways move: an up or down one still scrolls the page.
      onMoveShouldSetPanResponder: (_, move) =>
        Math.abs(move.dx) > 8 && Math.abs(move.dx) > Math.abs(move.dy) * 1.5,
      onPanResponderTerminationRequest: () => false,
      // Follows the finger to the left; to the right only a little, as there is nothing there.
      onPanResponderMove: (_, move) => {
        if (less === false && !leaving) x.setValue(move.dx < 0 ? move.dx : move.dx / 4);
      },
      onPanResponderRelease: (_, move) => {
        const far = move.dx < -Math.min(SWIPE_BY, width / 4);
        const flick = move.dx < -24 && move.vx < -FLICK_SPEED;
        if (far || flick) next();
        else back();
      },
      onPanResponderTerminate: back,
    });
    return { next, swipe };
  }, [leaving, less, width, x]);
  if (!idea) return null;

  const move = {
    opacity: x.interpolate({ inputRange: [-width, 0, width], outputRange: [0, 1, 0] }),
    transform: [{ translateX: x }],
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
      <Animated.View style={[{ gap: space.md }, move]} aria-live="polite" {...swipe.panHandlers}>
        <View style={{ gap: space.xs }}>
          {/* Never selectable: on the web a mouse drag would select the words, which ends the swipe. */}
          <Text selectable={false} style={[type.fieldName, { color: color.link }]}>
            {topic ? `Idea for you · ${topic}` : 'Idea for you'}
          </Text>
          <Text
            selectable={false}
            role="heading"
            aria-level={2}
            style={[type.cardTitle, { color: color.text }]}
          >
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
          accessibilityHint="Opens New meeting with this idea"
          outlined
          onPress={() => onPick(idea.start)}
        />
        <CardButton label="Next idea" accessibilityHint="Shows another idea" onPress={next} />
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
      <Text selectable={false} style={[type.label, styles.label, { color: color.textMuted }]}>
        {label}
      </Text>
      <Body selectable={false} style={styles.grow}>
        {text}
      </Body>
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
