// The round button with the first letter of the person's name, at the top of the main screen: it
// opens their account. A thin dark ring with the letter in the serif inside, like a monogram (the
// owner's pick "C Editorial", 18 December); filled with a slightly darker paper while pressed.
import { Pressable, StyleSheet, Text } from 'react-native';

import { initialOf } from './initial';
import { useTheme } from './theme';

type Props = {
  /** The person's display name: the button shows its first letter. */
  name: string;
  /** What a screen reader says, since the letter alone says nothing ("Your account"). */
  accessibilityLabel: string;
  onPress: () => void;
};

export function InitialButton({ name, accessibilityLabel, onPress }: Props) {
  const { color, type } = useTheme();
  return (
    <Pressable
      role="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      hitSlop={HIT_SLOP}
      style={({ pressed }) => [
        styles.ring,
        { borderColor: color.text, backgroundColor: pressed ? color.paperPressed : color.paper },
      ]}
    >
      <Text numberOfLines={1} style={[type.cardTitle, { color: color.text }]}>
        {initialOf(name)}
      </Text>
    </Pressable>
  );
}

// 40 across, its ring 1 thick; a tap up to 2 outside it still counts, so it answers across 44, the
// smallest a finger reliably hits (controlHeight).
const SIZE = 40;
const RING = 1;
const HIT_SLOP = 2;

const styles = StyleSheet.create({
  ring: {
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    borderWidth: RING,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
