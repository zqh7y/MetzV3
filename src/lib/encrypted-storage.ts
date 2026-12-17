import { utf8Decode, utf8Encode } from './utf8';

/**
 * Storage that keeps values encrypted at rest. Used for the Supabase login session.
 *
 * - Each value is encrypted with AES-256-GCM under its own random key, and a new key is made on
 *   every write.
 * - The key goes in the platform's secure store (iOS Keychain, Android Keystore); only the
 *   ciphertext goes in ordinary app storage.
 * - The value's name is bound into the encryption (additional authenticated data), so a
 *   ciphertext copied to another name does not decrypt.
 * - Anything missing, tampered with or unreadable is deleted and read as "nothing stored", which
 *   for a session means "signed out". It never throws at the caller over bad stored data.
 * - Operations run one at a time, so two writes can't interleave and pair one value's key with
 *   another value's ciphertext.
 */

/** The secure store: holds the encryption keys. */
export interface KeyStore {
  get(name: string): Promise<string | null>;
  set(name: string, value: string): Promise<void>;
  remove(name: string): Promise<void>;
}

/** Ordinary app storage: holds the ciphertext. */
export interface DataStore {
  getItem(name: string): string | null;
  setItem(name: string, value: string): void;
  removeItem(name: string): void;
}

export interface Cipher {
  /** A new random 256-bit key, as base64. */
  newKey(): Promise<string>;
  /** Encrypts and returns IV, ciphertext and tag together, as base64. */
  encrypt(plaintext: Uint8Array, key: string, additionalData: Uint8Array): Promise<string>;
  /** Decrypts what `encrypt` returned. Rejects if the data or the additional data were changed. */
  decrypt(sealed: string, key: string, additionalData: Uint8Array): Promise<Uint8Array>;
}

export interface EncryptedStorage {
  getItem(name: string): Promise<string | null>;
  setItem(name: string, value: string): Promise<void>;
  removeItem(name: string): Promise<void>;
}

// Names must be valid secure-store keys (letters, digits, ".", "-", "_") so that two names can
// never map to the same key.
const VALID_NAME = /^[A-Za-z0-9._-]{1,200}$/;
const FORMAT = 'v1';

export function createEncryptedStorage(options: {
  keys: KeyStore;
  data: DataStore;
  cipher: Cipher;
  prefix?: string;
  onError?: (error: unknown) => void;
}): EncryptedStorage {
  const { keys, data, cipher, prefix = 'metz.enc', onError = () => {} } = options;
  if (!VALID_NAME.test(prefix)) throw new Error(`Invalid storage prefix: ${prefix}`);

  let queue: Promise<unknown> = Promise.resolve();
  function serial<T>(task: () => Promise<T>): Promise<T> {
    const run = queue.then(task, task);
    queue = run.catch(() => {});
    return run;
  }

  function names(name: string) {
    if (!VALID_NAME.test(name)) throw new Error(`Invalid storage name: ${name}`);
    return {
      key: `${prefix}.${name}.key`,
      value: `${prefix}.${name}`,
      aad: utf8Encode(`${FORMAT}:${prefix}:${name}`),
    };
  }

  async function wipe(n: ReturnType<typeof names>) {
    try {
      data.removeItem(n.value);
    } finally {
      await keys.remove(n.key);
    }
  }

  return {
    getItem(name) {
      return serial(async () => {
        const n = names(name);
        const stored = data.getItem(n.value);
        let key: string | null;
        try {
          key = await keys.get(n.key);
        } catch (error) {
          // The secure store can fail for a moment (for example before the first unlock after a
          // restart). Report it and read nothing, but keep the stored session.
          onError(error);
          return null;
        }
        if (stored === null && key === null) return null;
        try {
          if (stored === null || key === null || !stored.startsWith(`${FORMAT}:`)) {
            throw new Error('incomplete or unknown stored value');
          }
          const plaintext = await cipher.decrypt(stored.slice(FORMAT.length + 1), key, n.aad);
          return utf8Decode(plaintext);
        } catch (error) {
          onError(error);
          try {
            await wipe(n);
          } catch (wipeError) {
            onError(wipeError);
          }
          return null;
        }
      });
    },

    setItem(name, value) {
      return serial(async () => {
        const n = names(name);
        const key = await cipher.newKey();
        const sealed = await cipher.encrypt(utf8Encode(value), key, n.aad);
        // If the app stops between these two writes, the pair no longer matches and the next read
        // treats it as signed out. It can never decrypt to the wrong value.
        await keys.set(n.key, key);
        data.setItem(n.value, `${FORMAT}:${sealed}`);
      });
    },

    removeItem(name) {
      return serial(() => wipe(names(name)));
    },
  };
}
