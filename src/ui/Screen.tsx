// The frame of every screen: a white page (cream paper on the main screen), room for the phone's
// notch, a bar at the top with "Back", the content (scrolling when taller than the screen), and at
// the bottom an optional pinned button that rises above the keyboard and an optional grey band
// ("Already have an account? Log in").
import { router, useCanGoBack } from 'expo-router';
import type { ReactNode } from 'react';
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
  /** The grey band at the very bottom. */
  band?: ReactNode;
  /** Puts the content in the middle of the screen (short screens, like a spinner). */
  centered?: boolean;
  /** Cream paper instead of the white page: the main screen only. */
  paper?: boolean;
};

export function Screen({ children, back, footer, band, centered = false, paper = false }: Props) {
  const { color } = useTheme();
  const insets = useSafeAreaInsets();
  // The hook, not router.canGoBack(): read during drawing, the call can give an out-of-date answer.
  const canGoBack = useCanGoBack();
  const goBack =
    typeof back === 'function' ? back : () => (canGoBack ? router.back() : router.replace('/'));

  return (
    <View style={[styles.fill, { backgroundColor: paper ? color.paper : color.background }]}>
      <KeyboardAvoidingView style={styles.fill} behavior="padding">
        <View
          style={[
            styles.bar,
            { paddingTop: insets.top + space.xs, paddingLeft: insets.left + space.sm },
          ]}
        >
          {back ? <BackButton onPress={goBack} /> : null}
        </View>
        <ScrollView
          style={styles.fill}
          contentContainerStyle={[
            styles.scroll,
            {
              paddingHorizontal: space.xl,
              paddingTop: space.sm,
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
                paddingTop: space.sm,
                paddingBottom: band ? space.md : space.md + insets.bottom,
              },
            ]}
          >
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
  band: { alignItems: 'center' },
});
