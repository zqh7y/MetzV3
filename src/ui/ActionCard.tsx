// A screen's one main action, told like a magazine's feature ("New meeting" on the main screen), the
// owner's pick "C Editorial" (18 December): a photo with small corners, a line in serif italic under
// it, a title and a short line, and the main button. Only the button can be pressed; the photo is only
// decoration.
import { Image } from 'expo-image';
import { Text, View } from 'react-native';

import { Button } from './Button';
import { useTheme } from './theme';

type Props = {
  /** A bundled photo, require('…/assets/photos/….jpg'). */
  photo: number;
  /** The line in serif italic under the photo. */
  caption: string;
  title: string;
  /** A short line under the title. */
  words: string;
  /** The button's words: what pressing it does ("Start writing"). */
  action: string;
  /** What pressing it does, for screen readers ("Opens ..."). */
  hint: string;
  onPress: () => void;
};

export function ActionCard({ photo, caption, title, words, action, hint, onPress }: Props) {
  const { color, radius, space, type } = useTheme();
  return (
    <View style={{ gap: space.lg }}>
      <View style={{ gap: space.sm }}>
        <Image
          source={photo}
          contentFit="cover"
          style={{ height: PHOTO_HEIGHT, borderRadius: radius.md }}
          accessibilityElementsHidden
          aria-hidden
        />
        <Text style={[type.caption, { color: color.textMuted }]}>{caption}</Text>
      </View>
      <View style={{ gap: space.xs }}>
        <Text role="heading" aria-level={2} style={[type.title, { color: color.text }]}>
          {title}
        </Text>
        <Text style={[type.body, { color: color.textMuted }]}>{words}</Text>
      </View>
      <Button label={action} accessibilityHint={hint} onPress={onPress} />
    </View>
  );
}

// The photo is 232 high (on the base of 4) and as wide as the screen's content.
const PHOTO_HEIGHT = 232;
