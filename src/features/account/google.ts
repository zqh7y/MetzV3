// The web build has no Google sign-in (google.native.ts is the phone's): the screens show no Google
// button there.
import type { Google } from './google-types';

export function makeGoogle(_webClientId: string | undefined): Google | null {
  return null;
}
