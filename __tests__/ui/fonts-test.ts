// Every text style in the theme must name a font and a weight that useAppFonts loads: a missing one
// fails silently and shows the phone's own font.
import { fontFamilies } from '@/ui/fonts';
import { type } from '@/ui/theme';

jest.mock('expo-font', () => ({ useFonts: jest.fn() }));

const loaded = new Set(
  fontFamilies.flatMap((family) =>
    family.fontDefinitions.map((face) => `${family.fontFamily} ${face.weight}`),
  ),
);

describe.each(Object.entries(type))('the %s text style', (_name, style) => {
  it('uses a font and weight that is loaded', () => {
    expect(loaded).toContain(`${style.fontFamily} ${Number(style.fontWeight)}`);
  });
});

it('loads each font file once', () => {
  const faces = fontFamilies.flatMap((family) =>
    family.fontDefinitions.map((face) => `${family.fontFamily} ${face.weight}`),
  );
  expect(new Set(faces).size).toBe(faces.length);
});
