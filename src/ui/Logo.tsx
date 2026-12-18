// Metz's mark, the Folded Pin (Gemini's idea 5, the owner's pick of 18 December), beside the word
// "metz" in the titles' font: on the main screen, right of "Hi," and the name. Small: a little bigger
// than the words beside it (the owner found it too big, 18 December). Only decoration, so screen
// readers skip it; the screen's title says where you are.
import { Image, StyleSheet, Text, View } from 'react-native';

import { useTheme } from './theme';

const mark = require('../../assets/images/logo-mark.png');

/** The mark's size: a little under the word's line. */
const MARK = 20;

export function Logo() {
  const { color, space, type } = useTheme();
  return (
    <View aria-hidden style={[styles.row, { gap: space.xs }]}>
      <Image source={mark} style={styles.mark} />
      <Text style={[type.logo, { color: color.text }]}>metz</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  mark: { width: MARK, height: MARK },
});
