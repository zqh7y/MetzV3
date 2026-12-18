// The place picker where there is no map yet: on the web preview and on iPhone (Metz starts on
// Android; on iPhone Expo's map package draws Apple Maps, another company for the privacy policy, so it
// waits for the iPhone version). Nothing is drawn: the address alone sets the place there, and the
// screen still finds its point from it. Android's map is PlacePicker.android.tsx, which Metro picks on
// Android; this file also gives TypeScript the props.
import type { StyleProp, ViewStyle } from 'react-native';

import type { Point } from '../../../supabase/functions/_shared/meeting-form.ts';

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

export function PlacePicker(_: Props) {
  return null;
}
