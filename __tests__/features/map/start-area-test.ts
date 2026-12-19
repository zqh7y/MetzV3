// Where the place picker's map starts: the country of the phone's region setting, or the whole world.
import countryAreas from '@/features/map/country-areas.json';
import { type Area, areaForRegion, cameraForArea, WORLD } from '@/features/map/start-area';

const areas = countryAreas as unknown as Record<string, Area>;

// The same projection as start-area.ts, written again here so a mistake there shows.
const x = (lon: number) => (lon + 180) / 360;
const y = (lat: number) => {
  const sin = Math.sin((lat * Math.PI) / 180);
  return 0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI);
};

describe('areaForRegion', () => {
  it('finds the country of a region code, in any letter case', () => {
    expect(areaForRegion('IL')).toEqual(areas.IL);
    expect(areaForRegion('il')).toEqual(areas.IL);
  });

  it.each([null, undefined, '', 'ZZ', '419', '__proto__', 'constructor', 'toString'])(
    'falls back to the whole world for %p',
    (code) => {
      expect(areaForRegion(code)).toBe(WORLD);
    },
  );

  it('starts France on France, not on French Guiana, and the United States on its 48 states', () => {
    const [frWest, , frEast] = areas.FR;
    expect(frWest).toBeGreaterThan(-6);
    expect(frEast).toBeLessThan(10);
    const [usWest] = areas.US;
    expect(usWest).toBeGreaterThan(-130);
  });
});

describe('the country areas', () => {
  it.each(Object.entries(areas))('%s is a real box', (code, [west, south, east, north]) => {
    expect(code).toMatch(/^[A-Z]{2}$/);
    expect(west).toBeGreaterThanOrEqual(-180);
    expect(east).toBeLessThanOrEqual(180);
    expect(west).toBeLessThan(east);
    expect(south).toBeGreaterThanOrEqual(-90);
    expect(north).toBeLessThanOrEqual(90);
    expect(south).toBeLessThan(north);
  });
});

describe('cameraForArea', () => {
  const width = 390;
  const height = 216;
  const margin = 16;

  it('puts the middle of the area in the middle of the map', () => {
    const [west, south, east, north] = areas.IL;
    const { coordinates } = cameraForArea(areas.IL, width, height);
    expect(coordinates.longitude).toBeCloseTo((west + east) / 2, 5);
    // Half way between north and south on the map, not in degrees.
    expect(y(coordinates.latitude)).toBeCloseTo((y(north) + y(south)) / 2, 5);
  });

  it.each(['IL', 'US', 'FR', 'NZ', 'GB', 'CL'])(
    'fits all of %s inside the map, filling it on one side',
    (code) => {
      const [west, south, east, north] = areas[code];
      const { zoom } = cameraForArea(areas[code], width, height, margin);
      const scale = 256 * 2 ** zoom;
      const drawnWidth = scale * (x(east) - x(west));
      const drawnHeight = scale * (y(south) - y(north));
      // Zoom is rounded to 2 decimals: allow that much.
      const slack = 2 ** 0.005;
      expect(drawnWidth).toBeLessThanOrEqual((width - 2 * margin) * slack);
      expect(drawnHeight).toBeLessThanOrEqual((height - 2 * margin) * slack);
      const fills = Math.max(
        drawnWidth / (width - 2 * margin),
        drawnHeight / (height - 2 * margin),
      );
      expect(fills).toBeGreaterThan(0.99);
    },
  );

  it('never zooms out past the whole world or in past a town', () => {
    expect(cameraForArea(WORLD, width, height).zoom).toBeGreaterThanOrEqual(1);
    expect(cameraForArea([35.21, 31.77, 35.2101, 31.7701], width, height).zoom).toBe(12);
  });

  it('copes with a map too small to have room inside its margins', () => {
    const camera = cameraForArea(areas.IL, 10, 10);
    expect(Number.isFinite(camera.zoom)).toBe(true);
    expect(camera.zoom).toBeGreaterThanOrEqual(1);
  });
});
