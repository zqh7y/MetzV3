import type { SupabaseClient } from '@supabase/supabase-js';

import { createAccountApi, googleIdIn, reasonFor } from '../../../src/features/account/api';
import type { Google, GoogleToken } from '../../../src/features/account/google-types';
import { TERMS_VERSION } from '../../../src/features/account/rules';

// An answer, or an Error the call throws (as the phone's secure storage can).
type Call = { error: unknown; data?: unknown } | Error;

function fakeClient(
  answers: Record<string, Call | Call[]> = {},
  options: Parameters<typeof createAccountApi>[1] = {},
) {
  const calls: { name: string; args: unknown[] }[] = [];
  const answer = (name: string, ...args: unknown[]) => {
    calls.push({ name, args });
    const value = answers[name];
    const next = Array.isArray(value) ? value.shift() : value;
    if (next instanceof Error) return Promise.reject(next);
    return Promise.resolve(next ?? { error: null, data: null });
  };
  const query = {
    select: (...args: unknown[]) => ({
      eq: (...eqArgs: unknown[]) => ({
        maybeSingle: () => answer('select', ...args, ...eqArgs),
      }),
    }),
    update: (...args: unknown[]) => ({
      eq: (...eqArgs: unknown[]) => ({
        select: (...selectArgs: unknown[]) => answer('update', ...args, ...eqArgs, ...selectArgs),
      }),
    }),
  };
  const client = {
    auth: {
      signInWithOtp: (a: unknown) => answer('signInWithOtp', a),
      verifyOtp: (a: unknown) => answer('verifyOtp', a),
      signInWithPassword: (a: unknown) => answer('signInWithPassword', a),
      resetPasswordForEmail: (...a: unknown[]) => answer('resetPasswordForEmail', ...a),
      updateUser: (a: unknown) => answer('updateUser', a),
      signOut: (a?: unknown) => answer('signOut', a),
      getSession: () => answer('getSession'),
      getUser: () => answer('getUser'),
      signInWithIdToken: (a: unknown) => answer('signInWithIdToken', a),
      refreshSession: () => answer('refreshSession'),
    },
    rpc: (...a: unknown[]) => answer('rpc', ...a),
    from: (table: string) => {
      calls.push({ name: 'from', args: [table] });
      return query;
    },
  };
  return { api: createAccountApi(client as unknown as SupabaseClient, options), calls };
}

const names = (calls: { name: string }[]) => calls.map((c) => c.name);
const done = { ok: true, value: undefined };
// What setPassword does after a code: set the password, sign in with it, end every other session.
const setsPassword = (password: string) => [
  { name: 'updateUser', args: [{ password }] },
  { name: 'signInWithPassword', args: [{ email: 'a@b.co', password }] },
  { name: 'signOut', args: [{ scope: 'others' }] },
];

describe('reasonFor', () => {
  test('maps Supabase Auth errors', () => {
    expect(reasonFor({ code: 'invalid_credentials' })).toBe('wrong-email-or-password');
    expect(reasonFor({ code: 'email_not_confirmed' })).toBe('email-not-confirmed');
    expect(reasonFor({ code: 'otp_expired' })).toBe('wrong-or-expired-code');
    expect(reasonFor({ code: 'over_email_send_rate_limit' })).toBe('too-many-tries');
    expect(reasonFor({ status: 429 })).toBe('too-many-tries');
    expect(reasonFor({ name: 'AuthRetryableFetchError' })).toBe('offline');
    expect(reasonFor({ message: 'TypeError: Network request failed' })).toBe('offline');
  });

  test('maps the database refusals by their hint', () => {
    expect(reasonFor({ code: '23514', hint: 'terms' })).toBe('terms-out-of-date');
    expect(reasonFor({ code: '23514', hint: 'birth_date' })).toBe('impossible-birth-date');
    expect(reasonFor({ code: '23514' })).toBe('invalid-name');
    expect(reasonFor({ code: '23505' })).toBe('account-exists');
    expect(reasonFor({ code: '42501', hint: 'reauthenticate' })).toBe('confirm-password-first');
    expect(reasonFor({ code: '42501' })).toBe('signed-out');
    expect(reasonFor({ code: 'something_new' })).toBe('unknown');
  });
});

test('sign-up starts with a code to the email alone: no password, never the date of birth', async () => {
  const { api, calls } = fakeClient();
  expect(await api.sendSignUpCode('a@b.co')).toEqual(done);
  expect(calls).toEqual([
    { name: 'signInWithOtp', args: [{ email: 'a@b.co', options: { shouldCreateUser: true } }] },
  ]);
});

test('the email code is checked as a sign-up code, the reset code as a recovery code', async () => {
  const { api, calls } = fakeClient();
  await api.confirmEmail('a@b.co', '12345678', 'abcdefgh12');
  await api.confirmPasswordReset('a@b.co', '87654321', 'abcdefgh34');
  expect(calls.filter((c) => c.name === 'verifyOtp').map((c) => c.args[0])).toEqual([
    { email: 'a@b.co', token: '12345678', type: 'email' },
    { email: 'a@b.co', token: '87654321', type: 'recovery' },
  ]);
});

