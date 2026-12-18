// "Hi," and the person's name with a wave, and a small arrow after it, at the top left of the main
// screen: it opens their account. "Hi," in an elegant italic (Playfair Display) and the name in the
// titles' font (Bricolage Grotesque), two fonts that go together (the owner's ask of 18 December,
// after a curly script he found too much), side by side on one baseline. Only words, with no box
// around them, not even while pressed (his ask: the white pill it sat on looked wrong on the white
// page); pressed, the words fade a little. A long name ends in "…": the line never grows wider than
// what holds it. The wave after the name is a picture, Microsoft's flat waving hand from Fluent Emoji
// (MIT licence, `assets/images/LICENSE-fluent-emoji.txt`), the owner's pick of 18 December: the same
// on every phone, where the phone's own 👋 differs from maker to maker. Only decoration. It is 44 high,
// as every control is, and taller with a bigger text size.
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { controlHeight, useTheme } from './theme';

const wave = require('../../assets/images/wave.png');

/** The hand's size: a little over the name's capital letters. */
const WAVE = 22;

type Props = {
  /** The person's display name. */
  name: string;
  onPress: () => void;
};

export function NameButton({ name, onPress }: Props) {
  const { color, space, type } = useTheme();
  return (
    <Pressable
      role="button"
      // The words first, as they are seen (WCAG's "label in name"), then what the button is for.
      accessibilityLabel={`Hi, ${name}, your account`}
      accessibilityHint="Opens your account"
      onPress={onPress}
      style={({ pressed }) => [styles.button, { gap: space.sm, opacity: pressed ? 0.6 : 1 }]}
    >
      <Text style={[type.greeting, { color: color.text }]}>Hi,</Text>
      <Text numberOfLines={1} style={[type.greetingName, styles.name, { color: color.text }]}>
        {name}
      </Text>
      <Image aria-hidden source={wave} style={styles.wave} />
      <View aria-hidden style={[styles.arrow, { borderColor: color.textMuted }]} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // The words sit on one baseline, though their fonts and sizes differ.
  button: {
    minHeight: controlHeight,
    flexDirection: 'row',
    alignItems: 'baseline',
    maxWidth: '100%',
  },
  name: { flexShrink: 1 },
  // Centred on the row, as the arrow is: a picture has no baseline of its own.
  wave: { alignSelf: 'center', width: WAVE, height: WAVE },
  // A small "›" drawn as two sides of a square, turned: the same in every font. Centred on the row,
  // not on the words' baseline.
  arrow: {
    alignSelf: 'center',
    width: 8,
    height: 8,
    borderRightWidth: 2,
    borderBottomWidth: 2,
    transform: [{ rotate: '-45deg' }],
  },
});
