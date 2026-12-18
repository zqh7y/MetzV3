// A small grey chip that fills something in when tapped: the main screen's meeting ideas. The same
// look as the email endings under the email field (EmailField), 32 high and 44 to a finger.
import { Pressable, StyleSheet, Text } from 'react-native';

import { radius, useTheme } from './theme';

type Props = { label: string; onPress: () => void; accessibilityLabel?: string };

export function Chip({ label, onPress, accessibilityLabel }: Props) {
  const { color, space, type } = useTheme();
  return (
    <Pressable
      role="button"
      accessibilityLabel={accessibilityLabel ?? label}
      hitSlop={{ top: 6, bottom: 6 }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        {
          paddingHorizontal: space.md,
          backgroundColor: pressed ? color.surfacePressed : color.surface,
        },
      ]}
    >
      <Text style={[type.small, { color: color.text }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: { minHeight: 32, borderRadius: radius.md, justifyContent: 'center' },
});
