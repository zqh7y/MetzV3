// Builds src/features/map/country-areas.json: for each country, the box around its largest piece of
// land (west, south, east, north, in degrees), where the place picker's map (New meeting) starts
// when the phone's region is that country. From Natural Earth's countries at 1:50m (public domain,
// https://www.naturalearthdata.com), downloaded by hand:
//   node scripts/country-areas.mjs ne_50m_admin_0_countries.geojson
// Only its big pieces of land: the largest, and any at least a quarter its size (Indonesia's islands,
// New Zealand's two), so France starts on France, not on French Guiana too, and the United States
// on its 48 states, not on Alaska too.
import { readFileSync, writeFileSync } from 'node:fs';

const [source] = process.argv.slice(2);
if (!source) throw new Error('Give the path of ne_50m_admin_0_countries.geojson');
const { features } = JSON.parse(readFileSync(source, 'utf8'));

// Area of a ring in square degrees (the shoelace formula), shrunk by the cosine of its middle
// latitude, since a degree of longitude is shorter away from the equator.
function area(ring) {
  let sum = 0;
  for (let i = 0; i < ring.length - 1; i++) {
    const [x1, y1] = ring[i];
    const [x2, y2] = ring[i + 1];
    sum += x1 * y2 - x2 * y1;
  }
  const lats = ring.map(([, y]) => y);
  const middle = (Math.min(...lats) + Math.max(...lats)) / 2;
  return (Math.abs(sum) / 2) * Math.cos((middle * Math.PI) / 180);
}

const round = (n) => Math.round(n * 100) / 100;
const areas = {};
for (const { properties: p, geometry: g } of features) {
  const code = [p.ISO_A2, p.ISO_A2_EH].find((c) => /^[A-Z]{2}$/.test(c));
  if (!code || !g) continue;
  const polygons = g.type === 'Polygon' ? [g.coordinates] : g.coordinates;
  const rings = polygons.map((polygon) => polygon[0]).sort((a, b) => area(b) - area(a));
  const size = area(rings[0]);
  const big = rings.filter((ring) => area(ring) >= size / 4).flat();
  const lons = big.map(([x]) => x);
  const lats = big.map(([, y]) => y);
  const box = [Math.min(...lons), Math.min(...lats), Math.max(...lons), Math.max(...lats)];
  if (!areas[code] || size > areas[code].size) areas[code] = { box: box.map(round), size };
}
const sorted = Object.fromEntries(
  Object.keys(areas)
    .sort()
    .map((code) => [code, areas[code].box]),
);
writeFileSync('src/features/map/country-areas.json', `${JSON.stringify(sorted)}\n`);
console.log(Object.keys(sorted).length, 'countries');
