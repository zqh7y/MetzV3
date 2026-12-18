// Development only, in a browser: shows the screens in another candidate main colour (?accent=blue)
// and with the "Continue with Google" row (?google=1), which the web build never has, so they can be
// compared. In a release build __DEV__ is false and both are off; on a phone they are always off.
import { Platform } from 'react-native';

export type Preview = { accent: string | null; google: boolean };

export function readPreview(search: string, enabled: boolean): Preview {
  if (!enabled) return { accent: null, google: false };
  const params = new URLSearchParams(search);
  return {
    accent: params.get('accent'),
    google: params.get('google') === '1',
  };
}

const inBrowser = Platform.OS === 'web' && typeof window !== 'undefined';

export const preview: Preview = readPreview(
  inBrowser ? window.location.search : '',
  __DEV__ && inBrowser,
);
