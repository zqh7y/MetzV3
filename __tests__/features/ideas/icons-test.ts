// The line icons beside an idea's details (assets/images/icons/): one file for each name the card
// uses, drawn in the labels' grey from the theme, and only plain shapes (no scripts, no links).
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { DETAIL_ICONS } from '@/features/ideas/details';
import { palette } from '@/ui/theme';

const folder = join(__dirname, '../../../assets/images/icons');

describe('the ideas’ line icons', () => {
  test('one file for each icon, and the licence beside them', () => {
    const files = readdirSync(folder).sort();
    expect(files).toEqual(
      [...DETAIL_ICONS.map((name) => `${name}.svg`), 'LICENSE-lucide.txt'].sort(),
    );
  });

  test.each(DETAIL_ICONS)('%s is drawn in the labels’ grey, with plain shapes only', (name) => {
    const svg = readFileSync(join(folder, `${name}.svg`), 'utf8');
    expect(svg).toContain(`stroke="${palette.textMuted}"`);
    expect(svg.match(/stroke="[^"]*"/g)).toEqual([`stroke="${palette.textMuted}"`]);
    const tags = [...svg.matchAll(/<([a-z]+)\b/g)].map((m) => m[1]);
    expect(tags.every((tag) => ['svg', 'path', 'circle', 'line'].includes(tag))).toBe(true);
    expect(svg).not.toMatch(/script|href|on[a-z]+=/i);
  });
});
