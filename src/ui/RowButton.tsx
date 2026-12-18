// A grey row with a small picture on the left and its words in the middle: another way to go on, such
// as "Continue with Google".
import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { controlHeight, useTheme } from './theme';

type Props = {
  label: string;
  icon: ReactNode;
  onPress: () => void;
  busy?: boolean;
  disabled?: boolean;
  /** The row's colours, when someone else's rules set them (Google's). */
  colours?: { fill: string; pressed: string; ink: string };
};

export function RowButton({
  label,
  icon,
  onPress,
  busy = false,
  disabled = false,
  colours,
}: Props) {
  const { color, radius, space, type } = useTheme();
  const inactive = disabled || busy;
  const fill = colours?.fill ?? color.surface;
  const fillPressed = colours?.pressed ?? color.surfacePressed;
  const ink = colours?.ink ?? color.text;

  return (
    <Pressable
      role="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: inactive, busy }}
      disabled={inactive}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        {
          minHeight: controlHeight,
          borderRadius: radius.md,
          paddingHorizontal: space.md,
          backgroundColor: pressed ? fillPressed : fill,
        },
        disabled && !busy && styles.off,
      ]}
    >
      <View style={[styles.icon, { left: space.md }]}>{icon}</View>
      {busy ? (
        <ActivityIndicator color={ink} accessibilityLabel="Working" />
      ) : (
        <Text style={[type.label, { color: ink }]}>{label}</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { alignItems: 'center', justifyContent: 'center' },
  icon: { position: 'absolute', top: 0, bottom: 0, justifyContent: 'center' },
  off: { opacity: 0.4 },
});
