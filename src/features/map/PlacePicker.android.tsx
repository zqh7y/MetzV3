// The map under a meeting's address in New meeting and Edit meeting (Android, Google Maps through
// Expo's map package): a tap moves the pin there, and the screen asks find-place for that point's
// address; an address typed in moves the pin (the screen asks find-place for its point). It shows the
// meeting's own pin and nothing else, in a quiet pastel style (map-style.ts), and never
// shows or asks where the phone is: location is off here and its permissions are blocked in app.json.
import Constants from 'expo-constants';
import { getLocales } from 'expo-localization';
import { GoogleMaps } from 'expo-maps';
import { useEffect, useMemo, useRef } from 'react';
import { type StyleProp, useWindowDimensions, type ViewStyle } from 'react-native';

import type { Point } from '../../../supabase/functions/_shared/meeting-form.ts';
import { DrawnPlacePicker } from './DrawnPlacePicker';
import { hasGoogleMap } from './has-map';
import { PASTEL } from './map-style';
import { areaForRegion, cameraForArea } from './start-area';

type Props = {
  style?: StyleProp<ViewStyle>;
  height: number;
  /** The meeting's point, or null while it has none. */
  point: Point | null;
  /** A tap on the map: the point tapped. */
  onPick: (point: Point) => void;
};

// Close enough to see the street, far enough to see the neighbourhood.
const STREET_ZOOM = 16;

/**
 * Whether this build draws Google's map: Android with the Maps key. A test build made without the
 * key (app.config.ts allows it outside production) shows the drawing instead of a blank map.
 */
export const HAS_MAP = hasGoogleMap(Constants.expoConfig?.extra);

export function PlacePicker(props: Props) {
  return HAS_MAP ? (
    <GoogleMapPicker {...props} />
  ) : (
    <DrawnPlacePicker {...props} note="No map in this test build" />
  );
}

function GoogleMapPicker({ style, height, point, onPick }: Props) {
  const { width } = useWindowDimensions();
  const map = useRef<GoogleMaps.MapView>(null);
  // Where the map starts: the meeting's point, or the country of the phone's region setting. The
  // region code never leaves the phone.
  const [startLat, startLng] = [point?.lat, point?.lng];
  const start = useMemo(
    () =>
      startLat !== undefined && startLng !== undefined
        ? { coordinates: { latitude: startLat, longitude: startLng }, zoom: STREET_ZOOM }
        : cameraForArea(areaForRegion(getLocales()[0]?.regionCode), width, height),
    // Only where it starts: later points move the camera below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  // A new point (tapped, or found from the address) brings the camera to it.
  useEffect(() => {
    if (startLat === undefined || startLng === undefined) return;
    void map.current
      ?.setCameraPosition({
        coordinates: { latitude: startLat, longitude: startLng },
        zoom: STREET_ZOOM,
        duration: 300,
      })
      // A newer move cancels this one: nothing to do.
      .catch(() => undefined);
  }, [startLat, startLng]);

  return (
    <GoogleMaps.View
      ref={map}
      style={[style, { height }]}
      cameraPosition={start}
      colorScheme={GoogleMaps.MapColorScheme.LIGHT}
      properties={{
        isMyLocationEnabled: false,
        isTrafficEnabled: false,
        isIndoorEnabled: false,
        isBuildingEnabled: false,
        selectionEnabled: false,
        mapStyleOptions: { json: PASTEL },
      }}
      markers={
        point ? [{ id: 'place', coordinates: { latitude: point.lat, longitude: point.lng } }] : []
      }
      onMapClick={({ coordinates: { latitude, longitude } }) => {
        if (latitude !== undefined && longitude !== undefined)
          onPick({ lat: latitude, lng: longitude });
      }}
      uiSettings={{
        myLocationButtonEnabled: false,
        mapToolbarEnabled: false,
        zoomControlsEnabled: false,
        compassEnabled: false,
        indoorLevelPickerEnabled: false,
        tiltGesturesEnabled: false,
        togglePitchEnabled: false,
        rotationGesturesEnabled: false,
      }}
    />
  );
}
