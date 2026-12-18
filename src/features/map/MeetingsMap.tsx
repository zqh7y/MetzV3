// The main screen's map where there is none yet: on the web preview and on iPhone (Metz starts on
// Android; on iPhone Expo's map package draws Apple Maps, another company for the privacy policy, so
// it waits for the iPhone version). A plain lavender-grey space marked "Map", with how many meeting places it would show. Android's real map is
// MeetingsMap.android.tsx, which Metro picks on Android; this file also gives TypeScript the props.
import { type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';

import { Small, useTheme } from '@/ui';

type Props = {
  style?: StyleProp<ViewStyle>;
  /** The map's height. */
  height: number;
  /** Points at the top that something covers (the status bar). */
  topInset: number;
  /** Points at the bottom that something covers: the start area is fitted above them. */
  bottomInset: number;
  /** The organiser's meetings that have a map point: the places they typed, nothing else. */
  points?: MapPoint[];
  onPointPress?: (id: string) => void;
  /** Only decoration (the main screen's strip): it can't be dragged, zoomed or turned. */
  still?: boolean;
};

export type MapPoint = { id: string; lat: number; lng: number; title: string };

export function MeetingsMap({ style, topInset, bottomInset, points = [] }: Props) {
  const { color } = useTheme();
  return (
    <View
      style={[
        style,
        styles.fill,
        { backgroundColor: color.surface, paddingTop: topInset, paddingBottom: bottomInset },
      ]}
    >
      <Small>
        {points.length > 0
          ? `Map: ${points.length} meeting ${points.length === 1 ? 'place' : 'places'}`
          : 'Map'}
      </Small>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { alignItems: 'center', justifyContent: 'center' },
});
