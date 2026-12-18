// What a list shows while it has nothing in it ("No meetings yet"), as a white card on the soft page
// (the owner's pick "A Soft and rounded", 18 December): a calendar in a pale pink square, then a
// title and a short line beside it.
import { StyleSheet, Text, View } from 'react-native';

import { useTheme } from './theme';

type Props = {
  title: string;
  words: string;
};

export function EmptyState({ title, words }: Props) {
  const { color, radius, space, type, shadow } = useTheme();
  return (
    <View
      style={[
        styles.row,
        shadow.low,
        {
          backgroundColor: color.background,
          borderRadius: radius.xl,
          padding: space.lg,
          gap: space.md,
        },
      ]}
    >
      <View
        style={[styles.square, { backgroundColor: color.accentTint, borderRadius: radius.lg }]}
        accessibilityElementsHidden
        aria-hidden
      >
        <Calendar />
      </View>
      <View style={[styles.words, { gap: space.xs }]}>
        <Text style={[type.labelLarge, { color: color.text }]}>{title}</Text>
        <Text style={[type.body, { color: color.textMuted }]}>{words}</Text>
      </View>
    </View>
  );
}

/** A calendar drawn with lines: a rounded page, a line under its top, and two rings above it. */
function Calendar() {
  const { color } = useTheme();
  const ink = { borderColor: color.focus };
  return (
    <View style={styles.calendar}>
      <View style={[styles.page, ink]}>
        <View style={[styles.top, { backgroundColor: color.focus }]} />
      </View>
      <View style={[styles.ring, styles.ringLeft, { backgroundColor: color.focus }]} />
      <View style={[styles.ring, styles.ringRight, { backgroundColor: color.focus }]} />
    </View>
  );
}

// The square is 52 across (on the base of 4); the calendar inside is drawn 20 across with lines 2
// thick, the same weight as Back's chevron.
const SQUARE = 52;
const LINE = 2;

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  words: { flex: 1 },
  square: { width: SQUARE, height: SQUARE, alignItems: 'center', justifyContent: 'center' },
  calendar: { width: 20, height: 21 },
  page: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 3,
    bottom: 0,
    borderWidth: LINE,
    borderRadius: 5,
  },
  top: { position: 'absolute', left: 0, right: 0, top: 4, height: LINE },
  ring: { position: 'absolute', top: 0, width: LINE, height: 6, borderRadius: 1 },
  ringLeft: { left: 5 },
  ringRight: { right: 5 },
});
