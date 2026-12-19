// The main screen's box for Metz AI: one sentence about the plan, and a send button that makes a
// meeting from it. The owner's ask of 18 December, "like in Google's AI", so that it reads as a
// prompt and not a search: a ring of Metz's colours (rainbow in theme.ts) turning slowly around it, a
// soft glow, stronger while it is typed in, "Metz AI" with a sparkle at its top, room for a sentence
// of a few lines, a line on what the AI does, and the send arrow on a square with round corners (the
// owner's ask, 18 December, instead of a circle), which fades and can't be pressed while the box is
// empty. The ring stands still when the phone asks for less motion (Reduce motion,
// Remove animations) and while another screen is on top. Only decoration: a phone that can't draw the
// colours shows a plain pink ring.
// When the rest of the main screen was made calm (19 December), the owner kept the ring: "it's the AI
// part". Only the sentence changed, to the greeting's elegant italic.
// Two ways to show it (the owner's ask of 19 December, "On tap"): on the main screen it only opens New
// meeting (onOpen), where the same box takes the sentence, with the steps under it.
import { useFocusEffect } from 'expo-router';
import { type Ref, useCallback, useState } from 'react';
import {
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

import { useLessMotion } from './motion';
import { accentFill, controlHeight, rainbow, useTheme } from './theme';

const sparkle = require('../../assets/images/sparkle.png');
const arrowUp = require('../../assets/images/arrow-up.png');

type Shared = {
  /** The box's name for screen readers. */
  label: string;
  /** Shown in grey inside the empty box. */
  example: string;
  /** The line under the sentence; by default what Metz AI does with it. */
  note?: string;
};

/** The box only opens the screen where the sentence is written (the main screen's). */
type Opens = Shared & {
  onOpen: () => void;
  /** What a tap does, for screen readers. */
  hint: string;
  ref?: undefined;
};

/** The box takes the sentence. */
type Takes = Shared & {
  onOpen?: undefined;
  value: string;
  onChangeText: (text: string) => void;
  /** The send button: makes a meeting from the sentence. */
  onSend: () => void;
  /** The send button's name for screen readers. */
  sendLabel: string;
  maxLength: number;
  autoFocus?: boolean;
  ref?: Ref<TextInputInstance>;
};

type Props = Opens | Takes;

/** How thick the ring is. */
const RING = 2;
/** One turn of the ring, in milliseconds: slow, so it feels alive without pulling at the eye. */
const TURN = 6000;
/** The send button, 40 across; 44 to a finger. */
const SEND = 40;

export function PromptBox({ ref, ...props }: Props) {
  const { label, example } = props;
  const { color, radius, space, type, shadow } = useTheme();
  const [focused, setFocused] = useState(false);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [spin] = useState(() => new Animated.Value(0));
  const still = useLessMotion() !== false;
  const opens = props.onOpen !== undefined;
  const empty = opens || props.value.trim() === '';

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

  // Opening: the whole box is one button, the example where the sentence goes, the arrow only a picture.
  const Outer = opens ? Pressable : View;
  const outer = opens
    ? {
        role: 'button' as const,
        accessibilityLabel: label,
        accessibilityHint: props.hint,
        onPress: props.onOpen,
        onPressIn: () => setFocused(true),
        onPressOut: () => setFocused(false),
      }
    : {};

  return (
    <Outer
      {...outer}
      style={[{ borderRadius: radius.lg }, focused ? shadow.glowFocus : shadow.glow]}
    >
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
          {opens ? (
            <Text
              aria-hidden
              style={[
                type.sentence,
                { color: color.placeholder, minHeight: 2 * type.sentence.lineHeight },
              ]}
            >
              {example}
            </Text>
          ) : (
            <TextInput
              ref={ref}
              accessibilityLabel={label}
              placeholder={example}
              placeholderTextColor={color.placeholder}
              selectionColor={color.accent}
              cursorColor={color.focus}
              value={props.value}
              onChangeText={props.onChangeText}
              maxLength={props.maxLength}
              autoFocus={props.autoFocus}
              multiline
              autoCapitalize="sentences"
              autoCorrect
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              rows={Platform.OS === 'web' ? 2 : undefined}
              style={[
                type.sentence,
                styles.input,
                { color: color.text, minHeight: 2 * type.sentence.lineHeight },
                Platform.OS === 'web' && growsOnWeb,
              ]}
            />
          )}
          <View style={[styles.line, { gap: space.md }]}>
            <Text style={[type.small, styles.grow, { color: color.textMuted }]}>
              {props.note ?? 'One sentence: Metz AI fills in the rest.'}
            </Text>
            {opens ? (
              <View
                aria-hidden
                style={[
                  accentFill(color, false, 135),
                  styles.send,
                  { borderRadius: radius.md },
                  styles.off,
                ]}
              >
                <Image source={arrowUp} style={[styles.arrow, { tintColor: color.onAccent }]} />
              </View>
            ) : (
              <Pressable
                role="button"
                accessibilityLabel={props.sendLabel}
                accessibilityState={{ disabled: empty }}
                disabled={empty}
                hitSlop={(controlHeight - SEND) / 2}
                onPress={props.onSend}
                style={({ pressed }) => [
                  accentFill(color, pressed, 135),
                  styles.send,
                  { borderRadius: radius.md },
                  empty && styles.off,
                ]}
              >
                <Image source={arrowUp} style={[styles.arrow, { tintColor: color.onAccent }]} />
              </Pressable>
            )}
          </View>
        </View>
      </View>
    </Outer>
  );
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
