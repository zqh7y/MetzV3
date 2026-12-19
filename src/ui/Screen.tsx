// The frame of every screen: a white page, room for the phone's notch, a bar at the top with "Back"
// (and, on the sign-up's steps, a small grey "1 of 3" at its right), the content (scrolling when taller than the screen),
// and at the bottom an optional pinned button that rises above the keyboard and an optional grey band
// ("Already have an account? Log in"). The main screen puts its button on a dock: a soft grey strip
// with a dashed line along its top.
// The sides are 12 (the owner's ask of 19 December, on his phone: at 24 the app felt "shrinked").
// A page that takes another's place without a new screen (the interests step making way for the main
// screen, New meeting's sentence and its form) slides in like a new screen (`enter`), and the main
// screen's parts rise in one after another (`rise`): the owner's asks of 19 December. Both stay
// still when the phone asks for less motion.
import { router, useCanGoBack } from 'expo-router';
import { Children, isValidElement, type ReactNode } from 'react';
import {
  Animated,
  Easing,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Dashes } from './Dashes';
import { useEntrance } from './motion';
import { contentMaxWidth, controlHeight, radius, space, useTheme } from './theme';

type Props = {
  children: ReactNode;
  /**
   * Shows "Back" at the top left: true goes back (or to the start when there is nothing to go back
   * to, a web address opened directly), a function does its own thing.
   */
  back?: boolean | (() => void);
  /**
   * Where this screen is in a few steps, at the top right on a small grey pill ("1 of 3"): the
   * sign-up's steps, from Gemini's "Structured Flow" (the owner's pick of 19 December).
   */
  step?: string;
  /** The screen's main button, pinned at the bottom, above the keyboard. */
  footer?: ReactNode;
  /**
   * Puts the footer on a dock (the main screen's "Create meeting", the owner's ask of 18 December):
   * the soft grey of the canvas, a little different from the white page, with a dashed line along
   * its top, dashes 10 long with gaps of 10, in the lines' grey at half strength.
   */
  dock?: boolean;
  /**
   * A thin line in the fields' grey along the footer's top, where the content scrolls under it (Check
   * your meeting, from Gemini's drawing).
   */
  divided?: boolean;
  /** The grey band at the very bottom. */
  band?: ReactNode;
  /** Puts the content in the middle of the screen (short screens, like a spinner). */
  centered?: boolean;
  /**
   * Slides the page in when it appears, for a page that takes another's place in the same screen:
   * from the right like a new screen ("forward"), or from the left like going back ("back").
   */
  enter?: 'forward' | 'back';
  /** The content's parts fade and rise in one after another when the page appears (the main screen). */
  rise?: boolean;
};

/** How long a page takes to slide in, like the phone's own screen change. */
const SLIDE_MS = 320;
/** How long each part takes to rise in, how far it rises, and how long the next one waits. */
const RISE_MS = 320;
const RISE_BY = 12;
const RISE_GAP_MS = 60;
/** Parts after the fifth rise with the fifth. */
const RISE_PARTS = 5;
const easeOut = Easing.out(Easing.cubic);

