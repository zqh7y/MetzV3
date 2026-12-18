// The frame of every screen: a white page (a soft lavender grey on New meeting), room for the
// phone's notch, a bar at the top with "Back", the content (scrolling when taller than the screen),
// and at the bottom an optional pinned button that rises above the keyboard and an optional grey band
// ("Already have an account? Log in"). The main screen puts its map strip at the very top instead
// of the bar, and its button on a dock: a soft grey strip with a dashed line along its top.
import { router, useCanGoBack } from 'expo-router';
import { type ReactNode, useState } from 'react';
import { KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { contentMaxWidth, controlHeight, radius, space, useTheme } from './theme';

type Props = {
  children: ReactNode;
  /**
   * Shows "Back" at the top left: true goes back (or to the start when there is nothing to go back
   * to, a web address opened directly), a function does its own thing.
   */
  back?: boolean | (() => void);
  /** The screen's main button, pinned at the bottom, above the keyboard. */
  footer?: ReactNode;
  /**
   * Puts the footer on a dock (the main screen's "Create meeting", the owner's ask of 18 December):
   * the soft grey of the canvas, a little different from the white page, with a dashed line along
   * its top, dashes 10 long with gaps of 10, in the lines' grey at half strength.
   */
  dock?: boolean;
  /** The grey band at the very bottom. */
  band?: ReactNode;
  /**
   * Something the full width of the screen at its very top, under the phone's status bar, staying
   * put while the content scrolls (the main screen's map strip). It makes its own room for the
   * notch; with no Back, there is then no bar.
   */
  top?: ReactNode;
  /** Puts the content in the middle of the screen (short screens, like a spinner). */
  centered?: boolean;
  /**
   * The soft grey page under white cards (the owner's pick "A Soft and rounded"): the main screen
   * and New meeting. Back is then a white circle.
   */
  soft?: boolean;
};

export function Screen({
  children,
  back,
  footer,
  dock = false,
  band,
  top,
  centered = false,
  soft = false,
}: Props) {
  const { color } = useTheme();
  const insets = useSafeAreaInsets();
  // The hook, not router.canGoBack(): read during drawing, the call can give an out-of-date answer.
  const canGoBack = useCanGoBack();
  const goBack =
    typeof back === 'function' ? back : () => (canGoBack ? router.back() : router.replace('/'));

  return (
    <View style={[styles.fill, { backgroundColor: soft ? color.canvas : color.background }]}>
      <KeyboardAvoidingView style={styles.fill} behavior="padding">
        {top}
        {back || !top ? (
          <View
            style={[
              styles.bar,
              {
                paddingTop: (top ? 0 : insets.top) + space.xs,
                // The soft page's round Back shows its edge, so it lines up with the content.
                paddingLeft: insets.left + (soft ? space.xl : space.sm),
              },
            ]}
          >
            {back ? <BackButton onPress={goBack} round={soft} /> : null}
          </View>
        ) : null}
        <ScrollView
          style={styles.fill}
          contentContainerStyle={[
            styles.scroll,
            {
              paddingHorizontal: space.xl,
              // Room under the soft page's round Back, as the owner's pick draws it.
              paddingTop: soft && back ? space.xl : top && !back ? space.lg : space.sm,
              paddingBottom: footer || band ? space.xl : space.xl + insets.bottom,
            },
            centered && styles.centered,
          ]}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
        >
          <View style={[styles.content, { gap: space.lg }]}>{children}</View>
        </ScrollView>
        {footer ? (
          <View
            style={[
              styles.footer,
              {
                paddingHorizontal: space.xl,
                paddingTop: dock ? space.md : space.sm,
                paddingBottom: band ? space.md : space.md + insets.bottom,
              },
              dock && { backgroundColor: color.canvas },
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
                paddingHorizontal: space.xl,
              },
            ]}
          >
            {band}
          </View>
        ) : null}
      </KeyboardAvoidingView>
    </View>
  );
}

function BackButton({ onPress, round }: { onPress: () => void; round: boolean }) {
  const { color, shadow } = useTheme();
  return (
    <Pressable
      role="button"
      accessibilityLabel="Back"
      onPress={onPress}
      hitSlop={8}
      style={({ pressed }) => [
        styles.back,
        // On the soft page: a white circle with a soft shadow.
        round && [styles.round, shadow.low, { backgroundColor: color.background }],
        pressed && { backgroundColor: color.surface },
      ]}
    >
      <View style={[styles.chevron, { borderColor: color.text }]} />
    </Pressable>
  );
}

/** A dash's length, and the gap after it. */
const DASH = 10;

/**
 * A dashed line along the top of the dock, edge to edge, drawn as short bars: React Native's own
 * dashed border sets its dashes' length by itself, differently on each platform. Only decoration.
 */
function Dashes() {
  const { color } = useTheme();
  const [width, setWidth] = useState(0);
  return (
    <View
      aria-hidden
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      style={styles.dashes}
    >
      {Array.from({ length: Math.ceil(width / (DASH * 2)) }, (_, i) => (
        <View key={i} style={[styles.dash, { backgroundColor: color.line }]} />
      ))}
    </View>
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
  round: { borderRadius: controlHeight / 2 },
  // A "<" drawn as the left and bottom edges of a square, turned 45 degrees.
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
  dashes: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 1,
    flexDirection: 'row',
    gap: DASH,
    overflow: 'hidden',
    opacity: 0.5,
    pointerEvents: 'none',
  },
  dash: { width: DASH, height: 1 },
  band: { alignItems: 'center' },
});
