import { createHash } from 'node:crypto';

import { makeNonce } from '../../../src/features/account/api';

// Expo's crypto module, done with Node's, so the hash can be checked.
jest.mock('expo-crypto', () => ({
  CryptoDigestAlgorithm: { SHA256: 'SHA-256' },
  CryptoEncoding: { HEX: 'hex' },
  getRandomBytes: (count: number) => new Uint8Array(require('node:crypto').randomBytes(count)),
  digestStringAsync: jest.fn(
    async (algorithm: string, text: string, options: { encoding: string }) =>
      algorithm === 'SHA-256' && options.encoding === 'hex'
        ? require('node:crypto').createHash('sha256').update(text).digest('hex')
        : 'wrong algorithm or encoding',
  ),
}));

test('a nonce is 32 random bytes as hex, and the SHA-256 of that text as hex (what Supabase checks)', async () => {
  const { raw, hashed } = await makeNonce();
  expect(raw).toMatch(/^[0-9a-f]{64}$/);
  expect(hashed).toBe(createHash('sha256').update(raw).digest('hex'));
});

test('every nonce is new', async () => {
  const made = await Promise.all(Array.from({ length: 20 }, makeNonce));
  expect(new Set(made.map((n) => n.raw)).size).toBe(20);
});
