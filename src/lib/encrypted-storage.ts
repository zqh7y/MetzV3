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
 * - Each name has two key slots, and a write always goes to the slot the stored value does not
 *   use: new key first, then the ciphertext that points at it, then the old key is removed. If the
 *   app stops part-way, the stored value still points at its own, untouched key.
 * - Stored data that is incomplete, changed or in an unknown format is deleted and read as
 *   "nothing stored", which for a session means "signed out". It never throws at the caller over
 *   bad stored data.
 * - If the secure store fails for a moment, the read returns nothing but the stored value is kept,
 *   so the next read can succeed.
 * - The last value read or written is kept in memory and served from there, so a session in use
 *   does not depend on the secure store answering every time. One storage instance must own its
 *   prefix: writes made around it are not seen until the app restarts.
 * - Operations run one at a time, so two writes can't interleave.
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

// Names must be valid secure-store keys (letters, digits, ".", "-", "_"). Every key name ends in
// ".key.a" or ".key.b", so two different names can never share a key.
const VALID_NAME = /^[A-Za-z0-9._-]{1,200}$/;
const FORMAT = 'v1';
const SLOTS = ['a', 'b'] as const;
type Slot = (typeof SLOTS)[number];
// "v1:<slot>:<base64 of IV, ciphertext and tag>"
const STORED = /^v1:([ab]):([A-Za-z0-9+/]+={0,2})$/;

export function createEncryptedStorage(options: {
  keys: KeyStore;
  data: DataStore;
  cipher: Cipher;
  prefix?: string;
  onError?: (error: unknown) => void;
}): EncryptedStorage {
  const { keys, data, cipher, prefix = 'metz.enc', onError = () => {} } = options;
  if (!VALID_NAME.test(prefix)) throw new Error(`Invalid storage prefix: ${prefix}`);

  // What storage holds for each name, as far as this instance knows: a value, or null for nothing.
  const cache = new Map<string, string | null>();

  let queue: Promise<unknown> = Promise.resolve();
  function serial<T>(task: () => Promise<T>): Promise<T> {
    const run = queue.then(task, task);
    queue = run.catch(() => {});
    return run;
  }

  function names(name: string) {
    if (!VALID_NAME.test(name)) throw new Error(`Invalid storage name: ${name}`);
    return {
      value: `${prefix}.${name}`,
      key: (slot: Slot) => `${prefix}.${name}.key.${slot}`,
      aad: (slot: Slot) => utf8Encode(`${FORMAT}:${prefix}:${name}:${slot}`),
    };
  }

  function parse(stored: string | null): { slot: Slot; sealed: string } | null {
    const match = stored === null ? null : STORED.exec(stored);
    return match ? { slot: match[1] as Slot, sealed: match[2] } : null;
  }

  // Deletes the ciphertext and both keys. Tries every part even if one fails, then reports the
  // first failure.
  async function wipe(n: ReturnType<typeof names>) {
    const failures: unknown[] = [];
    try {
      data.removeItem(n.value);
    } catch (error) {
      failures.push(error);
    }
    for (const slot of SLOTS) {
      try {
        await keys.remove(n.key(slot));
      } catch (error) {
        failures.push(error);
      }
    }
    if (failures.length > 0) throw failures[0];
  }

  async function read(name: string): Promise<string | null> {
    const n = names(name);
    const stored = data.getItem(n.value);
    if (stored === null) return null;

    const parsed = parse(stored);
    let key: string | null = null;
    if (parsed) {
      try {
        key = await keys.get(n.key(parsed.slot));
      } catch (error) {
        // The secure store can fail for a moment (for example before the first unlock after a
        // restart). Report it and read nothing, but keep what is stored and don't remember the miss.
        onError(error);
        throw new TransientReadError();
      }
    }
    try {
      if (!parsed || key === null) throw new Error('incomplete or unknown stored value');
      return utf8Decode(await cipher.decrypt(parsed.sealed, key, n.aad(parsed.slot)));
    } catch (error) {
      onError(error);
      try {
        await wipe(n);
      } catch (wipeError) {
        onError(wipeError);
      }
      return null;
    }
  }

  return {
    getItem(name) {
      return serial(async () => {
        names(name); // validates
        if (cache.has(name)) return cache.get(name)!;
        try {
          const value = await read(name);
          cache.set(name, value);
          return value;
        } catch (error) {
          if (error instanceof TransientReadError) return null;
          throw error;
        }
      });
    },

    setItem(name, value) {
      return serial(async () => {
        const n = names(name);
        cache.delete(name); // until the write is known to have finished
        const previous = parse(data.getItem(n.value));
        const slot: Slot = previous?.slot === 'a' ? 'b' : 'a';
        const key = await cipher.newKey();
        const sealed = await cipher.encrypt(utf8Encode(value), key, n.aad(slot));

        await keys.set(n.key(slot), key);
        data.setItem(n.value, `${FORMAT}:${slot}:${sealed}`);
        cache.set(name, value);

        if (previous) {
          try {
            await keys.remove(n.key(previous.slot));
          } catch (error) {
            // A leftover old key decrypts nothing that is still stored, and the next write
            // replaces it.
            onError(error);
          }
        }
      });
    },

    removeItem(name) {
      return serial(async () => {
        const n = names(name);
        cache.delete(name);
        await wipe(n);
        cache.set(name, null);
      });
    },
  };
}

class TransientReadError extends Error {}
