// Every piece of text in Metz goes through one of these, so sizes and colours come from the theme.
import { Text as NativeText, type TextProps } from 'react-native';

import { useTheme } from './theme';

type Props = TextProps & { muted?: boolean; center?: boolean };

/**
 * The screen's title: one per screen, read first by screen readers. Display: the big words of the
 * main screen and New meeting (the owner's pick "A Soft and rounded").
 */
export function Title({ style, center, display, ...props }: Props & { display?: boolean }) {
  const { type, color } = useTheme();
  return (
    <NativeText
      role="heading"
      aria-level={1}
      style={[
        display ? type.display : type.title,
        { color: color.text },
        center && { textAlign: 'center' },
        style,
      ]}
      {...props}
    />
  );
}

/**
 * The main screen's greeting, big and bold: "Good evening," and on the next line the person's name.
 * The screen's title: its one heading of level 1 (the date and the initial come before it).
 */
export function Greeting({ hello, name }: { hello: string; name: string }) {
  return <Title display>{`${hello},\n${name}`}</Title>;
}

/** A section's heading on the main screen ("Your plans"). */
export function SectionTitle({ style, ...props }: TextProps) {
  const { type, color } = useTheme();
  return (
    <NativeText
      role="heading"
      aria-level={2}
      style={[type.title, { color: color.text }, style]}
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

/** Body text. Lead: the bigger line under New meeting's title. */
export function Body({ style, muted, center, lead, ...props }: Props & { lead?: boolean }) {
  const { type, color } = useTheme();
  return (
    <NativeText
      style={[
        lead ? type.lead : type.body,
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
