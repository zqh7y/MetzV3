// A screen's one main action as a white card ("New meeting" on the main screen), the owner's pick
// "A Soft and rounded" (18 December): a photo with round corners, a title and a short line under it,
// and the large main button with an arrow. Only the button can be pressed; the photo is only
// decoration.
import { Image } from 'expo-image';
import { Text, View } from 'react-native';

import { Button } from './Button';
import { useTheme } from './theme';

type Props = {
  /** A bundled photo, require('…/assets/photos/….jpg'). */
  photo: number;
  title: string;
  /** A short line under the title. */
  words: string;
  /** The button's words: what pressing it does ("Start writing"). */
  action: string;
  /** What pressing it does, for screen readers ("Opens ..."). */
  hint: string;
  onPress: () => void;
};

export function ActionCard({ photo, title, words, action, hint, onPress }: Props) {
  const { color, radius, space, type, shadow } = useTheme();
  return (
    <View
      style={[
        shadow.card,
        { backgroundColor: color.background, borderRadius: radius.xl, padding: space.sm },
      ]}
    >
      <Image
        source={photo}
        contentFit="cover"
        style={{ height: PHOTO_HEIGHT, borderRadius: radius.lg }}
        accessibilityElementsHidden
        aria-hidden
      />
      <View
        style={{
          gap: space.lg,
          paddingHorizontal: space.sm,
          paddingTop: space.lg,
          paddingBottom: space.sm,
        }}
      >
        <View style={{ gap: space.xs }}>
          <Text role="heading" aria-level={2} style={[type.title, { color: color.text }]}>
            {title}
          </Text>
          <Text style={[type.body, { color: color.textMuted }]}>{words}</Text>
        </View>
        <Button label={action} accessibilityHint={hint} onPress={onPress} size="large" arrow />
      </View>
    </View>
  );
}

// The photo is 176 high (on the base of 4) and as wide as the card's inside.
const PHOTO_HEIGHT = 176;
