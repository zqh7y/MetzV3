// Every piece of text in Metz goes through one of these, so sizes and colours come from the theme.
import { Text as NativeText, StyleSheet, type TextProps, View } from 'react-native';

import { useTheme } from './theme';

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
 * The main screen's greeting, big and in the serif: "Good evening," and on the next line the person's
 * name in italic, in the links' deeper pink ("Artem."). The screen's title: its one heading of level
 * 1 (the date and the initial come before it).
 */
export function Greeting({ hello, name }: { hello: string; name: string }) {
  const { type, color } = useTheme();
  return (
    <NativeText role="heading" aria-level={1} style={[type.greeting, { color: color.text }]}>
      {`${hello},\n`}
      <NativeText style={[type.greetingName, { color: color.link }]}>{`${name}.`}</NativeText>
    </NativeText>
  );
}

/** The small capitals at the top of the main screen (the date). */
export function Overline({ style, ...props }: TextProps) {
  const { type, color } = useTheme();
  return <NativeText style={[type.overline, { color: color.textMuted }, style]} {...props} />;
}

/**
 * A big section heading on the main screen ("Your plans"), in the serif, with a dark line under it
 * across the screen, like a magazine's.
 */
export function SectionTitle({ style, ...props }: TextProps) {
  const { type, color, space } = useTheme();
  return (
    <View style={[styles.section, { borderColor: color.text, paddingBottom: space.sm }]}>
      <NativeText
        role="heading"
        aria-level={2}
        style={[type.sectionTitle, { color: color.text }, style]}
        {...props}
      />
    </View>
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

// The line under a section's title: as thin as the "or" divider's (OrDivider).
const styles = StyleSheet.create({
  section: { borderBottomWidth: StyleSheet.hairlineWidth * 2 },
});
