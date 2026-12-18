// The buttons, with small corners. primary: the screen's main action, in the main colour (pink into
// orange, left to right, as in the owner's screenshot). secondary: grey. quiet: words only, in the
// links' deeper pink. danger: deletes something. Each darkens while pressed, shows a spinner while its
// action runs, and can't be pressed twice while busy. Large: taller, rounder and with bigger words,
// on the main screen and New meeting (the owner's pick "A Soft and rounded"), with an arrow after
// the words when it leads on to another screen.
import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';

import { accentFill, controlHeight, controlHeightLarge, useTheme } from './theme';

type Props = {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'quiet' | 'danger';
  busy?: boolean;
  disabled?: boolean;
  accessibilityHint?: string;
  size?: 'regular' | 'large';
  /** An arrow after the words ("Start writing →"), hidden from screen readers. */
  arrow?: boolean;
};

export function Button({
  label,
  onPress,
  variant = 'primary',
  busy = false,
  disabled = false,
  accessibilityHint,
  size = 'regular',
  arrow = false,
}: Props) {
  const { color, radius, type, space } = useTheme();
  const inactive = disabled || busy;
  const quiet = variant === 'quiet';
  const large = size === 'large';

  const look = {
    primary: { rest: color.accent, down: color.accentPressed, ink: color.onAccent },
    secondary: { rest: color.surface, down: color.surfacePressed, ink: color.text },
    quiet: { rest: 'transparent', down: color.surface, ink: color.link },
    danger: { rest: color.danger, down: color.dangerPressed, ink: color.onAccent },
  }[variant];
  const words = [large ? type.labelLarge : type.button, { color: look.ink }, quiet && type.label];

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
          minHeight: large ? controlHeightLarge : controlHeight,
          borderRadius: large ? radius.lg : radius.md,
          paddingHorizontal: space.md,
          backgroundColor: pressed ? look.down : look.rest,
        },
        variant === 'primary' && accentFill(color, pressed, LEFT_TO_RIGHT),
        quiet && styles.quiet,
        // A finished action can't be pressed: it fades, like a disabled button.
        inactive && !busy && styles.off,
      ]}
    >
      {busy ? (
        <ActivityIndicator color={look.ink} accessibilityLabel="Working" />
      ) : (
        <Text style={words}>
          {label}
          {arrow ? (
            <Text accessibilityElementsHidden aria-hidden>
              {'  →'}
            </Text>
          ) : null}
        </Text>
      )}
    </Pressable>
  );
}

// The main colour's gradient runs left to right.
const LEFT_TO_RIGHT = 90;

const styles = StyleSheet.create({
  base: { alignItems: 'center', justifyContent: 'center' },
  quiet: { alignSelf: 'center' },
  off: { opacity: 0.4 },
});
