// The main screen's map on Android (since 18 December a still strip 100 high at the top): Google Maps (the owner's choice of 18 December), through Expo's
// own map package. It starts on the first meeting's pin, or with none on the country of the phone's
// region setting (start-area.ts), and never shows or asks for where the phone is: location is off here and its permissions are blocked in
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
  /** Points at the top that something covers (the status bar): the start area is fitted below them. */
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

// Google's style rules: soft pastel colours (the owner's pick of 18 December), and no shops, sights
// or transit, so the map stays as quiet as the rest of Metz. Parks stay, as a pale green.
const PASTEL = JSON.stringify([
  { elementType: 'geometry', stylers: [{ color: '#F6F3FB' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#6B6B78' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#FFFFFF' }] },
  { featureType: 'poi', stylers: [{ visibility: 'off' }] },
  {
    featureType: 'poi.park',
    elementType: 'geometry',
    stylers: [{ visibility: 'on' }, { color: '#DDF1E1' }],
  },
  { featureType: 'transit', stylers: [{ visibility: 'off' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#FFFFFF' }] },
  { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: '#FBE3EA' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#CDE7F5' }] },
  {
    featureType: 'administrative',
    elementType: 'geometry.stroke',
    stylers: [{ color: '#D9D4E7' }],
  },
]);

export function MeetingsMap({
  style,
  height,
  topInset,
  bottomInset,
  points = [],
  onPointPress,
  still = false,
}: Props) {
  const { width } = useWindowDimensions();
  // Read once: where the map starts. The region code never leaves the phone.
  // On the first meeting with a point, else on the country.
  const first = points[0];
  const camera = useMemo(
    () =>
      first
        ? { coordinates: { latitude: first.lat, longitude: first.lng }, zoom: 12 }
        : cameraForArea(
            areaForRegion(getLocales()[0]?.regionCode),
            width,
            height - topInset - bottomInset,
          ),
    [first, width, height, topInset, bottomInset],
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
        mapStyleOptions: { json: PASTEL },
      }}
      markers={points.map((p) => ({
        id: p.id,
        coordinates: { latitude: p.lat, longitude: p.lng },
        title: p.title,
      }))}
      onMarkerClick={(marker) => marker.id && onPointPress?.(marker.id)}
      uiSettings={{
        myLocationButtonEnabled: false,
        mapToolbarEnabled: false,
        zoomControlsEnabled: false,
        compassEnabled: false,
        indoorLevelPickerEnabled: false,
        tiltGesturesEnabled: false,
        togglePitchEnabled: false,
        ...(still && {
          scrollGesturesEnabled: false,
          zoomGesturesEnabled: false,
          rotationGesturesEnabled: false,
        }),
      }}
    />
  );
}
