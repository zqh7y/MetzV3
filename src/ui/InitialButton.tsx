// The round button with the first letter of the person's name, at the top of the main screen: it
// opens their account. Filled with the main colour's gradient, the letter in white, with a soft pink
// glow under it (the owner's pick "A Soft and rounded", 18 December); darker while pressed.
import { Pressable, StyleSheet, Text } from 'react-native';

import { initialOf } from './initial';
import { accentFill, controlHeight, useTheme } from './theme';

type Props = {
  /** The person's display name: the button shows its first letter. */
  name: string;
  /** What a screen reader says, since the letter alone says nothing ("Your account"). */
  accessibilityLabel: string;
  onPress: () => void;
};

export function InitialButton({ name, accessibilityLabel, onPress }: Props) {
  const { color, type, shadow } = useTheme();
  return (
    <Pressable
      role="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => [styles.circle, shadow.glow, accentFill(color, pressed, DIAGONAL)]}
    >
      <Text numberOfLines={1} style={[type.labelLarge, { color: color.onAccent }]}>
        {initialOf(name)}
      </Text>
    </Pressable>
  );
}

// The gradient runs from the top left to the bottom right, like the drawing's.
const DIAGONAL = 135;

// 44 across: the smallest a finger reliably hits (controlHeight).
const styles = StyleSheet.create({
  circle: {
    width: controlHeight,
    height: controlHeight,
    borderRadius: controlHeight / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
