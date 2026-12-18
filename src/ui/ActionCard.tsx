// A screen's one main action as a big ticket ("New meeting" on the main screen), the owner's pick
// ("B Stickers", 18 December): pink running into orange, a little tilted, a round bite out of each
// side and a dashed line between them like a ticket's tear-off, two 3D stickers on its corners, its
// name in Fredoka, a short line under it, and a white pill that says what pressing does. The whole
// ticket is one button, darker while pressed. The stickers are only decoration.
import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { accentFill, controlHeight, useTheme } from './theme';

type Props = {
  title: string;
  /** A short line under the title. */
  words: string;
  /** The pill's words: what pressing it does ("Start writing"). */
  action: string;
  /** What pressing it does, for screen readers ("Opens ..."). */
  hint: string;
  onPress: () => void;
};

export function ActionCard({ title, words, action, hint, onPress }: Props) {
  const { color, radius, space, type } = useTheme();
  return (
    <Pressable
      role="button"
      accessibilityLabel={title}
      accessibilityHint={hint}
      onPress={onPress}
      style={({ pressed }) => [
        styles.ticket,
        { borderRadius: radius.lg, padding: space.xl },
        accentFill(color, pressed, TICKET_ANGLE),
      ]}
    >
      <Image
        source={require('../../assets/stickers/sparkles.png')}
        style={[styles.sticker, styles.sparkles]}
        accessibilityElementsHidden
        aria-hidden
      />
      <Image
        source={require('../../assets/stickers/link.png')}
        style={[styles.sticker, styles.link]}
        accessibilityElementsHidden
        aria-hidden
      />
      <View style={{ gap: space.xs }}>
        <Text style={[type.heroTitle, { color: color.onAccent }]}>{title}</Text>
        <Text style={[type.body, { color: color.onAccent }]}>{words}</Text>
      </View>
      <View style={[styles.tearRow, { marginVertical: space.xs, marginHorizontal: -space.xl }]}>
        <View style={[styles.bite, styles.biteLeft, { backgroundColor: color.background }]} />
        <View
          style={[
            styles.tear,
            { borderColor: color.onAccent, marginHorizontal: space.xl - BITE / 2 },
          ]}
        />
        <View style={[styles.bite, styles.biteRight, { backgroundColor: color.background }]} />
      </View>
      <View
        style={[
          styles.pill,
          { backgroundColor: color.background, paddingHorizontal: space.lg, gap: space.sm },
        ]}
      >
        <View style={styles.plus}>
          <View style={[styles.bar, styles.across, { backgroundColor: color.link }]} />
          <View style={[styles.bar, styles.down, { backgroundColor: color.link }]} />
        </View>
        <Text style={[type.button, { color: color.text }]}>{action}</Text>
      </View>
    </Pressable>
  );
}

// The colours run from the left towards the bottom right, and the ticket leans 2.5 degrees left.
const TICKET_ANGLE = 120;
const TICKET_TILT = '-2.5deg';
// The tear-off line runs across the ticket, 2 thick, dashed, white at 60%, with a bite at each end:
// a circle 24 across in the page's colour, its middle on the ticket's edge, so the bites follow the
// line when the words above it wrap.
const BITE = 24;
const TEAR = 2;
const TEAR_OPACITY = 0.6;
// The pill's plus: two bars 12 long and 2 thick.
const PLUS = 12;
const THICK = 2;
// The stickers, each overhanging the ticket's edge and turned a little: sparkles 64 across, 28 above
// its top and 16 left of its left edge; a link 84 across (its picture is 256 pixels, sharp up to 85
// on the sharpest phones), 24 below its bottom and 12 right of its right edge.
const SPARKLES = 64;
const SPARKLES_TOP = -28;
const SPARKLES_LEFT = -16;
const SPARKLES_TURN = '-12deg';
const LINK = 84;
const LINK_BOTTOM = -24;
const LINK_RIGHT = -12;
const LINK_TURN = '18deg';

const styles = StyleSheet.create({
  ticket: { transform: [{ rotate: TICKET_TILT }] },
  tearRow: { flexDirection: 'row', alignItems: 'center' },
  bite: { width: BITE, height: BITE, borderRadius: BITE / 2 },
  biteLeft: { marginLeft: -BITE / 2 },
  biteRight: { marginRight: -BITE / 2 },
  sticker: { position: 'absolute' },
  sparkles: {
    width: SPARKLES,
    height: SPARKLES,
    top: SPARKLES_TOP,
    left: SPARKLES_LEFT,
    transform: [{ rotate: SPARKLES_TURN }],
  },
  link: {
    width: LINK,
    height: LINK,
    bottom: LINK_BOTTOM,
    right: LINK_RIGHT,
    transform: [{ rotate: LINK_TURN }],
  },
  tear: { flex: 1, borderTopWidth: TEAR, borderStyle: 'dashed', opacity: TEAR_OPACITY },
  pill: {
    alignSelf: 'flex-start',
    height: controlHeight,
    borderRadius: controlHeight / 2,
    flexDirection: 'row',
    alignItems: 'center',
  },
  plus: { width: PLUS, height: PLUS, alignItems: 'center', justifyContent: 'center' },
  bar: { position: 'absolute', borderRadius: THICK / 2 },
  across: { width: PLUS, height: THICK },
  down: { width: THICK, height: PLUS },
});
