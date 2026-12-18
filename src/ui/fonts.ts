// Loads Metz's fonts, each as a family with its weights (SDK 58's family definitions), so screens
// write a fontFamily and a fontWeight: Inter for everything, Fredoka for the title of the big violet
// card and Pacifico for the main screen's greeting (theme.ts). The root layout keeps the splash screen
// up until this is done; if a file fails to load, the phone's own font is used instead.
import { type FontFamilyDefinition, useFonts } from 'expo-font';

import { cardFontFamily, fontFamily, greetingFontFamily } from './theme';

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
    fontFamily: cardFontFamily,
    fontDefinitions: [
      { path: require('../../assets/fonts/Fredoka-SemiBold.ttf'), weight: 600, style: 'normal' },
    ],
  },
  {
    fontFamily: greetingFontFamily,
    fontDefinitions: [
      { path: require('../../assets/fonts/Pacifico-Regular.ttf'), weight: 400, style: 'normal' },
    ],
  },
];

export function useAppFonts(): boolean {
  const [loaded, error] = useFonts(fontFamilies);
  return loaded || error !== null;
}
