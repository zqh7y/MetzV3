// The big card in the main colour (pink into orange) for a screen's one main action ("New meeting"
// on the main screen): a white square with a plus, the action's name in Fredoka and a short line
// under it, in white. It darkens while pressed, like the main button.
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { accentFill, useTheme } from './theme';

type Props = {
  title: string;
  /** A short line under the title. */
  words: string;
  /** What pressing it does, for screen readers ("Opens ..."). */
  hint: string;
  onPress: () => void;
};

export function ActionCard({ title, words, hint, onPress }: Props) {
  const { color, radius, space, type } = useTheme();
  return (
    <Pressable
      role="button"
      accessibilityLabel={title}
      accessibilityHint={hint}
      onPress={onPress}
      style={({ pressed }) => [
        {
          borderRadius: radius.md,
          padding: space.lg,
          gap: space.xl,
        },
        accentFill(color, pressed, CORNER_TO_CORNER),
      ]}
    >
      <View style={[styles.square, { borderRadius: radius.md, backgroundColor: color.onAccent }]}>
        <View style={[styles.bar, styles.across, { backgroundColor: color.accent }]} />
        <View style={[styles.bar, styles.down, { backgroundColor: color.accent }]} />
      </View>
      <View style={{ gap: space.xs }}>
        <Text style={[type.cardTitle, { color: color.onAccent }]}>{title}</Text>
        <Text style={[type.small, { color: color.onAccent }]}>{words}</Text>
      </View>
    </Pressable>
  );
}

// The main colour's gradient runs from the top left corner to the bottom right.
const CORNER_TO_CORNER = 135;
// The plus: two bars 16 long and 2 thick, crossed in the middle of a 32 square.
const BOX = 32;
const PLUS = 16;
const THICK = 2;

const styles = StyleSheet.create({
  square: { width: BOX, height: BOX, alignItems: 'center', justifyContent: 'center' },
  bar: { position: 'absolute', borderRadius: THICK / 2 },
  across: { width: PLUS, height: THICK },
  down: { width: THICK, height: PLUS },
});
