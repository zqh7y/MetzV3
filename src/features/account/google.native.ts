// Google's own sign-in sheet on the phone (Android: Credential Manager), through
// react-native-nitro-google-signin. Only Google's signed ID token leaves this file; Supabase Auth
// checks it with Google's keys. The component keeps a copy of the token on the phone (encrypted):
// it is cleared right after each sign-in. It also keeps the Google account's name, email and
// picture address (encrypted), cleared by forget() (api.ts says when).
// Android only: iOS needs its own client ID and setup, which Metz doesn't have (it ships on Google
// Play), so an iOS build shows no Google button.
import { Platform } from 'react-native';
import { GoogleOneTapSignIn, isErrorWithCode, statusCodes } from 'react-native-nitro-google-signin';

import type { Google } from './google-types';

/** Null when the app was built without a Google client ID, or not for Android: no Google button then. */
export function makeGoogle(webClientId: string | undefined): Google | null {
  if (!webClientId || Platform.OS !== 'android') return null;
  return {
    sheet: async (hashedNonce) => {
      try {
        // The web client ID is the audience Google's token is made for, and the one Supabase
        // Auth accepts. Only the basic sign-in scopes: no access to anything in the Google account.
        GoogleOneTapSignIn.configure({ webClientId, nonce: hashedNonce });
        await GoogleOneTapSignIn.checkPlayServices();
        // The "Sign in with Google" sheet: the person picks one of the Google accounts on the phone.
        const response = await GoogleOneTapSignIn.presentExplicitSignIn();
        if (response.type !== 'success' || !response.data?.idToken) return 'cancelled';
        return { idToken: response.data.idToken };
      } catch (error) {
        if (isErrorWithCode(error)) {
          if (error.code === statusCodes.SIGN_IN_CANCELLED) return 'cancelled';
          if (error.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) return 'unavailable';
        }
        return 'failed';
      } finally {
        // Supabase holds the session from here: the component's copy of the token isn't needed.
        await GoogleOneTapSignIn.signOut().catch(() => undefined);
      }
    },
    forget: async (googleId) => {
      try {
        GoogleOneTapSignIn.configure({ webClientId });
        // Given the account id, the component finds the email it filed for it, asks Google to take
        // back Metz's permission, and deletes everything it filed under that id, even if Google
        // can't be reached.
        await GoogleOneTapSignIn.revokeAccess(googleId);
      } catch {
        // Nothing kept, or no connection: nothing more the app can do.
      }
    },
  };
}
