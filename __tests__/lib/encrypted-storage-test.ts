import { createCipheriv, createDecipheriv, randomBytes } from 'crypto';

import {
  createEncryptedStorage,
  type Cipher,
  type DataStore,
  type KeyStore,
} from '../../src/lib/encrypted-storage';

// Real AES-256-GCM from Node, laid out like expo-crypto's combined format (IV, ciphertext, tag).
const nodeCipher: Cipher = {
  async newKey() {
    return randomBytes(32).toString('base64');
  },
  async encrypt(plaintext, key, aad) {
    const iv = randomBytes(12);
    const c = createCipheriv('aes-256-gcm', Buffer.from(key, 'base64'), iv);
    c.setAAD(aad);
    const body = Buffer.concat([c.update(plaintext), c.final()]);
    return Buffer.concat([iv, body, c.getAuthTag()]).toString('base64');
  },
  async decrypt(sealed, key, aad) {
    const all = Buffer.from(sealed, 'base64');
    const d = createDecipheriv('aes-256-gcm', Buffer.from(key, 'base64'), all.subarray(0, 12));
    d.setAAD(aad);
    d.setAuthTag(all.subarray(all.length - 16));
    return new Uint8Array(Buffer.concat([d.update(all.subarray(12, all.length - 16)), d.final()]));
  },
};

function memoryKeyStore(): KeyStore & {
  map: Map<string, string>;
  failReads: boolean;
  failWrites: boolean;
  failRemoves: string[];
  reads: number;
} {
  const map = new Map<string, string>();
  const store = {
    map,
    failReads: false,
    failWrites: false,
    failRemoves: [] as string[],
    reads: 0,
    async get(name: string) {
      await tick();
      store.reads++;
      if (store.failReads) throw new Error('keystore unavailable');
      return map.get(name) ?? null;
    },
    async set(name: string, value: string) {
      await tick();
      if (store.failWrites) throw new Error('keystore unavailable');
      map.set(name, value);
    },
    async remove(name: string) {
      await tick();
      if (store.failRemoves.includes(name)) throw new Error(`could not remove ${name}`);
      map.delete(name);
    },
  };
  return store;
}

function memoryDataStore(): DataStore & {
  map: Map<string, string>;
  failWrites: boolean;
  failRemoves: boolean;
} {
  const map = new Map<string, string>();
  const store = {
    map,
    failWrites: false,
    failRemoves: false,
    getItem: (name: string) => map.get(name) ?? null,
    setItem: (name: string, value: string) => {
      if (store.failWrites) throw new Error('disk full');
      map.set(name, value);
    },
    removeItem: (name: string) => {
      if (store.failRemoves) throw new Error('disk busy');
      map.delete(name);
    },
  };
  return store;
}

// Random small delays, so concurrent operations really interleave.
const tick = () => new Promise((resolve) => setTimeout(resolve, Math.random() * 3));

function setup(prefix?: string) {
  const keys = memoryKeyStore();
  const data = memoryDataStore();
  const errors: unknown[] = [];
  const open = () =>
    createEncryptedStorage({
      keys,
      data,
      cipher: nodeCipher,
      prefix,
      onError: (e) => errors.push(e),
    });
  // `reopen` is a fresh instance over the same stores: what the app sees after a restart, with
  // nothing remembered in memory.
  return { keys, data, errors, storage: open(), reopen: open };
}

const SESSION = JSON.stringify({
  access_token: 'eyJhbGciOiJIUzI1NiJ9.e30.secret-token-value',
  refresh_token: 'refresh-123',
  user: { name: 'נועה כהן 🏃‍♀️', email: 'test@example.com' },
});

