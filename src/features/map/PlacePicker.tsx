// The place picker where there is no map yet: on the web preview and on iPhone, the drawing of streets
// (DrawnPlacePicker.tsx). Android's map is PlacePicker.android.tsx, which Metro picks on Android; this
// file also gives TypeScript the props.
export { DrawnPlacePicker as PlacePicker } from './DrawnPlacePicker';

/** Whether this platform draws the map (Android). */
export const HAS_MAP = false;
