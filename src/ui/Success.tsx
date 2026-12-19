// The "done" moment after posting a new meeting (the owner's ask of 18 December; after a new account
// too until 19 December, when the sign-up went straight on to the interests step), like the tick a delivery app shows once an order is paid, in Metz's colours): a circle in
// the main colour (plain pink since 19 December, like the main buttons) pops in, a soft ring spreads out of it, a white tick draws itself from left to
// right, the words rise in, the phone gives a light "success" tap, and then onDone moves on.
// With less motion asked for (the phone's setting), everything shows at once, still with the tap.
import * as Haptics from 'expo-haptics';
import { useEffect, useEffectEvent, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, StyleSheet, View } from 'react-native';

import { useLessMotion } from './motion';
import { Screen } from './Screen';
import { Body, Title } from './Text';
import { space, useTheme } from './theme';

type Props = {
  /** The big words under the tick ("You're in!"). */
  title: string;
  /** A line under them, if any. */
  words?: string;
  /** Called once, when the moment is over: moves on to the next screen. */
  onDone: () => void;
};

/** How wide the circle is. */
const CIRCLE = 88;
/** The square the tick is drawn in, inside the circle. */
const TICK_BOX = 48;
/** The tick: its long arm, its short arm and how thick it is. */
const TICK_LONG = 34;
const TICK_SHORT = 16;
const TICK_THICK = 6;

/** When each part starts and how long it takes, in milliseconds. */
const POP = { at: 0, for: 380 };
const RING = { at: 220, for: 650 };
const TICK = { at: 380, for: 320 };
const WORDS = { at: 600, for: 320 };
/** When the screen moves on: a moment after everything has shown. */
const DONE_AT = 1700;
/** With less motion: everything at once, then a little longer to read it. */
const DONE_AT_STILL = 1200;
/** With a screen reader on: long enough for the words to be read out before the next screen. */
const DONE_AT_READER = 5000;
/** Android's "confirm" effect needs Android 11 (API 30); older phones get the key-press tap. */
const CONFIRM_FROM_API = 30;

/**
 * A light "success" tap: Android's own confirm effect (Android 11 and later; the key-press tap
 * before; both follow the phone's touch feedback setting and need no vibration permission),
 * iPhone's success feedback, and a short buzz where a browser allows it. Only a nicety: if the
 * phone can't, nothing happens.
 */
function successTap() {
  try {
    const tap =
      Platform.OS === 'android'
        ? Haptics.performAndroidHapticsAsync(
            Number(Platform.Version) >= CONFIRM_FROM_API
              ? Haptics.AndroidHaptics.Confirm
              : Haptics.AndroidHaptics.Virtual_Key,
          )
        : Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    tap.catch(() => undefined);
  } catch {
    // No haptics here: nothing to do.
  }
}

