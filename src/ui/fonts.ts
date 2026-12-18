// Loads Inter, Metz's font, as one family in three weights (SDK 58's family definitions), so screens
// write fontFamily 'Inter' and a fontWeight. The root layout keeps the splash screen up until this is
// done; if a file fails to load, the phone's own font is used instead.
import { useFonts } from 'expo-font';

import { fontFamily } from './theme';

export function useAppFonts(): boolean {
  const [loaded, error] = useFonts([
    {
      fontFamily,
      fontDefinitions: [
        { path: require('../../assets/fonts/Inter-Regular.ttf'), weight: 400, style: 'normal' },
        { path: require('../../assets/fonts/Inter-SemiBold.ttf'), weight: 600, style: 'normal' },
        { path: require('../../assets/fonts/Inter-Bold.ttf'), weight: 700, style: 'normal' },
      ],
    },
  ]);
  return loaded || error !== null;
}
