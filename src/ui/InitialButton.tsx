// The round sticker with the first letter of the person's name, beside the main screen's greeting: it
// opens their account. Light pink, a little tilted, the letter in Fredoka in the links' deeper pink
// (the owner's pick, "B Stickers", 18 December). Darker while pressed.
import { Pressable, StyleSheet, Text } from 'react-native';

import { initialOf } from './initial';
import { useTheme } from './theme';

type Props = {
  /** The person's display name: the sticker shows its first letter. */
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
        styles.sticker,
        { backgroundColor: pressed ? color.accentSoftPressed : color.accentSoft },
      ]}
    >
      <Text numberOfLines={1} style={[type.cardTitle, { color: color.link }]}>
        {initialOf(name)}
      </Text>
    </Pressable>
  );
}

// 52 across (bigger than the 44 every control has at least), leaning 8 degrees left; a tap up to 4
// outside it still counts.
const SIZE = 52;
const HIT_SLOP = 4;
const TILT = '-8deg';

const styles = StyleSheet.create({
  sticker: {
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ rotate: TILT }],
  },
});
