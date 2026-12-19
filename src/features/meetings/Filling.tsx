// While Metz AI fills in a new meeting (the owner's ask of 18 December: quicker, and never the same
// boring wait): the form's boxes as soft grey shapes that glow gently, a line that says what the AI is
// doing ("Finding the place…"), and a tip that differs each time. When the answer comes, the screen
// swaps the shapes for the real boxes one by one. Still when the phone asks for less motion.
import { useEffect, useState } from 'react';
import { Animated, Easing, Image, StyleSheet, View } from 'react-native';

import { Small, useTheme } from '@/ui';
import { useLessMotion } from '@/ui/motion';

import { HAS_MAP } from '../map/PlacePicker';

const sparkle = require('../../../assets/images/sparkle.png');

const STEPS = [
  'Reading your sentence…',
  'Picking the day and time…',
  'Finding the place…',
  'Choosing what kind it is…',
  'Writing a summary for guests…',
];

// True of Metz today, and useful: nothing about features that aren't built yet.
const TIPS = [
  'Tip: say what to bring, and Metz AI puts it in the summary for guests.',
  'Tip: change anything later with one sentence, like “move it to 20:00”.',
  'Tip: the Today, Tomorrow and weekend buttons under the date save typing.',
  'Tip: a short title reads best on a phone, like “Pizza at Dana’s”.',
  'Metz never asks where you are: the only place it keeps is the meeting’s.',
  ...(HAS_MAP ? ['Tip: tap the map to put the pin exactly where you’ll meet.'] : []),
];

/** How tall the map is in the form (Gemini's direction 1: a strip under the address, 19 December). */
export const MAP_HEIGHT = 112;

/**
 * How tall each shape is: the form's boxes in the order they show (the title, the eight kinds four rows
 * high, the day and time with the quick days, the place's name, the address, the map with its line, the
 * summary with its count), about as tall as each box it stands for.
 */
export const SHAPES = [44, 200, 116, 64, 64, MAP_HEIGHT + 24, 108];

/** The line that says what the AI is doing, a new step every 0.9 seconds. */
export function FillingLine() {
  const { color, space } = useTheme();
  const [step, setStep] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setStep((s) => Math.min(s + 1, STEPS.length - 1)), 900);
    return () => clearInterval(timer);
  }, []);
  return (
    <View style={[styles.row, { gap: space.sm }]} aria-live="polite">
      <Image
        aria-hidden
        source={sparkle}
        style={[styles.sparkle, { tintColor: color.textMuted }]}
      />
      <Small>{STEPS[step]}</Small>
    </View>
  );
}

/** One box's soft grey shape, glowing gently while the AI works. */
export function Shape({ height }: { height: number }) {
  const { color, radius } = useTheme();
  const still = useLessMotion() !== false;
  const [glow] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (still) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(glow, {
          toValue: 1,
          duration: 700,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(glow, {
          toValue: 0,
          duration: 700,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [glow, still]);
  return (
    <Animated.View
      aria-hidden
      style={{
        height,
        borderRadius: radius.md,
        // The rows' lavender grey: the shapes stand on the form's grey cards (Gemini's direction 1).
        backgroundColor: color.surface,
        opacity: still ? 0.7 : glow.interpolate({ inputRange: [0, 1], outputRange: [0.45, 0.9] }),
      }}
    />
  );
}

/** A tip, picked anew each time New meeting fills in. */
export function useTip(): string {
  const [tip] = useState(() => TIPS[Math.floor(Math.random() * TIPS.length)]);
  return tip;
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  // As big as the sparkle by "Written by AI".
  sparkle: { width: 16, height: 16 },
});
