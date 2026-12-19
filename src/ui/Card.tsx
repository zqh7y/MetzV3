// A soft grey card with a thin edge, and a group's heading in it: a thin grey line icon before its
// name and, on the right, "Required" in the links' pink, a few grey words, or a small piece of its own
// (a mark, an "Edit" link). From Gemini's "Clear Sections" for Check your meeting (the owner's pick of
// 19 December), shared since with the profile's "Your interests".
import { Image, type ImageSource } from 'expo-image';
import { type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useTheme } from './theme';

/** The icon before a heading, a little smaller than the ideas' (20). */
const ICON_SIZE = 16;

/** A soft grey card holding one part of a screen. */
export function Card({ children }: { children: ReactNode }) {
  const { color, radius, space } = useTheme();
  return (
    <View
      style={[
        styles.card,
        {
          gap: space.md,
          padding: space.md,
          borderRadius: radius.md,
          backgroundColor: color.canvas,
          borderColor: color.surface,
        },
      ]}
    >
      {children}
    </View>
  );
}

/**
 * A group's heading: its icon (for the eye only) and name on the left; on the right "Required" in the
 * links' pink, or `aside` in grey (words), or `aside` itself (a mark, a link).
 */
export function CardHeading({
  icon,
  name,
  required = false,
  aside,
}: {
  /** A line icon from assets/images/icons/. */
  icon: ImageSource | number;
  name: string;
  required?: boolean;
  aside?: ReactNode;
}) {
  const { color, space, type } = useTheme();
  return (
    <View style={[styles.row, { gap: space.sm }]}>
      <View style={[styles.row, styles.grow, { gap: space.sm }]}>
        <Image source={icon} style={styles.icon} accessibilityElementsHidden aria-hidden />
        <Text role="heading" aria-level={2} style={[type.label, { color: color.text }]}>
          {name}
        </Text>
      </View>
      {required ? (
        <Text style={[type.badge, { color: color.link }]}>Required</Text>
      ) : typeof aside === 'string' ? (
        <Text numberOfLines={1} style={[type.small, styles.aside, { color: color.textMuted }]}>
          {aside}
        </Text>
      ) : (
        aside
      )}
    </View>
  );
}

/** A box's name in small grey words above it ("Day", "Place name (optional)"). */
export function BoxName({ children }: { children: string }) {
  const { color, type } = useTheme();
  return (
    <Text aria-hidden style={[type.small, { color: color.textMuted }]}>
      {children}
    </Text>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1 },
  row: { flexDirection: 'row', alignItems: 'center' },
  grow: { flex: 1, minWidth: 0 },
  icon: { width: ICON_SIZE, height: ICON_SIZE },
  aside: { flexShrink: 1, textAlign: 'right' },
});