describe('confirmEmail sets the password chosen at sign-up, and keeps only a password session', () => {
  test('after the code works', async () => {
    const { api, calls } = fakeClient();
    expect(await api.confirmEmail('a@b.co', '12345678', 'abcdefgh12')).toEqual(done);
    expect(calls).toEqual([
      { name: 'verifyOtp', args: [{ email: 'a@b.co', token: '12345678', type: 'email' }] },
      ...setsPassword('abcdefgh12'),
    ]);
  });

  test('already the same password is fine', async () => {
    const { api } = fakeClient({ updateUser: { error: { code: 'same_password' } } });
    expect(await api.confirmEmail('a@b.co', '12345678', 'abcdefgh12')).toEqual({
      ok: true,
      value: undefined,
    });
  });

  test('a password that couldn’t be set is a failure, with no sign-in, and the code’s session is forgotten here', async () => {
    const { api, calls } = fakeClient({
      updateUser: { error: { name: 'AuthRetryableFetchError' } },
    });
    expect(await api.confirmEmail('a@b.co', '12345678', 'abcdefgh12')).toEqual({
      ok: false,
      error: 'offline',
    });
    expect(calls.slice(1)).toEqual([
      { name: 'updateUser', args: [{ password: 'abcdefgh12' }] },
      { name: 'signOut', args: [{ scope: 'local' }] },
    ]);
  });

  test('a failed sign-in with the new password is a failure, and the code’s session is forgotten here', async () => {
    const { api, calls } = fakeClient({
      signInWithPassword: { error: { name: 'AuthRetryableFetchError' } },
    });
    expect(await api.confirmEmail('a@b.co', '12345678', 'abcdefgh12')).toEqual({
      ok: false,
      error: 'offline',
    });
    expect(names(calls)).toEqual(['verifyOtp', 'updateUser', 'signInWithPassword', 'signOut']);
    expect(calls[3]).toEqual({ name: 'signOut', args: [{ scope: 'local' }] });
  });

  test('setting the password again (already set) finishes', async () => {
    const { api, calls } = fakeClient({ updateUser: { error: { code: 'same_password' } } });
    expect(await api.setPassword('a@b.co', 'abcdefgh12')).toEqual(done);
    expect(calls).toEqual(setsPassword('abcdefgh12'));
  });

  test('ending the other sessions is best effort: the phone already holds the password one', async () => {
    const { api } = fakeClient({ signOut: { error: { name: 'AuthRetryableFetchError' } } });
    expect(await api.confirmEmail('a@b.co', '12345678', 'abcdefgh12')).toEqual(done);
  });

  test('a wrong code sets nothing', async () => {
    const { api, calls } = fakeClient({ verifyOtp: { error: { code: 'otp_expired' } } });
    expect(await api.confirmEmail('a@b.co', '12345678', 'abcdefgh12')).toEqual({
      ok: false,
      error: 'wrong-or-expired-code',
    });
    expect(names(calls)).toEqual(['verifyOtp']);
  });
});

describe('confirmPasswordReset sets the new password, and keeps only a password session', () => {
  test('after the code works', async () => {
    const { api, calls } = fakeClient();
    expect(await api.confirmPasswordReset('a@b.co', '87654321', 'abcdefgh34')).toEqual(done);
    expect(calls).toEqual([
      { name: 'verifyOtp', args: [{ email: 'a@b.co', token: '87654321', type: 'recovery' }] },
      ...setsPassword('abcdefgh34'),
    ]);
  });

  test('a new password the server refuses: the used code’s session is forgotten here', async () => {
    const { api, calls } = fakeClient({ updateUser: { error: { code: 'weak_password' } } });
    expect(await api.confirmPasswordReset('a@b.co', '87654321', 'abcdefgh34')).toEqual({
      ok: false,
      error: 'weak-password',
    });
    expect(names(calls)).toEqual(['verifyOtp', 'updateUser', 'signOut']);
    expect(calls[2]).toEqual({ name: 'signOut', args: [{ scope: 'local' }] });
  });

  test('a wrong code sets nothing', async () => {
    const { api, calls } = fakeClient({ verifyOtp: { error: { code: 'otp_expired' } } });
    expect(await api.confirmPasswordReset('a@b.co', '87654321', 'abcdefgh34')).toEqual({
      ok: false,
      error: 'wrong-or-expired-code',
    });
    expect(names(calls)).toEqual(['verifyOtp']);
  });
});

