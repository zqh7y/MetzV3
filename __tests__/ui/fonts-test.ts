// Every text style in the theme must name a font, a weight and a style (upright or italic) that
// useAppFonts loads: a missing one fails silently and shows the phone's own font, or a slanted copy.
import { fontFamilies } from '@/ui/fonts';
import { type } from '@/ui/theme';

jest.mock('expo-font', () => ({ useFonts: jest.fn() }));

const faces = fontFamilies.flatMap((family) =>
  family.fontDefinitions.map(
    (face) => `${family.fontFamily} ${face.weight} ${face.style ?? 'normal'}`,
  ),
);

describe.each(Object.entries(type))('the %s text style', (_name, style) => {
  it('uses a font, weight and style that is loaded', () => {
    const slant = 'fontStyle' in style ? style.fontStyle : 'normal';
    expect(faces).toContain(`${style.fontFamily} ${Number(style.fontWeight)} ${slant}`);
  });
});

it('loads each font file once', () => {
  expect(new Set(faces).size).toBe(faces.length);
});
