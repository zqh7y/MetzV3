// "Happening now" on the main screen's "Next up" card (the owner's pick of 18 December): for the first
// three hours of a meeting (LIVE_FOR), a small white dot pulses in the pill and a soft pink-orange
// glow breathes around the card. Both stand still, fully shown, when the phone asks for less motion,
// and stop while another screen covers the main screen.
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet } from 'react-native';

import { useTheme } from '@/ui';
import { useLessMotion } from '@/ui/motion';

import { soonestLiveChange } from './when';

/** One breath of the dot and the glow, in and then out again, in milliseconds each way. */
const BREATH = 1000;
/** The longest wait before looking at the clock again (a timer can't wait for weeks). */
const MAX_WAIT = 60 * 60 * 1000;
/** How wide the dot is. */
const DOT = 6;

/**
 * The time to judge these meetings by (which is happening now, which is Next up): read again just
 * after any of them starts or reaches LIVE_FOR, while the screen stays open. When the list changes
 * after the clock was last read (a meeting added, moved or deleted), it is read again at once if a
 * start or a LIVE_FOR mark passed in between.
 */
export function useLiveClock(startsAts: readonly string[]): number {
  const [now, setNow] = useState(() => Date.now());
  const key = startsAts.join('\n');
  useEffect(() => {
    const starts = key === '' ? [] : key.split('\n');
    const time = Date.now();
    const next = soonestLiveChange(starts, time);
    // Different answers mean a start or a mark passed between the two readings.
    const outOfDate = next !== soonestLiveChange(starts, now);
    if (next === null && !outOfDate) return;
    const wait = outOfDate || next === null ? 0 : Math.min(next - time + 50, MAX_WAIT);
    const timer = setTimeout(() => setNow(Date.now()), wait);
    return () => clearTimeout(timer);
  }, [key, now]);
  return now;
}

/**
 * The breathing shared by the dot and the glow: 0 at rest, still at 0 with less motion, and only
 * while this screen is the one shown.
 */
export function usePulse(on: boolean): Animated.Value {
  const less = useLessMotion();
  const [pulse] = useState(() => new Animated.Value(0));
  const moving = on && less === false;
  useEffect(() => {
    if (!moving) pulse.setValue(0);
  }, [moving, pulse]);
  useFocusEffect(
    useCallback(() => {
      if (!moving) return undefined;
      const native = Platform.OS !== 'web';
      const breathe = (toValue: number) =>
        Animated.timing(pulse, {
          toValue,
          duration: BREATH,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: native,
        });
      const loop = Animated.loop(Animated.sequence([breathe(1), breathe(0)]));
      loop.start();
      return () => {
        loop.stop();
        pulse.setValue(0);
      };
    }, [moving, pulse]),
  );
  return pulse;
}

/** The glow, under the card in a box the card's size. Only decoration. */
export function LiveGlow({ pulse, radius }: { pulse: Animated.Value; radius: number }) {
  const { color, shadow } = useTheme();
  return (
    <Animated.View
      aria-hidden
      style={[
        StyleSheet.absoluteFill,
        styles.under,
        shadow.live,
        {
          borderRadius: radius,
          backgroundColor: color.canvas,
          opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 0.4] }),
        },
      ]}
    />
  );
}

/** The dot in the "Happening now" pill. Only decoration: the pill's words say it. */
export function LiveDot({ pulse }: { pulse: Animated.Value }) {
  const { color } = useTheme();
  return (
    <Animated.View
      aria-hidden
      style={[
        styles.dot,
        {
          backgroundColor: color.onAccent,
          opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 0.35] }),
          transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.4] }) }],
        },
      ]}
    />
  );
}

const styles = StyleSheet.create({
  under: { pointerEvents: 'none' },
  dot: { width: DOT, height: DOT, borderRadius: DOT / 2 },
});