export function Success({ title, words, onDone }: Props) {
  const { color } = useTheme();
  const less = useLessMotion();
  const [pop] = useState(() => new Animated.Value(0));
  const [ring] = useState(() => new Animated.Value(0));
  const [tick] = useState(() => new Animated.Value(0));
  const [rise] = useState(() => new Animated.Value(0));
  // The latest onDone, without starting the moment over when the screen passes a new one.
  const finish = useEffectEvent(() => onDone());

  useEffect(() => {
    // Wait for the phone's answer on motion, so nothing starts moving and then jumps.
    if (less === null) return;
    let live = true;
    let doneTimer: ReturnType<typeof setTimeout> | undefined;
    let tapTimer: ReturnType<typeof setTimeout> | undefined;
    let all: Animated.CompositeAnimation | null = null;
    // Moves on when the moment is over, later with a screen reader on so the words are read out.
    const normal = less ? DONE_AT_STILL : DONE_AT;
    const moveOn = (after: number) => {
      if (live) doneTimer = setTimeout(finish, after);
    };
    AccessibilityInfo.isScreenReaderEnabled().then(
      (reader) => moveOn(reader ? DONE_AT_READER : normal),
      () => moveOn(normal),
    );
    // Phones read the words out after what they are reading now; the web reads the live words below.
    if (Platform.OS !== 'web') {
      const said = words ? `${title} ${words}` : title;
      AccessibilityInfo.announceForAccessibilityWithOptions(said, { queue: true });
    }
    if (less) {
      for (const value of [pop, tick, rise]) value.setValue(1);
      successTap();
    } else {
      // The phone's screen thread runs what it can (size and fading); the tick's width can't run there.
      const native = Platform.OS !== 'web';
      const run = (
        value: Animated.Value,
        part: { at: number; for: number },
        easing: (t: number) => number,
        onThread = native,
      ) =>
        Animated.timing(value, {
          toValue: 1,
          delay: part.at,
          duration: part.for,
          easing,
          useNativeDriver: onThread,
        });
      all = Animated.parallel([
        run(pop, POP, Easing.out(Easing.back(1.6))),
        run(ring, RING, Easing.out(Easing.quad)),
        run(tick, TICK, Easing.out(Easing.cubic), false),
        run(rise, WORDS, Easing.out(Easing.cubic)),
      ]);
      all.start();
      tapTimer = setTimeout(successTap, TICK.at + TICK.for);
    }
    return () => {
      live = false;
      all?.stop();
      clearTimeout(tapTimer);
      clearTimeout(doneTimer);
    };
  }, [less, pop, ring, tick, rise, title, words]);

  return (
    <Screen centered>
      <View style={styles.middle}>
        <View aria-hidden style={styles.mark}>
          <Animated.View
            style={[
              styles.circle,
              { backgroundColor: color.accentSoft },
              {
                // Unseen until it starts, then spreading out of the circle and fading.
                opacity: ring.interpolate({ inputRange: [0, 0.05, 1], outputRange: [0, 0.9, 0] }),
                transform: [
                  { scale: ring.interpolate({ inputRange: [0, 1], outputRange: [1, 1.7] }) },
                ],
              },
            ]}
          />
          <Animated.View
            style={[
              styles.circle,
              {
                backgroundColor: color.accent,
                opacity: pop.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0, 1, 1] }),
                transform: [
                  { scale: pop.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }) },
                ],
              },
            ]}
          >
            <Animated.View
              style={[
                styles.reveal,
                { width: tick.interpolate({ inputRange: [0, 1], outputRange: [0, TICK_BOX] }) },
              ]}
            >
              <View style={styles.tickBox}>
                <View style={[styles.tick, { borderColor: color.onAccent }]} />
              </View>
            </Animated.View>
          </Animated.View>
        </View>
        <Animated.View
          aria-live="polite"
          style={[
            styles.words,
            {
              opacity: rise,
              transform: [
                { translateY: rise.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) },
              ],
            },
          ]}
        >
          <Title center>{title}</Title>
          {words ? (
            <Body muted center>
              {words}
            </Body>
          ) : null}
        </Animated.View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  middle: { alignItems: 'center', gap: space.xl },
  mark: { width: CIRCLE, height: CIRCLE },
  circle: {
    position: 'absolute',
    width: CIRCLE,
    height: CIRCLE,
    borderRadius: CIRCLE / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Grows from nothing to the tick's square, uncovering the tick from left to right.
  reveal: {
    position: 'absolute',
    left: (CIRCLE - TICK_BOX) / 2,
    top: (CIRCLE - TICK_BOX) / 2,
    height: TICK_BOX,
    overflow: 'hidden',
  },
  tickBox: { width: TICK_BOX, height: TICK_BOX },
  // An L turned an eighth of a turn left: its short arm goes down, its long arm up to the right. Raised a
  // little, so the turned L sits in the middle of the circle.
  tick: {
    position: 'absolute',
    left: (TICK_BOX - TICK_LONG) / 2,
    top: (TICK_BOX - TICK_SHORT) / 2 - 6,
    width: TICK_LONG,
    height: TICK_SHORT,
    borderLeftWidth: TICK_THICK,
    borderBottomWidth: TICK_THICK,
    borderBottomLeftRadius: 2,
    transform: [{ rotate: '-45deg' }],
  },
  words: { alignItems: 'center', gap: space.sm, paddingHorizontal: space.lg },
});
