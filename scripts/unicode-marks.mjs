// Prints Unicode's combining marks (General Category M) as a Postgres regular expression bracket,
// from the Unicode data Babel compiles \p{M} with, so the database's list (accounts_display_name_marks)
// matches the app's. __tests__/features/account/rules-test.ts fails when the two differ, for example
// after an update brings newer Unicode data: then add a migration with this script's output.
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { characters } = require('regenerate-unicode-properties/General_Category/Mark.js');

const points = characters.toArray().sort((a, b) => a - b);
const ranges = [];
for (const point of points) {
  const last = ranges.at(-1);
  if (last && point === last[1] + 1) last[1] = point;
  else ranges.push([point, point]);
}
const escape = (point) =>
  point > 0xffff
    ? `\\U${point.toString(16).padStart(8, '0')}`
    : `\\u${point.toString(16).padStart(4, '0')}`;
console.log(
  `[${ranges.map(([a, b]) => (a === b ? escape(a) : `${escape(a)}-${escape(b)}`)).join('')}]`,
);