describe('createAccount', () => {
  const session = (email: string) => ({
    error: null,
    data: { session: { user: { id: 'u1', email, identities: [] } } },
  });

  test('for an email: only while the session is still that email’s', async () => {
    const same = fakeClient({
      getSession: session('a@b.co'),
      rpc: { error: null, data: 'created' },
    });
    expect(await same.api.createAccount('2000-01-01', 'Artem', 'A@B.co')).toEqual(done);
    expect(names(same.calls)).toEqual(['getSession', 'rpc']);

    // Another tab signed someone else in: nothing is sent.
    const other = fakeClient({ getSession: session('c@d.co') });
    expect(await other.api.createAccount('2000-01-01', 'Artem', 'a@b.co')).toEqual({
      ok: false,
      error: 'signed-out',
    });
    expect(names(other.calls)).toEqual(['getSession']);

    // Nobody signed in, or the session can't be read.
    for (const answer of [
      { error: null, data: { session: null } },
      new Error('storage'),
      session(''),
    ]) {
      const none = fakeClient({ getSession: answer });
      expect(await none.api.createAccount('2000-01-01', 'Artem', 'a@b.co')).toEqual({
        ok: false,
        error: 'signed-out',
      });
      expect(names(none.calls)).toEqual(['getSession']);
    }
    const blank = fakeClient({ getSession: session('') });
    expect(await blank.api.createAccount('2000-01-01', 'Artem', '')).toEqual({
      ok: false,
      error: 'signed-out',
    });
  });

  test('a screen must say which email the account is for', async () => {
    const { api, calls } = fakeClient({
      getSession: session('a@b.co'),
      rpc: { error: null, data: 'created' },
    });
    // @ts-expect-error -- the email is required: the typecheck fails if it ever becomes optional.
    const result = await api.createAccount('2000-01-01', 'Artem');
    // And without one, nothing is sent.
    expect(result).toEqual({ ok: false, error: 'signed-out' });
    expect(names(calls)).toEqual(['getSession']);
  });

  test('sends the current terms version', async () => {
    const { api, calls } = fakeClient({
      getSession: session('a@b.co'),
      rpc: { error: null, data: 'created' },
    });
    expect(await api.createAccount('2000-01-01', 'Artem', 'a@b.co')).toEqual({
      ok: true,
      value: undefined,
    });
    expect(calls).toEqual([
      { name: 'getSession', args: [] },
      {
        name: 'rpc',
        args: [
          'create_my_account',
          { birth_date: '2000-01-01', terms_version: TERMS_VERSION, display_name: 'Artem' },
        ],
      },
    ]);
  });

  test('under 16: refused, and the session is forgotten on this phone', async () => {
    const { api, calls } = fakeClient({
      getSession: session('a@b.co'),
      rpc: { error: null, data: 'too_young' },
    });
    expect(await api.createAccount('2015-01-01', 'Artem', 'a@b.co')).toEqual({
      ok: false,
      error: 'too-young',
    });
    expect(calls[2]).toEqual({ name: 'signOut', args: [{ scope: 'local' }] });
  });

  test('a refusal keeps the session', async () => {
    const { api, calls } = fakeClient({
      getSession: session('a@b.co'),
      rpc: { error: { code: '23514', hint: 'terms' } },
    });
    expect(await api.createAccount('2000-01-01', 'Artem', 'a@b.co')).toEqual({
      ok: false,
      error: 'terms-out-of-date',
    });
    expect(names(calls)).toEqual(['getSession', 'rpc']);
  });

  test('an answer it doesn’t know is not a success', async () => {
    const { api } = fakeClient({ getSession: session('a@b.co'), rpc: { error: null, data: null } });
    expect(await api.createAccount('2000-01-01', 'Artem', 'a@b.co')).toEqual({
      ok: false,
      error: 'unknown',
    });
  });
});

test('loading the account: a row, or none yet', async () => {
  const row = {
    display_name: 'Artem',
    terms_version: '2026-12-17',
    created_at: '2026-12-17T10:00:00Z',
    interests: null,
  };
  const { api, calls } = fakeClient({
    select: [
      { error: null, data: row },
      { error: null, data: null },
    ],
  });
  expect(await api.loadAccount('user-1')).toEqual({
    ok: true,
    value: {
      displayName: 'Artem',
      termsVersion: '2026-12-17',
      createdAt: '2026-12-17T10:00:00Z',
      interests: null,
    },
  });
  expect(await api.loadAccount('user-1')).toEqual({ ok: true, value: null });
  // Only the person's own row, whatever else row level security lets them read in later phases.
  expect(calls[1]).toEqual({
    name: 'select',
    args: ['display_name, terms_version, created_at, interests', 'id', 'user-1'],
  });
});

test('loading the account keeps only the interests this app knows, in the list order', async () => {
  const row = (interests: unknown) => ({
    display_name: 'A',
    terms_version: '2026-12-18',
    created_at: '2026-12-18T10:00:00Z',
    interests,
  });
  const { api } = fakeClient({
    select: [
      { error: null, data: row(['sport', 'food', 'a-newer-one', 'food']) },
      { error: null, data: row([]) },
    ],
  });
  const first = await api.loadAccount('user-1');
  expect(first.ok && first.value?.interests).toEqual(['food', 'sport']);
  // Asked and skipped stays an empty list: the main screen doesn't ask again.
  const second = await api.loadAccount('user-1');
  expect(second.ok && second.value?.interests).toEqual([]);
});

