// The main screen's box for Metz AI: one sentence about the plan, and a round send button that makes
// a meeting from it. The owner's ask of 18 December, "like in Google's AI", so that it reads as a
// prompt and not a search: a ring of Metz's colours (rainbow in theme.ts) turning slowly around it, a
// soft glow, stronger while it is typed in, "Metz AI" with a sparkle at its top, room for a sentence
// of a few lines, a line on what the AI does, and the send arrow on a square with round corners (the
// owner's ask, 18 December, instead of a circle), which fades and can't be pressed while the box is
// empty. The ring stands still when the phone asks for less motion (Reduce motion,
// Remove animations) and while another screen is on top. Only decoration: a phone that can't draw the
// colours shows a plain pink ring.
import { useFocusEffect } from 'expo-router';
import { type Ref, useCallback, useEffect, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  type TextInputInstance,
  type TextStyle,
  View,
} from 'react-native';

import { accentFill, controlHeight, rainbow, useTheme } from './theme';

const sparkle = require('../../assets/images/sparkle.png');
const arrowUp = require('../../assets/images/arrow-up.png');

type Props = {
  /** The box's name for screen readers. */
  label: string;
  /** Shown in grey inside the empty box. */
  example: string;
  value: string;
  onChangeText: (text: string) => void;
  /** The send button: makes a meeting from the sentence. */
  onSend: () => void;
  /** The send button's name for screen readers. */
  sendLabel: string;
  maxLength: number;
  ref?: Ref<TextInputInstance>;
};

/** How thick the ring is. */
const RING = 2;
/** One turn of the ring, in milliseconds: slow, so it feels alive without pulling at the eye. */
const TURN = 6000;
/** The send button, 40 across; 44 to a finger. */
const SEND = 40;

export function PromptBox({
  label,
  example,
  value,
  onChangeText,
  onSend,
  sendLabel,
  maxLength,
  ref,
}: Props) {
  const { color, radius, space, type, shadow } = useTheme();
  const [focused, setFocused] = useState(false);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [spin] = useState(() => new Animated.Value(0));
  const still = useLessMotion() !== false;
  const empty = value.trim() === '';

  // Turns only while this screen is the one shown, and the phone hasn't asked for less motion.
  useFocusEffect(
    useCallback(() => {
      if (still) return undefined;
      const turning = Animated.loop(
        Animated.timing(spin, {
          toValue: 1,
          duration: TURN,
          easing: Easing.linear,
          // On a phone it turns on the screen's own thread; the web has none.
          useNativeDriver: Platform.OS !== 'web',
        }),
      );
      turning.start();
      return () => {
        turning.stop();
        spin.setValue(0);
      };
    }, [still, spin]),
  );

  // A square of the colours as wide as the box's diagonal, so it covers the box however it turns;
  // the box shows only its edge, as the ring.
  const side = Math.ceil(Math.hypot(size.width, size.height));
  const rotate = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });

  return (
    <View style={[{ borderRadius: radius.lg }, focused ? shadow.glowFocus : shadow.glow]}>
      <View
        onLayout={(event) => {
          const { width, height } = event.nativeEvent.layout;
          setSize({ width, height });
        }}
        style={[
          styles.ring,
          { borderRadius: radius.lg, padding: RING, backgroundColor: color.accent },
        ]}
      >
        {side > 0 ? (
          <Animated.View
            aria-hidden
            style={[
              styles.colours,
              {
                width: side,
                height: side,
                left: (size.width - side) / 2,
                top: (size.height - side) / 2,
                backgroundImage: `linear-gradient(90deg, ${rainbow.join(', ')})`,
                transform: [{ rotate }],
              },
            ]}
          />
        ) : null}
        <View
          style={{
            borderRadius: radius.lg - RING,
            backgroundColor: color.background,
            padding: space.md,
            gap: space.sm,
          }}
        >
          <View aria-hidden style={[styles.line, { gap: space.xs }]}>
            <Image source={sparkle} style={styles.sparkle} />
            <Text style={[type.badge, { color: color.link }]}>Metz AI</Text>
          </View>
          <TextInput
            ref={ref}
            accessibilityLabel={label}
            placeholder={example}
            placeholderTextColor={color.placeholder}
            selectionColor={color.accent}
            cursorColor={color.focus}
            value={value}
            onChangeText={onChangeText}
            maxLength={maxLength}
            multiline
            autoCapitalize="sentences"
            autoCorrect
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            rows={Platform.OS === 'web' ? 2 : undefined}
            style={[
              type.lead,
              styles.input,
              { color: color.text, minHeight: 2 * type.lead.lineHeight },
              Platform.OS === 'web' && growsOnWeb,
            ]}
          />
          <View style={[styles.line, { gap: space.md }]}>
            <Text style={[type.small, styles.grow, { color: color.textMuted }]}>
              One sentence: Metz AI fills in the rest.
            </Text>
            <Pressable
              role="button"
              accessibilityLabel={sendLabel}
              accessibilityState={{ disabled: empty }}
              disabled={empty}
              hitSlop={(controlHeight - SEND) / 2}
              onPress={onSend}
              style={({ pressed }) => [
                accentFill(color, pressed, 135),
                styles.send,
                { borderRadius: radius.md },
                empty && styles.off,
              ]}
            >
              <Image source={arrowUp} style={[styles.arrow, { tintColor: color.onAccent }]} />
            </Pressable>
          </View>
        </View>
      </View>
    </View>
  );
}

/**
 * Whether the phone asks for less motion, kept up to date: null until it has answered, and the ring
 * waits for the answer.
 */
function useLessMotion() {
  const [less, setLess] = useState<boolean | null>(null);
  useEffect(() => {
    let live = true;
    AccessibilityInfo.isReduceMotionEnabled().then(
      (on) => {
        if (live) setLess(on);
      },
      () => {
        if (live) setLess(false);
      },
    );
    const listener = AccessibilityInfo.addEventListener('reduceMotionChanged', setLess);
    return () => {
      live = false;
      listener.remove();
    };
  }, []);
  return less;
}

// CSS field-sizing: the browser sizes the box to its text (Chrome, Edge and Safari; elsewhere it keeps
// two rows and scrolls). Not in React Native's style types, so written as a cast, as in Field.
const growsOnWeb = { fieldSizing: 'content' } as TextStyle;

const styles = StyleSheet.create({
  ring: { overflow: 'hidden' },
  colours: { position: 'absolute' },
  line: { flexDirection: 'row', alignItems: 'center' },
  sparkle: { width: 16, height: 16 },
  // A solid outline 0 wide: the ring and the glow show where you type, not the browser's own ring.
  input: {
    padding: 0,
    textAlignVertical: 'top',
    outlineStyle: 'solid',
    outlineWidth: 0,
  },
  grow: { flex: 1, minWidth: 0 },
  send: {
    width: SEND,
    height: SEND,
    alignItems: 'center',
    justifyContent: 'center',
  },
  off: { opacity: 0.4 },
  arrow: { width: 18, height: 18 },
});