export function Screen({
  children,
  back,
  step,
  footer,
  dock = false,
  divided = false,
  band,
  centered = false,
  enter,
  rise = false,
}: Props) {
  const { color } = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const slid = useEntrance(enter !== undefined, SLIDE_MS);
  // After a slide the parts start rising halfway through it.
  const riseFrom = enter ? SLIDE_MS / 2 : 0;
  const parts = rise ? Children.toArray(children) : null;
  const risen = useEntrance(
    rise,
    riseFrom + RISE_MS + RISE_GAP_MS * (Math.min(parts?.length ?? 1, RISE_PARTS) - 1),
  );
  const page = enter
    ? {
        transform: [
          {
            translateX: slid.interpolate({
              inputRange: [0, SLIDE_MS],
              outputRange: [enter === 'forward' ? width : -width, 0],
              easing: easeOut,
            }),
          },
        ],
      }
    : null;
  const risenStyle = (i: number) => {
    const start = riseFrom + RISE_GAP_MS * Math.min(i, RISE_PARTS - 1);
    const range = { inputRange: [start, start + RISE_MS], extrapolate: 'clamp' as const };
    return {
      opacity: risen.interpolate({ ...range, outputRange: [0, 1] }),
      transform: [
        { translateY: risen.interpolate({ ...range, outputRange: [RISE_BY, 0], easing: easeOut }) },
      ],
    };
  };
  // The hook, not router.canGoBack(): read during drawing, the call can give an out-of-date answer.
  const canGoBack = useCanGoBack();
  const goBack =
    typeof back === 'function' ? back : () => (canGoBack ? router.back() : router.replace('/'));

  return (
    <Animated.View style={[styles.fill, { backgroundColor: color.background }, page]}>
      <KeyboardAvoidingView style={styles.fill} behavior="padding">
        <View
          style={[
            styles.bar,
            {
              paddingTop: insets.top + space.xs,
              paddingLeft: insets.left + space.sm,
              paddingRight: insets.right + space.md,
            },
          ]}
        >
          {back ? <BackButton onPress={goBack} /> : null}
          {step ? <StepPill step={step} /> : null}
        </View>
        <ScrollView
          style={styles.fill}
          contentContainerStyle={[
            styles.scroll,
            {
              paddingHorizontal: space.md,
              paddingTop: space.sm,
              paddingBottom: footer || band ? space.xl : space.xl + insets.bottom,
            },
            centered && styles.centered,
          ]}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
          // No scroll bars anywhere (the owner's ask of 18 December).
          showsVerticalScrollIndicator={false}
          showsHorizontalScrollIndicator={false}
        >
          <View style={[styles.content, { gap: space.lg }]}>
            {parts
              ? parts.map((part, i) => (
                  <Animated.View
                    key={isValidElement(part) && part.key !== null ? part.key : i}
                    style={risenStyle(i)}
                  >
                    {part}
                  </Animated.View>
                ))
              : children}
          </View>
        </ScrollView>
        {footer ? (
          <View
            style={[
              styles.footer,
              {
                paddingHorizontal: space.md,
                paddingTop: dock ? space.md : space.sm,
                paddingBottom: band ? space.md : space.md + insets.bottom,
              },
              dock && { backgroundColor: color.canvas },
              divided && [styles.divided, { borderTopColor: color.surface }],
            ]}
          >
            {dock ? <Dashes /> : null}
            <View style={styles.content}>{footer}</View>
          </View>
        ) : null}
        {band ? (
          <View
            style={[
              styles.band,
              {
                backgroundColor: color.surface,
                paddingTop: space.sm,
                paddingBottom: space.sm + insets.bottom,
                paddingHorizontal: space.md,
              },
            ]}
          >
            {band}
          </View>
        ) : null}
      </KeyboardAvoidingView>
    </Animated.View>
  );
}

function StepPill({ step }: { step: string }) {
  const { color, radius, space, type } = useTheme();
  return (
    <View
      style={[
        styles.step,
        {
          paddingHorizontal: space.sm,
          paddingVertical: space.xs,
          borderRadius: radius.lg,
          backgroundColor: color.canvas,
          borderColor: color.surface,
        },
      ]}
    >
      <Text accessibilityLabel={`Step ${step}`} style={[type.badge, { color: color.textMuted }]}>
        {step}
      </Text>
    </View>
  );
}

function BackButton({ onPress }: { onPress: () => void }) {
  const { color } = useTheme();
  return (
    <Pressable
      role="button"
      accessibilityLabel="Back"
      onPress={onPress}
      hitSlop={8}
      style={({ pressed }) => [styles.back, pressed && { backgroundColor: color.surface }]}
    >
      <View style={[styles.chevron, { borderColor: color.text }]} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  bar: { minHeight: controlHeight, flexDirection: 'row', alignItems: 'center' },
  back: {
    width: controlHeight,
    height: controlHeight,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // A "<" drawn as the left and bottom edges of a square, turned 45 degrees.
  // At the bar's right whether or not Back is there.
  step: { marginLeft: 'auto', borderWidth: 1 },
  chevron: {
    width: 11,
    height: 11,
    borderLeftWidth: 2,
    borderBottomWidth: 2,
    transform: [{ rotate: '45deg' }],
    marginLeft: 4,
  },
  scroll: { flexGrow: 1, alignItems: 'center' },
  centered: { justifyContent: 'center' },
  content: { width: '100%', maxWidth: contentMaxWidth, alignSelf: 'center' },
  footer: {},
  divided: { borderTopWidth: 1 },
  band: { alignItems: 'center' },
});
