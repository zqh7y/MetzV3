// The buttons, with small corners. primary: the screen's main action, in the main colour. secondary:
// grey. quiet: words only, in the main colour. danger: deletes something. Each darkens while pressed, shows
// a spinner while its action runs, and can't be pressed twice while busy.
import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';

import { controlHeight, useTheme } from './theme';

type Props = {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'quiet' | 'danger';
  busy?: boolean;
  disabled?: boolean;
  accessibilityHint?: string;
};

export function Button({
  label,
  onPress,
  variant = 'primary',
  busy = false,
  disabled = false,
  accessibilityHint,
}: Props) {
  const { color, radius, type, space } = useTheme();
  const inactive = disabled || busy;
  const quiet = variant === 'quiet';

  const look = {
    primary: { rest: color.accent, down: color.accentPressed, ink: color.onAccent },
    secondary: { rest: color.surface, down: color.surfacePressed, ink: color.text },
    quiet: { rest: 'transparent', down: color.surface, ink: color.link },
    danger: { rest: color.danger, down: color.dangerPressed, ink: color.onAccent },
  }[variant];

  return (
    <Pressable
      role="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: inactive, busy }}
      disabled={inactive}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        {
          minHeight: controlHeight,
          borderRadius: radius.md,
          paddingHorizontal: space.md,
          backgroundColor: pressed ? look.down : look.rest,
        },
        quiet && styles.quiet,
        // A finished action can't be pressed: it fades, like a disabled button.
        inactive && !busy && styles.off,
      ]}
    >
      {busy ? (
        <ActivityIndicator color={look.ink} accessibilityLabel="Working" />
      ) : (
        <Text style={[type.button, { color: look.ink }, quiet && type.label]}>{label}</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { alignItems: 'center', justifyContent: 'center' },
  quiet: { alignSelf: 'center' },
  off: { opacity: 0.4 },
});
