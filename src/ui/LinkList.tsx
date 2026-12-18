// A short list of places to go, as one grey block of rows: the words on the left, an arrow on the
// right, a thin white line between rows. For lists of pages (the legal pages on the account screen).
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { controlHeight, useTheme } from './theme';

type Item = { label: string; onPress: () => void };

export function LinkList({ items }: { items: Item[] }) {
  const { color, radius, space, type } = useTheme();
  return (
    <View style={[styles.list, { borderRadius: radius.md }]}>
      {items.map((item) => (
        <Pressable
          key={item.label}
          role="link"
          accessibilityLabel={item.label}
          onPress={item.onPress}
          style={({ pressed }) => [
            styles.row,
            {
              minHeight: controlHeight,
              paddingHorizontal: space.md,
              backgroundColor: pressed ? color.surfacePressed : color.surface,
            },
          ]}
        >
          <Text style={[type.body, styles.words, { color: color.text }]}>{item.label}</Text>
          <View style={[styles.arrow, { borderColor: color.textMuted }]} />
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { overflow: 'hidden', gap: 1 },
  row: { flexDirection: 'row', alignItems: 'center' },
  words: { flex: 1 },
  arrow: {
    width: 7,
    height: 7,
    borderRightWidth: 1.5,
    borderTopWidth: 1.5,
    transform: [{ rotate: '45deg' }],
    marginRight: 2,
  },
});
