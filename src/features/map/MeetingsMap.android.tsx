// The main screen's map on Android: Google Maps (the owner's choice of 18 December), through Expo's
// own map package. It starts on the country of the phone's region setting (start-area.ts) and never
// shows or asks for where the phone is: location is off here and its permissions are blocked in
// app.json. Places, roads and nothing else: shops, sights and transit stops are hidden, and tapping
// the map opens nothing. Google sees the phone's network address and the area drawn (the privacy
// policy says so). It needs the Maps key in GOOGLE_MAPS_ANDROID_API_KEY at build time (app.config.ts).
import { getLocales } from 'expo-localization';
import { GoogleMaps } from 'expo-maps';
import { useMemo } from 'react';
import { type StyleProp, useWindowDimensions, type ViewStyle } from 'react-native';

import { areaForRegion, cameraForArea } from './start-area';

type Props = {
  style?: StyleProp<ViewStyle>;
  /** The map's height. */
  height: number;
  /** Points at the top that the "Hi," pill covers: the start area is fitted below them. */
  topInset: number;
  /** Points at the bottom that the sheet covers: the start area is fitted above them. */
  bottomInset: number;
};

// Google's style rules: no shops, sights or transit, so the map stays as quiet as the rest of Metz.
const QUIET = JSON.stringify([
  { featureType: 'poi', stylers: [{ visibility: 'off' }] },
  { featureType: 'transit', stylers: [{ visibility: 'off' }] },
]);

export function MeetingsMap({ style, height, topInset, bottomInset }: Props) {
  const { width } = useWindowDimensions();
  // Read once: where the map starts. The region code never leaves the phone.
  const camera = useMemo(
    () =>
      cameraForArea(
        areaForRegion(getLocales()[0]?.regionCode),
        width,
        height - topInset - bottomInset,
      ),
    [width, height, topInset, bottomInset],
  );
  return (
    <GoogleMaps.View
      style={style}
      cameraPosition={camera}
      contentPadding={{ top: topInset, bottom: bottomInset }}
      colorScheme={GoogleMaps.MapColorScheme.LIGHT}
      properties={{
        isMyLocationEnabled: false,
        isTrafficEnabled: false,
        isIndoorEnabled: false,
        isBuildingEnabled: false,
        selectionEnabled: false,
        mapStyleOptions: { json: QUIET },
      }}
      uiSettings={{
        myLocationButtonEnabled: false,
        mapToolbarEnabled: false,
        zoomControlsEnabled: false,
        compassEnabled: false,
        indoorLevelPickerEnabled: false,
        tiltGesturesEnabled: false,
        togglePitchEnabled: false,
      }}
    />
  );
}
