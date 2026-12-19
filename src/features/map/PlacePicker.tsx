// The place picker where there is no map yet: on the web preview and on iPhone (Metz starts on
// Android; on iPhone Expo's map package draws Apple Maps, another company for the privacy policy, so it
// waits for the iPhone version). A soft drawing of streets stands where the map goes, so the form looks
// as it does on a phone (the owner's pick of 18 December), with Metz's pin once the address's point is
// found, and a line saying the map is in the Android app. It is not a map and can't be tapped: the
// address alone sets the place here. No real map can draw on the web: the preview's page loads no
// pictures from other sites, and Google's terms keep its address look-ups off any other company's map.
// Android's map is PlacePicker.android.tsx, which Metro picks on Android; this file also gives
// TypeScript the props.
import { Image, type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';

import type { Point } from '../../../supabase/functions/_shared/meeting-form.ts';
import { Small, useTheme } from '@/ui';

type Props = {
  style?: StyleProp<ViewStyle>;
  height: number;
  /** The meeting's point, or null while it has none. */
  point: Point | null;
  /** A tap on the map: the point tapped. */
  onPick: (point: Point) => void;
};

/** Whether this platform draws the map (Android). */
export const HAS_MAP = false;

const PIN = 28;
const mark = require('../../../assets/images/logo-mark.png');

// The drawing's streets: where each runs, how thick it is and how much it leans.
const STREETS: ViewStyle[] = [
  { top: '36%', left: -24, right: -24, height: 10, transform: [{ rotate: '-7deg' }] },
  { top: '74%', left: -24, right: -24, height: 6, transform: [{ rotate: '4deg' }] },
  { left: '64%', top: -24, bottom: -24, width: 9, transform: [{ rotate: '11deg' }] },
  { left: '20%', top: -24, bottom: -24, width: 5, transform: [{ rotate: '-5deg' }] },
];

export function PlacePicker({ style, height, point }: Props) {
  const { color, radius, space } = useTheme();
  return (
    <View style={[style, styles.frame, { height, backgroundColor: color.surface }]}>
      <View aria-hidden style={StyleSheet.absoluteFill}>
        <View
          style={[styles.park, { borderRadius: radius.md, backgroundColor: color.accentSoft }]}
        />
        {STREETS.map((street, i) => (
          <View key={i} style={[styles.street, street, { backgroundColor: color.field }]} />
        ))}
        {point ? <Image source={mark} style={styles.pin} /> : null}
      </View>
      <View
        style={[
          styles.note,
          {
            margin: space.sm,
            paddingHorizontal: space.sm,
            paddingVertical: space.xs,
            borderRadius: radius.sm,
            backgroundColor: color.field,
          },
        ]}
      >
        <Small>The map shows in the Android app</Small>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { overflow: 'hidden', justifyContent: 'flex-end', alignItems: 'flex-start' },
  street: { position: 'absolute' },
  park: { position: 'absolute', left: '70%', top: '6%', width: '24%', height: '24%' },
  // The pin's point on the middle of the drawing.
  pin: {
    position: 'absolute',
    left: '50%',
    top: '50%',
    width: PIN,
    height: PIN,
    marginLeft: -PIN / 2,
    marginTop: -PIN,
  },
  note: { alignSelf: 'flex-start' },
});
