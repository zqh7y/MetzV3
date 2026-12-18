// "Hi," and the person's name on a white pill floating over the top of the main screen's map: it
// opens their account (the owner's pick of 18 December, a map screen like Airbnb's, whose search
// pill floats on its map; his earlier ask: "Hi," and the name written on the map). The pill keeps
// the words readable over any streets, with a soft shadow under it, and turns lavender grey while
// pressed, as rows do. A long name ends in "…": the pill never grows wider than what holds it. It
// is at least 48 high, more than the 44 every control needs, and taller with a bigger text size.
import { Pressable, StyleSheet, Text } from 'react-native';

import { pillHeight, space, useTheme } from './theme';

type Props = {
  /** The person's display name. */
  name: string;
  onPress: () => void;
};

export function NameButton({ name, onPress }: Props) {
  const { color, type, shadow } = useTheme();
  return (
    <Pressable
      role="button"
      // The words first, as they are seen (WCAG's "label in name"), then what the button is for.
      accessibilityLabel={`Hi, ${name}, your account`}
      accessibilityHint="Opens your account"
      onPress={onPress}
      style={({ pressed }) => [
        styles.pill,
        shadow.float,
        { backgroundColor: pressed ? color.surface : color.background },
      ]}
    >
      <Text numberOfLines={1} style={[type.labelLarge, { color: color.text }]}>
        Hi, {name}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pill: {
    minHeight: pillHeight,
    borderRadius: pillHeight / 2,
    paddingHorizontal: space.xl,
    paddingVertical: space.sm,
    alignItems: 'center',
    justifyContent: 'center',
    maxWidth: '100%',
  },
});