describe('encrypted storage', () => {
  test('reads back exactly what was written, including Hebrew and emoji', async () => {
    const { storage, reopen } = setup();
    await storage.setItem('sb-auth-token', SESSION);
    expect(await storage.getItem('sb-auth-token')).toBe(SESSION);
    expect(await reopen().getItem('sb-auth-token')).toBe(SESSION);
  });

  test('reads nothing when nothing was written', async () => {
    const { storage, errors } = setup();
    expect(await storage.getItem('sb-auth-token')).toBeNull();
    expect(errors).toHaveLength(0);
  });

  test('never stores the value or the key in ordinary storage', async () => {
    const { storage, data, keys } = setup();
    await storage.setItem('sb-auth-token', SESSION);
    const stored = [...data.map.values()].join('\n');
    expect(stored).not.toContain('secret-token-value');
    expect(stored).not.toContain('refresh-123');
    expect(stored).not.toContain('test@example.com');
    for (const key of keys.map.values()) expect(stored).not.toContain(key);
    expect(data.map.get('metz.enc.sb-auth-token')).toMatch(/^v1:a:[A-Za-z0-9+/]+={0,2}$/);
    expect([...keys.map.keys()]).toEqual(['metz.enc.sb-auth-token.key.a']);
  });

  test('uses a new key and a new ciphertext on every write, and removes the old key', async () => {
    const { storage, data, keys, reopen } = setup();
    await storage.setItem('t', 'same value');
    const key1 = keys.map.get('metz.enc.t.key.a');
    const sealed1 = data.map.get('metz.enc.t');
    await storage.setItem('t', 'same value');
    expect([...keys.map.keys()]).toEqual(['metz.enc.t.key.b']);
    expect(keys.map.get('metz.enc.t.key.b')).not.toBe(key1);
    expect(data.map.get('metz.enc.t')).not.toBe(sealed1);
    await storage.setItem('t', 'third');
    expect([...keys.map.keys()]).toEqual(['metz.enc.t.key.a']);
    expect(await reopen().getItem('t')).toBe('third');
  });

  test('a changed ciphertext reads as nothing and every part is deleted', async () => {
    const { storage, data, keys, errors, reopen } = setup();
    await storage.setItem('t', SESSION);
    const [, slot, sealed] = data.map.get('metz.enc.t')!.split(':');
    const bytes = Buffer.from(sealed, 'base64');
    bytes[20] ^= 0x01; // flip one bit in the ciphertext
    data.map.set('metz.enc.t', `v1:${slot}:${bytes.toString('base64')}`);

    expect(await reopen().getItem('t')).toBeNull();
    expect(errors).toHaveLength(1);
    expect(data.map.size).toBe(0);
    expect(keys.map.size).toBe(0);
  });

  test('a ciphertext pointed at the other key slot does not decrypt', async () => {
    const { storage, data, keys, reopen } = setup();
    await storage.setItem('t', SESSION);
    keys.map.set('metz.enc.t.key.b', keys.map.get('metz.enc.t.key.a')!);
    data.map.set('metz.enc.t', data.map.get('metz.enc.t')!.replace(/^v1:a:/, 'v1:b:'));
    expect(await reopen().getItem('t')).toBeNull();
  });

  test('a ciphertext copied to another name, with its key, does not decrypt', async () => {
    const { storage, data, keys, reopen } = setup();
    await storage.setItem('a', 'value for a');
    data.map.set('metz.enc.b', data.map.get('metz.enc.a')!);
    keys.map.set('metz.enc.b.key.a', keys.map.get('metz.enc.a.key.a')!);

    const restarted = reopen();
    expect(await restarted.getItem('b')).toBeNull();
    expect(await restarted.getItem('a')).toBe('value for a');
  });

  test('another prefix cannot read the value either', async () => {
    const one = setup('app.one');
    await one.storage.setItem('t', 'secret');
    const two = setup('app.two');
    two.data.map.set('app.two.t', one.data.map.get('app.one.t')!);
    two.keys.map.set('app.two.t.key.a', one.keys.map.get('app.one.t.key.a')!);
    expect(await two.storage.getItem('t')).toBeNull();
  });

  test('ciphertext without its key reads as nothing and is deleted', async () => {
    const { storage, data, keys, reopen } = setup();
    await storage.setItem('t', SESSION);
    keys.map.clear(); // for example after restoring a backup on a new phone
    expect(await reopen().getItem('t')).toBeNull();
    expect(data.map.size).toBe(0);
  });

  test('a key without its ciphertext reads as nothing, and the next write still works', async () => {
    const { storage, data, reopen } = setup();
    await storage.setItem('t', SESSION);
    data.map.clear(); // for example after reinstalling on iOS, where the Keychain survives
    const restarted = reopen();
    expect(await restarted.getItem('t')).toBeNull();
    await restarted.setItem('t', 'new session');
    expect(await reopen().getItem('t')).toBe('new session');
  });

  test('an unknown format reads as nothing, every part is deleted, and no key is read', async () => {
    for (const bad of [
      'plain text session',
      'v1:c:AAAA',
      'v1:a:not base64!',
      'v2:a:AAAA',
      'v1:a:',
    ]) {
      const { storage, data, keys, reopen } = setup();
      await storage.setItem('t', SESSION);
      data.map.set('metz.enc.t', bad);
      expect(await reopen().getItem('t')).toBeNull();
      expect(data.map.size).toBe(0);
      expect(keys.map.size).toBe(0);
      // Malformed data never decides which secure-store entry gets read.
      expect(keys.reads).toBe(0);
    }
  });

  test('if the key store fails for a moment, it reads nothing but keeps the session', async () => {
    const { storage, data, keys, errors, reopen } = setup();
    await storage.setItem('t', SESSION);
    const restarted = reopen();
    keys.failReads = true;
    expect(await restarted.getItem('t')).toBeNull();
    expect(errors).toHaveLength(1);
    expect(data.map.has('metz.enc.t')).toBe(true);
    keys.failReads = false;
    expect(await restarted.getItem('t')).toBe(SESSION);
  });

  test('once read or written, the value no longer depends on the key store', async () => {
    const { storage, keys, reopen } = setup();
    await storage.setItem('t', SESSION);
    keys.failReads = true;
    expect(await storage.getItem('t')).toBe(SESSION);
    expect(keys.reads).toBe(0);

    keys.failReads = false;
    const restarted = reopen();
    expect(await restarted.getItem('t')).toBe(SESSION);
    keys.failReads = true;
    expect(await restarted.getItem('t')).toBe(SESSION);
    expect(keys.reads).toBe(1);
  });

  test('if saving the new key fails, the previous value is still there', async () => {
    const { storage, keys, reopen } = setup();
    await storage.setItem('t', 'old session');
    keys.failWrites = true;
    await expect(storage.setItem('t', 'new session')).rejects.toThrow('keystore unavailable');
    keys.failWrites = false;
    expect(await storage.getItem('t')).toBe('old session');
    expect(await reopen().getItem('t')).toBe('old session');
  });

  test('if saving the ciphertext fails after the new key, the previous value is still there', async () => {
    const { storage, data, reopen } = setup();
    await storage.setItem('t', 'old session');
    data.failWrites = true;
    await expect(storage.setItem('t', 'new session')).rejects.toThrow('disk full');
    data.failWrites = false;
    expect(await storage.getItem('t')).toBe('old session');
    expect(await reopen().getItem('t')).toBe('old session');
    // And the half-written slot is simply reused by the next write.
    await storage.setItem('t', 'newer session');
    expect(await reopen().getItem('t')).toBe('newer session');
  });

  test('if the app stops before the old key is removed, both old and new still read correctly', async () => {
    const { storage, keys, reopen } = setup();
    await storage.setItem('t', 'old session');
    const oldKey = keys.map.get('metz.enc.t.key.a')!;
    await storage.setItem('t', 'new session');
    keys.map.set('metz.enc.t.key.a', oldKey); // as if the removal never happened
    expect(await reopen().getItem('t')).toBe('new session');
    await reopen().setItem('t', 'newest');
    expect(await reopen().getItem('t')).toBe('newest');
  });

  test('removeItem deletes the ciphertext and every key', async () => {
    const { storage, data, keys, reopen } = setup();
    await storage.setItem('t', SESSION);
    keys.map.set('metz.enc.t.key.b', 'leftover');
    await storage.removeItem('t');
    expect(data.map.size).toBe(0);
    expect(keys.map.size).toBe(0);
    expect(await storage.getItem('t')).toBeNull();
    expect(await reopen().getItem('t')).toBeNull();
  });

  test('writes at the same time never leave a key and ciphertext that do not match', async () => {
    const { storage, errors, keys, reopen } = setup();
    const values = Array.from({ length: 40 }, (_, i) => `session ${i}`);
    await Promise.all(values.map((v) => storage.setItem('t', v)));
    expect(await storage.getItem('t')).toBe(values[values.length - 1]);
    expect(await reopen().getItem('t')).toBe(values[values.length - 1]);
    expect(keys.map.size).toBe(1);
    expect(errors).toHaveLength(0);
  });

  test('a read queued after a write returns exactly that write', async () => {
    const { storage, errors } = setup();
    await storage.setItem('t', 'start');
    const writes: Promise<void>[] = [];
    const reads: Promise<string | null>[] = [];
    const values = Array.from({ length: 30 }, (_, i) => `v${i}`);
    for (const value of values) {
      writes.push(storage.setItem('t', value));
      reads.push(storage.getItem('t'));
    }
    await Promise.all(writes);
    expect(await Promise.all(reads)).toEqual(values);
    expect(errors).toHaveLength(0);
  });

  test('removeItem removes every part it can when one part fails, then reports the failure', async () => {
    const { storage, data, keys, reopen } = setup();
    await storage.setItem('t', SESSION);
    keys.map.set('metz.enc.t.key.b', 'leftover');
    data.failRemoves = true;
    await expect(storage.removeItem('t')).rejects.toThrow('disk busy');
    expect(keys.map.size).toBe(0); // both keys still removed
    data.failRemoves = false;
    expect(await reopen().getItem('t')).toBeNull(); // the ciphertext left behind is unreadable

    await storage.setItem('t', SESSION);
    keys.map.set('metz.enc.t.key.b', 'leftover');
    keys.failRemoves = ['metz.enc.t.key.a'];
    await expect(storage.removeItem('t')).rejects.toThrow('could not remove');
    expect(data.map.size).toBe(0); // the ciphertext and the other key still removed
    expect([...keys.map.keys()]).toEqual(['metz.enc.t.key.a']);
  });

  test('if removing the old key fails, the write still succeeds', async () => {
    const { storage, keys, errors, reopen } = setup();
    await storage.setItem('t', 'old session');
    keys.failRemoves = ['metz.enc.t.key.a'];
    await storage.setItem('t', 'new session');
    expect(errors).toHaveLength(1);
    expect(await reopen().getItem('t')).toBe('new session');
    keys.failRemoves = [];
    await storage.setItem('t', 'newer session'); // reuses slot a, replacing the leftover key
    expect(await reopen().getItem('t')).toBe('newer session');
    expect(keys.map.size).toBe(1);
  });

  test('rejects names that could collide, without throwing synchronously', async () => {
    const { storage } = setup();
    const result = storage.getItem('bad/name');
    await expect(result).rejects.toThrow('Invalid storage name');
    await expect(storage.setItem('', 'x')).rejects.toThrow('Invalid storage name');
    await expect(storage.removeItem('a b')).rejects.toThrow('Invalid storage name');
    // The queue keeps working after a rejected call.
    await storage.setItem('ok', 'fine');
    expect(await storage.getItem('ok')).toBe('fine');
  });

  test('rejects an invalid prefix', () => {
    expect(() =>
      createEncryptedStorage({
        keys: memoryKeyStore(),
        data: memoryDataStore(),
        cipher: nodeCipher,
        prefix: 'bad prefix',
      }),
    ).toThrow('Invalid storage prefix');
  });

  test('stores large values (a session is usually 2-4 KB)', async () => {
    const { storage, reopen } = setup();
    const big = 'x'.repeat(50_000) + 'סוף';
    await storage.setItem('t', big);
    expect(await reopen().getItem('t')).toBe(big);
  });
});
