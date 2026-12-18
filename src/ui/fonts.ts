// Loads Metz's fonts, each as a family with its weights (SDK 58's family definitions), so screens
// write a fontFamily and a fontWeight (theme.ts): Inter for everything, Bricolage Grotesque for the
// screens' titles, Playfair Display's italic for "Hi," on the main screen. The root layout keeps the splash screen up until this is done; if a file fails to
// load, the phone's own font is used instead.
import { type FontFamilyDefinition, useFonts } from 'expo-font';

import { fontFamily, greetingFontFamily, titleFontFamily } from './theme';

export const fontFamilies: FontFamilyDefinition[] = [
  {
    fontFamily,
    fontDefinitions: [
      { path: require('../../assets/fonts/Inter-Regular.ttf'), weight: 400, style: 'normal' },
      { path: require('../../assets/fonts/Inter-SemiBold.ttf'), weight: 600, style: 'normal' },
      { path: require('../../assets/fonts/Inter-Bold.ttf'), weight: 700, style: 'normal' },
    ],
  },
  {
    fontFamily: titleFontFamily,
    fontDefinitions: [
      {
        path: require('../../assets/fonts/BricolageGrotesque-ExtraBold.ttf'),
        weight: 800,
        style: 'normal',
      },
    ],
  },
  {
    fontFamily: greetingFontFamily,
    fontDefinitions: [
      {
        path: require('../../assets/fonts/PlayfairDisplay-MediumItalic.ttf'),
        weight: 500,
        style: 'italic',
      },
    ],
  },
];

export function useAppFonts(): boolean {
  const [loaded, error] = useFonts(fontFamilies);
  return loaded || error !== null;
}
