// Every piece of text in Metz goes through one of these, so sizes and colours come from the theme.
import { Text as NativeText, StyleSheet, type TextProps, View } from 'react-native';

import { accentFill, useTheme } from './theme';

type Props = TextProps & { muted?: boolean; center?: boolean };

/** The screen's title: one per screen, read first by screen readers. */
export function Title({ style, center, ...props }: Props) {
  const { type, color } = useTheme();
  return (
    <NativeText
      role="heading"
      aria-level={1}
      style={[type.title, { color: color.text }, center && { textAlign: 'center' }, style]}
      {...props}
    />
  );
}

/**
 * The main screen's greeting ("Hey Artem!"), big and rounded, with a short pink-orange stroke under
 * it, a little tilted, as if drawn: the screen's title, read first by screen readers.
 */
export function Greeting({ style, ...props }: TextProps) {
  const { type, color } = useTheme();
  return (
    <View style={styles.greeting}>
      <NativeText
        role="heading"
        aria-level={1}
        style={[type.greeting, { color: color.text }, style]}
        {...props}
      />
      <View aria-hidden style={[styles.stroke, accentFill(color, false, LEFT_TO_RIGHT)]} />
    </View>
  );
}

/** A big section heading on the main screen ("Your plans"), in Fredoka. */
export function SectionTitle({ style, ...props }: TextProps) {
  const { type, color } = useTheme();
  return (
    <NativeText
      role="heading"
      aria-level={2}
      style={[type.sectionTitle, { color: color.text }, style]}
      {...props}
    />
  );
}

/** A heading inside a screen. */
export function Heading({ style, ...props }: Props) {
  const { type, color } = useTheme();
  return (
    <NativeText
      role="heading"
      aria-level={2}
      style={[type.label, { color: color.text }, style]}
      {...props}
    />
  );
}

export function Body({ style, muted, center, ...props }: Props) {
  const { type, color } = useTheme();
  return (
    <NativeText
      style={[
        type.body,
        { color: muted ? color.textMuted : color.text },
        center && { textAlign: 'center' },
        style,
      ]}
      {...props}
    />
  );
}

export function Small({ style, muted = true, center, ...props }: Props) {
  const { type, color } = useTheme();
  return (
    <NativeText
      style={[
        type.small,
        { color: muted ? color.textMuted : color.text },
        center && { textAlign: 'center' },
        style,
      ]}
      {...props}
    />
  );
}

/** A link inside a sentence: inside Body or Small, it takes their size. */
export function TextLink({ style, ...props }: TextProps) {
  const { color } = useTheme();
  return (
    <NativeText
      role="link"
      suppressHighlighting={false}
      style={[{ color: color.link, fontWeight: '600' }, style]}
      {...props}
    />
  );
}

// The stroke under the greeting: 6 high, three quarters of the words' width, tucked 4 under them,
// tilted 2 degrees, its colour running left to right like the main button's. The greeting is meant
// for a row (with the initial beside it), where it takes its words' width.
const STROKE = 6;
const STROKE_WIDTH = '75%';
const STROKE_TUCK = -4;
const STROKE_TILT = '-2deg';
const LEFT_TO_RIGHT = 90;
const styles = StyleSheet.create({
  greeting: { flexShrink: 1 },
  stroke: {
    height: STROKE,
    width: STROKE_WIDTH,
    borderRadius: STROKE / 2,
    marginTop: STROKE_TUCK,
    transform: [{ rotate: STROKE_TILT }],
  },
});