test('saving interests calls set_my_interests with the list', async () => {
  const { api, calls } = fakeClient({
    rpc: [{ error: null, data: null }, { error: { code: '23514', hint: 'interests' } }],
  });
  expect(await api.setInterests(['food', 'beach'])).toEqual(done);
  expect(calls).toEqual([
    { name: 'rpc', args: ['set_my_interests', { interests: ['food', 'beach'] }] },
  ]);
  expect(await api.setInterests([])).toEqual({ ok: false, error: 'invalid-interests' });
});

test('a refused interest and an ended session have their own reasons', () => {
  expect(reasonFor({ code: '23514', hint: 'interests' })).toBe('invalid-interests');
  expect(reasonFor({ code: '42501', hint: 'signed_out' })).toBe('signed-out');
});

test('renaming filters on the account id, and checks a row changed', async () => {
  const { api, calls } = fakeClient({ update: { error: null, data: [{ id: 'user-1' }] } });
  expect(await api.renameAccount('user-1', 'New name')).toEqual(done);
  expect(calls).toEqual([
    { name: 'from', args: ['accounts'] },
    { name: 'update', args: [{ display_name: 'New name' }, 'id', 'user-1', 'id'] },
  ]);
});

test('renaming that changes no row means the session has ended', async () => {
  const { api } = fakeClient({ update: { error: null, data: [] } });
  expect(await api.renameAccount('user-1', 'New name')).toEqual({ ok: false, error: 'signed-out' });
});

describe('deleteAccount', () => {
  const session = { error: null, data: { session: { user: { email: 'a@b.co' } } } };

  test('checks the password, deletes, then forgets the session on this phone', async () => {
    const { api, calls } = fakeClient({ getSession: session });
    expect(await api.deleteAccount('abcdefgh12')).toEqual({ ok: true, value: undefined });
    expect(names(calls)).toEqual(['getSession', 'signInWithPassword', 'rpc', 'signOut']);
    expect(calls[1].args[0]).toEqual({ email: 'a@b.co', password: 'abcdefgh12' });
    expect(calls[2].args).toEqual(['delete_my_account']);
    expect(calls[3].args[0]).toEqual({ scope: 'local' });
  });

  test('a wrong password deletes nothing', async () => {
    const { api, calls } = fakeClient({
      getSession: session,
      signInWithPassword: { error: { code: 'invalid_credentials' } },
    });
    expect(await api.deleteAccount('wrong')).toEqual({
      ok: false,
      error: 'wrong-email-or-password',
    });
    expect(names(calls)).toEqual(['getSession', 'signInWithPassword']);
  });

  test('a refusal from the database keeps the session', async () => {
    const { api, calls } = fakeClient({
      getSession: session,
      rpc: { error: { code: '42501', hint: 'reauthenticate' } },
    });
    expect(await api.deleteAccount('abcdefgh12')).toEqual({
      ok: false,
      error: 'confirm-password-first',
    });
    expect(names(calls)).not.toContain('signOut');
  });

  test('deleted, even if the phone can’t forget the session', async () => {
    const { api } = fakeClient({ getSession: session, signOut: new Error('Keystore unavailable') });
    expect(await api.deleteAccount('abcdefgh12')).toEqual({ ok: true, value: undefined });
  });

  test('signed out: nothing to delete', async () => {
    const { api, calls } = fakeClient({ getSession: { error: null, data: { session: null } } });
    expect(await api.deleteAccount('abcdefgh12')).toEqual({ ok: false, error: 'signed-out' });
    expect(names(calls)).toEqual(['getSession']);
  });
});

test('log out falls back to this phone only when the server can’t be reached', async () => {
  const { api, calls } = fakeClient({ signOut: [{ error: { name: 'AuthRetryableFetchError' } }] });
  expect(await api.signOut()).toEqual({ ok: true, value: undefined });
  expect(calls.map((c) => c.args[0])).toEqual([undefined, { scope: 'local' }]);
});

test('log out never throws; it fails only if the phone can’t forget the session', async () => {
  const { api } = fakeClient({
    signOut: [{ error: { name: 'AuthRetryableFetchError' } }, new Error('Keystore unavailable')],
  });
  expect(await api.signOut()).toEqual({ ok: false, error: 'unknown' });
});

test('a thrown error becomes a reason, never an exception', async () => {
  const { api } = fakeClient();
  const broken = createAccountApi({
    auth: { signInWithPassword: () => Promise.reject(new TypeError('Network request failed')) },
  } as unknown as SupabaseClient);
  expect(await broken.signIn('a@b.co', 'x')).toEqual({ ok: false, error: 'offline' });
  expect(await api.signIn('a@b.co', 'x')).toEqual({ ok: true, value: undefined });
});

