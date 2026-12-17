import { createCipheriv, createDecipheriv, randomBytes } from 'crypto';

import { createEncryptedStorage, type Cipher, type DataStore, type KeyStore } from '../../src/lib/encrypted-storage';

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

function memoryKeyStore(): KeyStore & { map: Map<string, string>; failReads: boolean } {
  const map = new Map<string, string>();
  const store = {
    map,
    failReads: false,
    async get(name: string) {
      await tick();
      if (store.failReads) throw new Error('keystore unavailable');
      return map.get(name) ?? null;
    },
    async set(name: string, value: string) {
      await tick();
      map.set(name, value);
    },
    async remove(name: string) {
      await tick();
      map.delete(name);
    },
  };
  return store;
}

function memoryDataStore(): DataStore & { map: Map<string, string> } {
  const map = new Map<string, string>();
  return {
    map,
    getItem: (name) => map.get(name) ?? null,
    setItem: (name, value) => void map.set(name, value),
    removeItem: (name) => void map.delete(name),
  };
}

// Random small delays, so concurrent operations really interleave.
const tick = () => new Promise((resolve) => setTimeout(resolve, Math.random() * 3));

function setup(prefix?: string) {
  const keys = memoryKeyStore();
  const data = memoryDataStore();
  const errors: unknown[] = [];
  const storage = createEncryptedStorage({
    keys,
    data,
    cipher: nodeCipher,
    prefix,
    onError: (e) => errors.push(e),
  });
  return { keys, data, errors, storage };
}

const SESSION = JSON.stringify({
  access_token: 'eyJhbGciOiJIUzI1NiJ9.e30.secret-token-value',
  refresh_token: 'refresh-123',
  user: { name: 'נועה כהן 🏃‍♀️', email: 'test@example.com' },
});

describe('encrypted storage', () => {
  test('reads back exactly what was written, including Hebrew and emoji', async () => {
    const { storage } = setup();
    await storage.setItem('sb-auth-token', SESSION);
    expect(await storage.getItem('sb-auth-token')).toBe(SESSION);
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
    expect(data.map.get('metz.enc.sb-auth-token')).toMatch(/^v1:/);
    expect(keys.map.has('metz.enc.sb-auth-token.key')).toBe(true);
  });

  test('uses a new key and a new ciphertext on every write', async () => {
    const { storage, data, keys } = setup();
    await storage.setItem('t', 'same value');
    const key1 = keys.map.get('metz.enc.t.key');
    const sealed1 = data.map.get('metz.enc.t');
    await storage.setItem('t', 'same value');
    expect(keys.map.get('metz.enc.t.key')).not.toBe(key1);
    expect(data.map.get('metz.enc.t')).not.toBe(sealed1);
    expect(await storage.getItem('t')).toBe('same value');
  });

  test('a changed ciphertext reads as nothing and both parts are deleted', async () => {
    const { storage, data, keys, errors } = setup();
    await storage.setItem('t', SESSION);
    const sealed = data.map.get('metz.enc.t')!;
    const bytes = Buffer.from(sealed.slice(3), 'base64');
    bytes[20] ^= 0x01; // flip one bit in the ciphertext
    data.map.set('metz.enc.t', `v1:${bytes.toString('base64')}`);

    expect(await storage.getItem('t')).toBeNull();
    expect(errors).toHaveLength(1);
    expect(data.map.has('metz.enc.t')).toBe(false);
    expect(keys.map.has('metz.enc.t.key')).toBe(false);
  });

  test('a ciphertext copied to another name, with its key, does not decrypt', async () => {
    const { storage, data, keys } = setup();
    await storage.setItem('a', 'value for a');
    data.map.set('metz.enc.b', data.map.get('metz.enc.a')!);
    keys.map.set('metz.enc.b.key', keys.map.get('metz.enc.a.key')!);

    expect(await storage.getItem('b')).toBeNull();
    expect(await storage.getItem('a')).toBe('value for a');
  });

  test('another prefix cannot read the value either', async () => {
    const one = setup('app.one');
    await one.storage.setItem('t', 'secret');
    const two = setup('app.two');
    two.data.map.set('app.two.t', one.data.map.get('app.one.t')!);
    two.keys.map.set('app.two.t.key', one.keys.map.get('app.one.t.key')!);
    expect(await two.storage.getItem('t')).toBeNull();
  });

  test('ciphertext without its key reads as nothing and is deleted', async () => {
    const { storage, data, keys } = setup();
    await storage.setItem('t', SESSION);
    keys.map.clear(); // for example after restoring a backup on a new phone
    expect(await storage.getItem('t')).toBeNull();
    expect(data.map.size).toBe(0);
  });

  test('a key without its ciphertext reads as nothing and is deleted', async () => {
    const { storage, data, keys } = setup();
    await storage.setItem('t', SESSION);
    data.map.clear();
    expect(await storage.getItem('t')).toBeNull();
    expect(keys.map.size).toBe(0);
  });

  test('an unknown format reads as nothing', async () => {
    const { storage, data, keys } = setup();
    await storage.setItem('t', SESSION);
    data.map.set('metz.enc.t', 'plain text session');
    expect(await storage.getItem('t')).toBeNull();
    expect(keys.map.size).toBe(0);
  });

  test('if the key store fails for a moment, it reads nothing but keeps the session', async () => {
    const { storage, data, keys, errors } = setup();
    await storage.setItem('t', SESSION);
    keys.failReads = true;
    expect(await storage.getItem('t')).toBeNull();
    expect(errors).toHaveLength(1);
    expect(data.map.has('metz.enc.t')).toBe(true);
    keys.failReads = false;
    expect(await storage.getItem('t')).toBe(SESSION);
  });

  test('removeItem deletes the ciphertext and the key', async () => {
    const { storage, data, keys } = setup();
    await storage.setItem('t', SESSION);
    await storage.removeItem('t');
    expect(data.map.size).toBe(0);
    expect(keys.map.size).toBe(0);
    expect(await storage.getItem('t')).toBeNull();
  });

  test('writes at the same time never leave a key and ciphertext that do not match', async () => {
    const { storage, errors } = setup();
    const values = Array.from({ length: 40 }, (_, i) => `session ${i}`);
    await Promise.all(values.map((v) => storage.setItem('t', v)));
    expect(await storage.getItem('t')).toBe(values[values.length - 1]);
    expect(errors).toHaveLength(0);
  });

  test('reads and writes at the same time always see a whole value', async () => {
    const { storage, errors } = setup();
    await storage.setItem('t', 'start');
    const ops: Promise<unknown>[] = [];
    const seen: (string | null)[] = [];
    for (let i = 0; i < 30; i++) {
      ops.push(storage.setItem('t', `v${i}`));
      ops.push(storage.getItem('t').then((v) => void seen.push(v)));
    }
    await Promise.all(ops);
    for (const v of seen) expect(v === 'start' || /^v\d+$/.test(v ?? '')).toBe(true);
    expect(errors).toHaveLength(0);
  });

  test('rejects names that could collide, without throwing synchronously', async () => {
    const { storage } = setup();
    const result = storage.getItem('bad/name');
    await expect(result).rejects.toThrow('Invalid storage name');
    await expect(storage.setItem('', 'x')).rejects.toThrow('Invalid storage name');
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
    const { storage } = setup();
    const big = 'x'.repeat(50_000) + 'סוף';
    await storage.setItem('t', big);
    expect(await storage.getItem('t')).toBe(big);
  });
});
