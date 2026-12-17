// Where the Supabase login session is kept in the web build.
//
// The web build is only used for the preview. Browsers have no hardware-backed key store, so
// here the session sits in ordinary browser storage. Before shipping a real web version of Metz,
// replace this with a server-side session (httpOnly cookies).
import type { EncryptedStorage } from './encrypted-storage';

function store(): Storage | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null; // Storage can be blocked, for example in a sandboxed frame.
  }
}

export const authStorage: EncryptedStorage = {
  async getItem(name) {
    try {
      return store()?.getItem(name) ?? null;
    } catch {
      return null;
    }
  },
  async setItem(name, value) {
    try {
      store()?.setItem(name, value);
    } catch {
      // Not stored: the user stays signed in for this visit only.
    }
  },
  async removeItem(name) {
    try {
      store()?.removeItem(name);
    } catch {
      // Nothing to remove.
    }
  },
};
