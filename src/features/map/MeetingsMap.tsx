// The main screen's map where there is none yet: on the web preview and on iPhone (Metz starts on
// Android; on iPhone Expo's map package draws Apple Maps, another company for the privacy policy, so
// it waits for the iPhone version). A plain lavender-grey space marked "Map". Android's real map is
// MeetingsMap.android.tsx, which Metro picks on Android; this file also gives TypeScript the props.
import { type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';

import { Small, useTheme } from '@/ui';

type Props = {
  style?: StyleProp<ViewStyle>;
  /** The map's height. */
  height: number;
  /** Points at the top that the "Hi," pill covers. */
  topInset: number;
  /** Points at the bottom that the sheet covers: the start area is fitted above them. */
  bottomInset: number;
};

export function MeetingsMap({ style, topInset, bottomInset }: Props) {
  const { color } = useTheme();
  return (
    <View
      style={[
        style,
        styles.fill,
        { backgroundColor: color.surface, paddingTop: topInset, paddingBottom: bottomInset },
      ]}
    >
      <Small>Map</Small>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { alignItems: 'center', justifyContent: 'center' },
});
