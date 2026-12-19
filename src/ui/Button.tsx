// The buttons, with small corners. primary: the screen's main action, in the main colour, plain pink
// on every screen since 19 December (the owner's ask, with the calmer main screen; it ran into orange
// before, as in his screenshot, which now marks only the box for Metz AI). secondary: grey. quiet: words only, in the
// links' deeper pink. danger: deletes something. Each darkens while pressed, shows a spinner while its
// action runs, and can't be pressed twice while busy.
// `icon` (the owner's ask of 19 December, for New meeting's steps): an arrow before "Back" or after
// "Next", or the AI's sparkle before "Fill it in", in the words' colour; only for the eye.
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { controlHeight, useTheme } from './theme';

const arrowUp = require('../../assets/images/arrow-up.png');
const sparkle = require('../../assets/images/sparkle.png');

/** Each icon: its picture, how far it turns, and whether it follows the words. */
const ICONS = {
  back: { source: arrowUp, turn: '-90deg', after: false },
  next: { source: arrowUp, turn: '90deg', after: true },
  ai: { source: sparkle, turn: '0deg', after: false },
} as const;

type Props = {
  label: string;
  onPress: () => void;
  /** `quietDanger`: words only, in the problems' red (the profile's "Delete my account"). */
  variant?: 'primary' | 'secondary' | 'quiet' | 'danger' | 'quietDanger';
  busy?: boolean;
  disabled?: boolean;
  accessibilityHint?: string;
  /** A small picture beside the words: back and next arrows, or the AI's sparkle. */
  icon?: keyof typeof ICONS;
};

export function Button({
  label,
  onPress,
  variant = 'primary',
  busy = false,
  disabled = false,
  accessibilityHint,
  icon,
}: Props) {
  const { color, radius, type, space } = useTheme();
  const inactive = disabled || busy;
  const quiet = variant === 'quiet' || variant === 'quietDanger';

  const look = {
    primary: { rest: color.accent, down: color.accentPressed, ink: color.onAccent },
    secondary: { rest: color.surface, down: color.surfacePressed, ink: color.text },
    quiet: { rest: 'transparent', down: color.surface, ink: color.link },
    danger: { rest: color.danger, down: color.dangerPressed, ink: color.onAccent },
    quietDanger: { rest: 'transparent', down: color.surface, ink: color.danger },
  }[variant];
  const words = [type.button, { color: look.ink }, quiet && type.label];
  const picture = icon ? (
    <Image
      source={ICONS[icon].source}
      aria-hidden
      style={[styles.icon, { tintColor: look.ink, transform: [{ rotate: ICONS[icon].turn }] }]}
    />
  ) : null;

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
      ) : icon ? (
        <View style={[styles.row, { gap: space.sm }]}>
          {ICONS[icon].after ? null : picture}
          <Text style={words}>{label}</Text>
          {ICONS[icon].after ? picture : null}
        </View>
      ) : (
        <Text style={words}>{label}</Text>
      )}
    </Pressable>
  );
}

/** The icon, as big as the words' capitals and a little more, on the base of 4. */
const ICON_SIZE = 16;

const styles = StyleSheet.create({
  base: { alignItems: 'center', justifyContent: 'center' },
  quiet: { alignSelf: 'center' },
  off: { opacity: 0.4 },
  row: { flexDirection: 'row', alignItems: 'center' },
  icon: { width: ICON_SIZE, height: ICON_SIZE },
});
