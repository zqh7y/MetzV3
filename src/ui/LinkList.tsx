// A short list of places to go, as one grey block of rows: the words on the left, an arrow on the
// right, a thin white line between rows. For lists of pages (the legal pages on the account screen).
// `lined`: white rows between thin grey lines, above, between and below, with no block (the main
// screen's "All meetings", the owner's drawing of 19 December, and "No meetings yet" before there are
// any). `note`: a few grey words before the arrow, saying what the row does ("Create one").
// `action`: a row that does something here instead of opening a page (the profile's "Log out"), a
// button to screen readers.
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { controlHeight, useTheme } from './theme';

type Item = { label: string; onPress: () => void; note?: string; action?: boolean };

export function LinkList({ items, lined = false }: { items: Item[]; lined?: boolean }) {
  const { color, radius, space, type } = useTheme();
  return (
    <View
      style={[
        styles.list,
        lined
          ? { backgroundColor: color.surface, borderColor: color.surface, ...styles.lined }
          : { borderRadius: radius.md },
      ]}
    >
      {items.map((item) => (
        <Pressable
          key={item.label}
          role={item.action ? 'button' : 'link'}
          accessibilityLabel={item.note ? `${item.label}, ${item.note}` : item.label}
          onPress={item.onPress}
          style={({ pressed }) => [
            styles.row,
            {
              minHeight: controlHeight,
              paddingHorizontal: lined ? space.sm : space.md,
              backgroundColor: lined
                ? pressed
                  ? color.surface
                  : color.background
                : pressed
                  ? color.surfacePressed
                  : color.surface,
            },
          ]}
        >
          <Text style={[type.body, styles.words, { color: color.text }]}>{item.label}</Text>
          {item.note ? (
            <Text
              style={[type.body, styles.note, { color: color.textMuted, marginRight: space.sm }]}
            >
              {item.note}
            </Text>
          ) : null}
          <View style={[styles.arrow, { borderColor: color.textMuted }]} />
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { overflow: 'hidden', gap: 1 },
  // The lines are the list's own grey showing through: 1 above, 1 between rows (the gap), 1 below.
  lined: { borderTopWidth: 1, borderBottomWidth: 1 },
  row: { flexDirection: 'row', alignItems: 'center' },
  words: { flex: 1 },
  note: { flexShrink: 0 },
  arrow: {
    width: 7,
    height: 7,
    borderRightWidth: 1.5,
    borderTopWidth: 1.5,
    transform: [{ rotate: '45deg' }],
    marginRight: 2,
  },
});