test('maps every other code the screens handle', () => {
  const cases: Record<string, string> = {
    weak_password: 'weak-password',
    same_password: 'same-password',
    over_request_rate_limit: 'too-many-tries',
    session_not_found: 'signed-out',
    refresh_token_not_found: 'signed-out',
    reauthentication_needed: 'signed-out',
    current_password_required: 'confirm-password-first',
    '23502': 'invalid-name',
  };
  for (const [code, reason] of Object.entries(cases)) expect(reasonFor({ code })).toBe(reason);
  expect(reasonFor({ message: 'TypeError: Failed to fetch' })).toBe('offline');
});

test('asking for a reset code', async () => {
  const { api, calls } = fakeClient();
  expect(await api.requestPasswordReset('a@b.co')).toEqual(done);
  expect(calls).toEqual([{ name: 'resetPasswordForEmail', args: ['a@b.co'] }]);
});

test('a reset code asked for too soon looks sent: only an email with an account gets that answer', async () => {
  for (const error of [{ status: 429 }, { code: 'over_email_send_rate_limit' }]) {
    const { api } = fakeClient({ resetPasswordForEmail: { error } });
    expect(await api.requestPasswordReset('a@b.co')).toEqual(done);
  }
  const offline = fakeClient({
    resetPasswordForEmail: { error: { name: 'AuthRetryableFetchError' } },
  });
  expect(await offline.api.requestPasswordReset('a@b.co')).toEqual({ ok: false, error: 'offline' });
});

test('log out signs out everywhere, once, when the server answers', async () => {
  const { api, calls } = fakeClient();
  expect(await api.signOut()).toEqual({ ok: true, value: undefined });
  expect(calls).toEqual([{ name: 'signOut', args: [undefined] }]);
});

// ── Google ──────────────────────────────────────────────────────────────────────────────────────

// A Google ID token for a Google account id (its signature is Google's business: Supabase checks it).
const googleToken = (sub: unknown) =>
  [{ alg: 'RS256' }, { sub, aud: 'web-client', nonce: 'hashed-nonce' }, 'signature']
    .map((part) => Buffer.from(JSON.stringify(part)).toString('base64url'))
    .join('.');

function fakeGoogle(
  answer: GoogleToken | (() => Promise<GoogleToken>) = { idToken: googleToken('111') },
) {
  const google: Google & { sheet: jest.Mock; forget: jest.Mock } = {
    sheet: jest.fn(typeof answer === 'function' ? answer : () => Promise.resolve(answer)),
    forget: jest.fn(() => Promise.resolve()),
  };
  return google;
}
const nonce = () => Promise.resolve({ raw: 'raw-nonce', hashed: 'hashed-nonce' });
type FakeIdentity = { provider: string; id: string; identity_data?: Record<string, unknown> };
const googleUser = (
  id = 'u1',
  identities: FakeIdentity[] = [{ provider: 'google', id: '111', identity_data: { sub: '111' } }],
) => ({
  id,
  email: 'a@b.co',
  identities,
});
const sessionFor = (user: unknown) => ({ error: null, data: { session: { user } } });

