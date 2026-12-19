// "Hi," and the person's name, and a small arrow after it, at the top left of the main screen: it
// opens their account. A tonal pill, Gemini's direction 01, the owner's pick of 19 December: the
// canvas grey with corners of 8 (the surface grey while pressed), so it reads as something to tap
// without competing with the box for Metz AI under it. "Hi," in an elegant italic (Playfair Display),
// grey, and the name in the titles' font (Bricolage Grotesque), two fonts that go together (his ask
// of 18 December), side by side on one baseline. No waving hand (Gemini's drawing has none). A long
// name ends in "…": the pill never grows wider than what holds it. The pill is 36 high, in a button
// 44 high (as every control is), and both grow with a bigger text size.
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { controlHeight, useTheme } from './theme';

type Props = {
  /** The person's display name. */
  name: string;
  onPress: () => void;
};

export function NameButton({ name, onPress }: Props) {
  const { color, radius, space, type } = useTheme();
  return (
    <Pressable
      role="button"
      // The words first, as they are seen (WCAG's "label in name"), then what the button is for.
      accessibilityLabel={`Hi, ${name}, your account`}
      accessibilityHint="Opens your account"
      onPress={onPress}
      style={styles.button}
    >
      {({ pressed }) => (
        <View
          style={[
            styles.pill,
            {
              gap: space.sm,
              paddingHorizontal: space.md,
              borderRadius: radius.md,
              backgroundColor: pressed ? color.surface : color.canvas,
            },
          ]}
        >
          <Text style={[type.greeting, { color: color.textMuted }]}>Hi,</Text>
          <Text numberOfLines={1} style={[type.greetingName, styles.name, { color: color.text }]}>
            {name}
          </Text>
          <View aria-hidden style={[styles.arrow, { borderColor: color.textMuted }]} />
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // The touch area: 44 high, the pill centred in it.
  button: { minHeight: controlHeight, justifyContent: 'center', maxWidth: '100%' },
  // The words sit on one baseline, though their fonts and sizes differ.
  pill: {
    minHeight: controlHeight - 8,
    flexDirection: 'row',
    alignItems: 'baseline',
    maxWidth: '100%',
  },
  name: { flexShrink: 1 },
  // A small "›" drawn as two sides of a square, turned: the same in every font. Centred on the pill,
  // not on the words' baseline.
  arrow: {
    alignSelf: 'center',
    width: 7,
    height: 7,
    borderRightWidth: 1.75,
    borderBottomWidth: 1.75,
    transform: [{ rotate: '-45deg' }],
  },
});
