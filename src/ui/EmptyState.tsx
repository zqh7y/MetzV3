// What a list shows while it has nothing in it ("No meetings yet"), in the main screen's sticker
// style (the owner's pick, 18 December): a lavender card with big corners, a little tilted, a 3D
// sticker on its top right corner, a title in Fredoka and a short line under it. The sticker is only
// decoration.
import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';

import { useTheme } from './theme';

type Props = {
  /** A 3D sticker for the corner: a bundled picture, require('…/assets/stickers/….png'). */
  sticker: number;
  title: string;
  words: string;
};

export function EmptyState({ sticker, title, words }: Props) {
  const { color, radius, space, type } = useTheme();
  return (
    <View
      style={[
        styles.card,
        {
          borderRadius: radius.lg,
          backgroundColor: color.surface,
          padding: space.lg,
          // Room on the right for the sticker, so the words never run under it.
          paddingRight: STICKER + STICKER_RIGHT,
          gap: space.xs,
        },
      ]}
    >
      <Image source={sticker} style={styles.sticker} accessibilityElementsHidden aria-hidden />
      <Text style={[type.cardTitle, { color: color.text }]}>{title}</Text>
      <Text style={[type.body, { color: color.textMuted }]}>{words}</Text>
    </View>
  );
}

// The card leans a little left; the sticker, 80 across, overhangs its top right corner (24 above the
// card, 8 past its right edge), turned the other way.
const CARD_TILT = '-1.2deg';
const STICKER = 80;
const STICKER_TOP = -24;
const STICKER_RIGHT = -8;
const STICKER_TURN = '12deg';

const styles = StyleSheet.create({
  card: { transform: [{ rotate: CARD_TILT }] },
  sticker: {
    position: 'absolute',
    width: STICKER,
    height: STICKER,
    top: STICKER_TOP,
    right: STICKER_RIGHT,
    transform: [{ rotate: STICKER_TURN }],
  },
});
