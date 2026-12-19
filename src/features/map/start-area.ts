// Where the place picker's map (New meeting and Edit meeting) starts when the meeting has no pin:
// the country of the phone's region setting (the owner's choice of 18 December), never where the phone is. Metz never asks for the
// phone's location. The region stays on the phone; the map service only learns which area it is
// asked to draw.
import countryAreas from './country-areas.json';

/** West, south, east and north edges of an area, in degrees. */
export type Area = readonly [west: number, south: number, east: number, north: number];

export type Camera = { coordinates: { latitude: number; longitude: number }; zoom: number };

const areas: Readonly<Record<string, Area>> = countryAreas as unknown as Record<string, Area>;

/** The whole world, for a phone with no region or one with no country area. */
export const WORLD: Area = [-170, -50, 170, 70];

/** The area of a region code ("IL"), or the whole world. */
export function areaForRegion(regionCode: string | null | undefined): Area {
  const code = regionCode?.toUpperCase();
  return (code && Object.hasOwn(areas, code) && areas[code]) || WORLD;
}

// Google's maps (and Apple's) draw the world as one 256-point square at zoom 0, each zoom level
// doubling it, in the Web Mercator projection: x and y below run from 0 to 1 across it.
const TILE = 256;
const x = (longitude: number) => (longitude + 180) / 360;
const y = (latitude: number) => {
  const sin = Math.sin((latitude * Math.PI) / 180);
  return 0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI);
};
const latitudeAt = (yValue: number) =>
  (Math.atan(Math.sinh(Math.PI * (1 - 2 * yValue))) * 180) / Math.PI;

/** The furthest out and in the map starts. */
const MIN_ZOOM = 1;
const MAX_ZOOM = 12;

/**
 * The camera that fits `area` in a map `width` by `height` points, with `margin` points free on each
 * side.
 */
export function cameraForArea(area: Area, width: number, height: number, margin = 16): Camera {
  const [west, south, east, north] = area;
  const spanX = Math.max(x(east) - x(west), 1e-6);
  const spanY = Math.max(y(south) - y(north), 1e-6);
  const room = (size: number) => Math.max(size - 2 * margin, 1);
  const fit = Math.log2(Math.min(room(width) / (TILE * spanX), room(height) / (TILE * spanY)));
  const zoom = Math.min(Math.max(fit, MIN_ZOOM), MAX_ZOOM);
  return {
    coordinates: {
      latitude: latitudeAt((y(north) + y(south)) / 2),
      longitude: (west + east) / 2,
    },
    zoom: Math.round(zoom * 100) / 100,
  };
}