describe('Google sign-in', () => {
  test('without Google on this phone or build: nothing to tap, nothing sent', async () => {
    const { api, calls } = fakeClient();
    expect(api.hasGoogle).toBe(false);
    expect(await api.signInWithGoogle()).toEqual({ ok: false, error: 'google-unavailable' });
    expect(calls).toEqual([]);
  });

  test('the sheet gets the hashed nonce; Supabase gets the token and the raw nonce, then a fresh session', async () => {
    const google = fakeGoogle();
    const { api, calls } = fakeClient({}, { google, nonce });
    expect(api.hasGoogle).toBe(true);
    expect(await api.signInWithGoogle()).toEqual(done);
    expect(google.sheet).toHaveBeenCalledWith('hashed-nonce');
    expect(calls).toEqual([
      {
        name: 'signInWithIdToken',
        args: [{ provider: 'google', token: googleToken('111'), nonce: 'raw-nonce' }],
      },
      { name: 'refreshSession', args: [] },
    ]);
  });

  test('a new nonce for every sign-in', async () => {
    let n = 0;
    const google = fakeGoogle();
    const { api, calls } = fakeClient(
      {},
      { google, nonce: () => Promise.resolve({ raw: `raw-${++n}`, hashed: `hashed-${n}` }) },
    );
    await api.signInWithGoogle();
    await api.signInWithGoogle();
    expect(google.sheet.mock.calls).toEqual([['hashed-1'], ['hashed-2']]);
    expect(
      calls
        .filter((c) => c.name === 'signInWithIdToken')
        .map((c) => (c.args[0] as { nonce: string }).nonce),
    ).toEqual(['raw-1', 'raw-2']);
  });

  test.each([
    ['cancelled', 'google-cancelled'],
    ['unavailable', 'google-unavailable'],
    ['failed', 'google-failed'],
  ] as const)('a sheet that ends %s sends nothing to Supabase', async (answer, error) => {
    const { api, calls } = fakeClient({}, { google: fakeGoogle(answer), nonce });
    expect(await api.signInWithGoogle()).toEqual({ ok: false, error });
    expect(calls).toEqual([]);
  });

  test('a token with no Google account id in it is not sent', async () => {
    for (const idToken of ['not-a-token', googleToken(''), googleToken(42)]) {
      const { api, calls } = fakeClient({}, { google: fakeGoogle({ idToken }), nonce });
      expect(await api.signInWithGoogle()).toEqual({ ok: false, error: 'google-failed' });
      expect(calls).toEqual([]);
    }
  });

  test('no nonce, no sheet', async () => {
    const google = fakeGoogle();
    const { api, calls } = fakeClient(
      {},
      { google, nonce: () => Promise.reject(new Error('no randomness')) },
    );
    expect(await api.signInWithGoogle()).toEqual({ ok: false, error: 'google-failed' });
    expect(google.sheet).not.toHaveBeenCalled();
    expect(calls).toEqual([]);
  });

  test('refused by Supabase: the reason, no refresh, and Google’s copy forgotten', async () => {
    const google = fakeGoogle();
    const { api, calls } = fakeClient(
      { signInWithIdToken: { error: { status: 429 } } },
      { google, nonce },
    );
    expect(await api.signInWithGoogle()).toEqual({ ok: false, error: 'too-many-tries' });
    expect(names(calls)).toEqual(['signInWithIdToken']);
    expect(google.forget).toHaveBeenCalledWith('111');
  });

  test('a Google account the database won’t add to an existing one: told to log in with the email', async () => {
    const google = fakeGoogle();
    const { api, calls } = fakeClient(
      {
        signInWithIdToken: {
          error: {
            name: 'AuthRetryableFetchError',
            status: 500,
            message: 'Error creating identity',
          },
        },
      },
      { google, nonce },
    );
    expect(await api.signInWithGoogle()).toEqual({
      ok: false,
      error: 'google-email-has-account',
    });
    expect(names(calls)).toEqual(['signInWithIdToken']);
    expect(google.forget).toHaveBeenCalledWith('111');
    // Any other failure of the server is still just a failure.
    const other = fakeClient(
      {
        signInWithIdToken: {
          error: { name: 'AuthRetryableFetchError', status: 500, message: 'Internal Server Error' },
        },
      },
      { google: fakeGoogle(), nonce },
    );
    expect(await other.api.signInWithGoogle()).toEqual({ ok: false, error: 'offline' });
  });

  test('without the fresh session, the first one isn’t kept either: forgotten here, with Google’s copy', async () => {
    const google = fakeGoogle();
    const { api, calls } = fakeClient(
      { refreshSession: { error: { name: 'AuthRetryableFetchError' } } },
      { google, nonce },
    );
    expect(await api.signInWithGoogle()).toEqual({ ok: false, error: 'offline' });
    expect(calls.slice(1)).toEqual([
      { name: 'refreshSession', args: [] },
      { name: 'signOut', args: [{ scope: 'local' }] },
    ]);
    expect(google.forget).toHaveBeenCalledWith('111');
  });

  test('reads the Google account id from a token', () => {
    expect(googleIdIn(googleToken('109876543210'))).toBe('109876543210');
    for (const token of ['', 'a.b', 'a.%%%.c', googleToken(null), googleToken('')]) {
      expect(googleIdIn(token)).toBeNull();
    }
  });
});

describe('an emailed code for an account made with Google', () => {
  const googleOnly = { error: null, data: { user: { identities: [{ provider: 'google' }] } } };

  test('signing up: the code’s session is ended, no password is set, and the person is told to use Google', async () => {
    const { api, calls } = fakeClient({ verifyOtp: googleOnly });
    expect(await api.confirmEmail('a@b.co', '12345678', 'Abcdefgh12345')).toEqual({
      ok: false,
      error: 'google-account',
    });
    expect(calls.slice(1)).toEqual([{ name: 'signOut', args: [{ scope: 'local' }] }]);
  });

  test('resetting the password: the same', async () => {
    const { api, calls } = fakeClient({ verifyOtp: googleOnly });
    expect(await api.confirmPasswordReset('a@b.co', '12345678', 'Abcdefgh12345')).toEqual({
      ok: false,
      error: 'google-account',
    });
    expect(names(calls)).toEqual(['verifyOtp', 'signOut']);
  });

  test('only an email sign-in lets a code set a password, as in the database', async () => {
    const phoneOnly = { error: null, data: { user: { identities: [{ provider: 'phone' }] } } };
    const { api } = fakeClient({ verifyOtp: phoneOnly });
    expect(await api.confirmEmail('a@b.co', '12345678', 'Abcdefgh12345')).toEqual({
      ok: false,
      error: 'google-account',
    });
  });

  test('an account with an email sign-in, linked to Google or not, sets its password', async () => {
    for (const identities of [
      [{ provider: 'email' }],
      [{ provider: 'google' }, { provider: 'email' }],
    ]) {
      const { api, calls } = fakeClient({
        verifyOtp: { error: null, data: { user: { identities } } },
      });
      expect(await api.confirmEmail('a@b.co', '12345678', 'Abcdefgh12345')).toEqual(done);
      expect(calls.slice(1)).toEqual(setsPassword('Abcdefgh12345'));
    }
  });
});

