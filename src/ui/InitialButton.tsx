// The grey square with the first letter of the person's name, at the top right of the main screen:
// it opens their account. The same size and corners as the Back button in the bar, filled grey so it
// reads as a control.
import { Pressable, StyleSheet, Text } from 'react-native';

import { initialOf } from './initial';
import { controlHeight, useTheme } from './theme';

type Props = {
  /** The person's display name: the square shows its first letter. */
  name: string;
  /** What a screen reader says, since the letter alone says nothing ("Your account"). */
  accessibilityLabel: string;
  onPress: () => void;
};

export function InitialButton({ name, accessibilityLabel, onPress }: Props) {
  const { color, radius, type } = useTheme();
  return (
    <Pressable
      role="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      hitSlop={8}
      style={({ pressed }) => [
        styles.square,
        {
          borderRadius: radius.md,
          backgroundColor: pressed ? color.surfacePressed : color.surface,
        },
      ]}
    >
      <Text numberOfLines={1} style={[type.button, { color: color.text }]}>
        {initialOf(name)}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  square: {
    width: controlHeight,
    height: controlHeight,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