describe('deleteAccountWithGoogle', () => {
  test('a new sign-in with the same Google account, then the deletion, then forgets the session and Google’s copy', async () => {
    const google = fakeGoogle();
    const { api, calls } = fakeClient(
      {
        getUser: { error: null, data: { user: googleUser() } },
        getSession: sessionFor(googleUser()),
      },
      { google, nonce },
    );
    expect(await api.deleteAccountWithGoogle()).toEqual(done);
    expect(calls).toEqual([
      { name: 'getUser', args: [] },
      {
        name: 'signInWithIdToken',
        args: [{ provider: 'google', token: googleToken('111'), nonce: 'raw-nonce' }],
      },
      // The database sees only the fresh session, made from what it kept (no name).
      { name: 'refreshSession', args: [] },
      { name: 'getSession', args: [] },
      { name: 'rpc', args: ['delete_my_account'] },
      { name: 'signOut', args: [{ scope: 'local' }] },
    ]);
    expect(google.forget).toHaveBeenCalledWith('111');
  });

  test('the Google account id is the one Google gave (kept by the database), else the identity’s id', async () => {
    for (const identity of [
      { provider: 'google', id: 'provider-id', identity_data: { sub: '111' } },
      { provider: 'google', id: '111' },
    ]) {
      const { api } = fakeClient(
        {
          getUser: { error: null, data: { user: googleUser('u1', [identity]) } },
          getSession: sessionFor(googleUser()),
        },
        { google: fakeGoogle(), nonce },
      );
      expect(await api.deleteAccountWithGoogle()).toEqual(done);
    }
  });

  test('another sign-in method with the same id is not a Google account', async () => {
    const { api } = fakeClient(
      {
        getUser: {
          error: null,
          data: {
            user: googleUser('u1', [
              { provider: 'phone', id: '111', identity_data: { sub: '111' } },
            ]),
          },
        },
      },
      { google: fakeGoogle(), nonce },
    );
    expect(await api.deleteAccountWithGoogle()).toEqual({
      ok: false,
      error: 'confirm-password-first',
    });
  });

  test('another Google account is refused before anything is sent to Supabase', async () => {
    const google = fakeGoogle({ idToken: googleToken('222') });
    const { api, calls } = fakeClient(
      { getUser: { error: null, data: { user: googleUser() } } },
      { google, nonce },
    );
    expect(await api.deleteAccountWithGoogle()).toEqual({
      ok: false,
      error: 'different-google-account',
    });
    expect(names(calls)).toEqual(['getUser']);
    // What Google's component kept of that other account goes.
    expect(google.forget.mock.calls).toEqual([['222']]);
  });

  test('an account that doesn’t sign in with Google is asked for its password', async () => {
    const google = fakeGoogle();
    const { api, calls } = fakeClient(
      {
        getUser: {
          error: null,
          data: {
            user: googleUser('u1', [{ provider: 'email', id: 'u1', identity_data: { sub: 'u1' } }]),
          },
        },
      },
      { google, nonce },
    );
    expect(await api.deleteAccountWithGoogle()).toEqual({
      ok: false,
      error: 'confirm-password-first',
    });
    expect(google.sheet).not.toHaveBeenCalled();
    expect(names(calls)).toEqual(['getUser']);
  });

  test('if the new session is someone else’s, it is forgotten and nothing is deleted', async () => {
    const { api, calls } = fakeClient(
      {
        getUser: { error: null, data: { user: googleUser() } },
        getSession: sessionFor(googleUser('u2')),
      },
      { google: fakeGoogle(), nonce },
    );
    expect(await api.deleteAccountWithGoogle()).toEqual({ ok: false, error: 'signed-out' });
    expect(names(calls)).toEqual([
      'getUser',
      'signInWithIdToken',
      'refreshSession',
      'getSession',
      'signOut',
    ]);
  });

  test('no connection: nothing happens', async () => {
    const google = fakeGoogle();
    const { api, calls } = fakeClient(
      { getUser: { error: { name: 'AuthRetryableFetchError' } } },
      { google, nonce },
    );
    expect(await api.deleteAccountWithGoogle()).toEqual({ ok: false, error: 'offline' });
    expect(google.sheet).not.toHaveBeenCalled();
    expect(names(calls)).toEqual(['getUser']);
  });

  test('signed out: nothing to delete', async () => {
    const { api } = fakeClient(
      { getUser: { error: null, data: { user: null } } },
      { google: fakeGoogle(), nonce },
    );
    expect(await api.deleteAccountWithGoogle()).toEqual({ ok: false, error: 'signed-out' });
  });

  test('refused by the database: the session and Google’s copy are kept', async () => {
    const google = fakeGoogle();
    const { api, calls } = fakeClient(
      {
        getUser: { error: null, data: { user: googleUser() } },
        getSession: sessionFor(googleUser()),
        rpc: { error: { code: '42501', hint: 'reauthenticate' } },
      },
      { google, nonce },
    );
    expect(await api.deleteAccountWithGoogle()).toEqual({
      ok: false,
      error: 'confirm-password-first',
    });
    expect(names(calls)).not.toContain('signOut');
    expect(google.forget).not.toHaveBeenCalled();
  });

  test('without Google on this phone: unavailable', async () => {
    const { api } = fakeClient({ getUser: { error: null, data: { user: googleUser() } } });
    expect(await api.deleteAccountWithGoogle()).toEqual({ ok: false, error: 'google-unavailable' });
  });
});

describe('Google’s copy on the phone', () => {
  test('deleting with the password forgets it for an account that also signs in with Google', async () => {
    const google = fakeGoogle();
    const { api } = fakeClient({ getSession: sessionFor(googleUser()) }, { google, nonce });
    expect(await api.deleteAccount('pw')).toEqual(done);
    expect(google.forget).toHaveBeenCalledWith('111');
  });

  test('every Google account the user signs in with, by its id, whatever the email’s capitals', async () => {
    const google = fakeGoogle();
    const user = {
      ...googleUser('u1', [
        { provider: 'google', id: 'p1', identity_data: { sub: '111' } },
        { provider: 'email', id: 'u1', identity_data: { sub: 'u1' } },
        { provider: 'google', id: '333' },
      ]),
      email: 'A@B.co',
    };
    const { api } = fakeClient({ getSession: sessionFor(user) }, { google, nonce });
    expect(await api.signOut()).toEqual(done);
    expect(google.forget.mock.calls).toEqual([['111'], ['333']]);
  });

  test('and leaves it alone for an account that never signs in with Google', async () => {
    const google = fakeGoogle();
    const user = googleUser('u1', [{ provider: 'email', id: 'u1', identity_data: { sub: 'u1' } }]);
    const { api } = fakeClient({ getSession: sessionFor(user) }, { google, nonce });
    expect(await api.deleteAccount('pw')).toEqual(done);
    expect(google.forget).not.toHaveBeenCalled();
  });

  test('an under-16 refused after signing up with Google: forgotten, the session too', async () => {
    const google = fakeGoogle();
    const { api, calls } = fakeClient(
      {
        rpc: { error: null, data: 'too_young' },
        // Once the database has deleted them, the session may no longer say who they were.
        getSession: [sessionFor(googleUser()), { error: null, data: { session: null } }],
      },
      { google, nonce },
    );
    expect(await api.createAccount('2015-01-01', 'Gal', 'a@b.co')).toEqual({
      ok: false,
      error: 'too-young',
    });
    // Who it was is read before the database is asked.
    expect(names(calls)).toEqual(['getSession', 'rpc', 'signOut']);
    expect(google.forget).toHaveBeenCalledWith('111');
  });

  test('an unfinished sign-up on a phone that remembers a refusal: the database refuses it, nothing can be created', async () => {
    const google = fakeGoogle();
    const { api, calls } = fakeClient(
      { rpc: { error: null, data: 'too_young' }, getSession: sessionFor(googleUser()) },
      { google, nonce },
    );
    expect(await api.refuseSignUp('2012-03-01')).toEqual({ ok: false, error: 'too-young' });
    expect(calls).toEqual([
      { name: 'getSession', args: [] },
      {
        name: 'rpc',
        args: [
          'create_my_account',
          { birth_date: '2012-03-01', terms_version: TERMS_VERSION, display_name: '' },
        ],
      },
      { name: 'signOut', args: [{ scope: 'local' }] },
    ]);
    expect(google.forget).toHaveBeenCalledWith('111');
  });

  test('logging out forgets it, also when only this phone could log out', async () => {
    for (const signOut of [
      { error: null },
      [{ error: { name: 'AuthRetryableFetchError' } }, { error: null }],
    ]) {
      const google = fakeGoogle();
      const { api } = fakeClient(
        { getSession: sessionFor(googleUser()), signOut },
        { google, nonce },
      );
      expect(await api.signOut()).toEqual(done);
      expect(google.forget).toHaveBeenCalledWith('111');
    }
  });

  test('a log out that fails keeps it, and a session the phone can’t read is no reason to fail', async () => {
    const google = fakeGoogle();
    const { api } = fakeClient(
      {
        getSession: sessionFor(googleUser()),
        signOut: [
          { error: { name: 'AuthRetryableFetchError' } },
          new Error('Keystore unavailable'),
        ],
      },
      { google, nonce },
    );
    expect(await api.signOut()).toEqual({ ok: false, error: 'unknown' });
    expect(google.forget).not.toHaveBeenCalled();
    const unreadable = fakeClient(
      { getSession: new Error('Keystore unavailable') },
      { google: fakeGoogle(), nonce },
    );
    expect(await unreadable.api.signOut()).toEqual(done);
  });
});
