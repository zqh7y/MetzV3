import type { SupabaseClient } from '@supabase/supabase-js';

import { createAccountApi, reasonFor } from '../../../src/features/account/api';
import { TERMS_VERSION } from '../../../src/features/account/rules';

// An answer, or an Error the call throws (as the phone's secure storage can).
type Call = { error: unknown; data?: unknown } | Error;

function fakeClient(answers: Record<string, Call | Call[]> = {}) {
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
    },
    rpc: (...a: unknown[]) => answer('rpc', ...a),
    from: (table: string) => {
      calls.push({ name: 'from', args: [table] });
      return query;
    },
  };
  return { api: createAccountApi(client as unknown as SupabaseClient), calls };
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

  test('a password that couldn’t be set is a failure, with no sign-in', async () => {
    const { api, calls } = fakeClient({
      updateUser: { error: { name: 'AuthRetryableFetchError' } },
    });
    expect(await api.confirmEmail('a@b.co', '12345678', 'abcdefgh12')).toEqual({
      ok: false,
      error: 'offline',
    });
    expect(names(calls)).toEqual(['verifyOtp', 'updateUser']);
  });

  test('a failed sign-in with the new password is a failure; setting it again finishes', async () => {
    const { api, calls } = fakeClient({
      updateUser: [{ error: null }, { error: { code: 'same_password' } }],
      signInWithPassword: [{ error: { name: 'AuthRetryableFetchError' } }, { error: null }],
    });
    expect(await api.confirmEmail('a@b.co', '12345678', 'abcdefgh12')).toEqual({
      ok: false,
      error: 'offline',
    });
    expect(names(calls)).toEqual(['verifyOtp', 'updateUser', 'signInWithPassword']);
    calls.length = 0;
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
  test('sends the current terms version', async () => {
    const { api, calls } = fakeClient({ rpc: { error: null, data: 'created' } });
    expect(await api.createAccount('2000-01-01', 'Artem')).toEqual({ ok: true, value: undefined });
    expect(calls).toEqual([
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
    const { api, calls } = fakeClient({ rpc: { error: null, data: 'too_young' } });
    expect(await api.createAccount('2015-01-01', 'Artem')).toEqual({
      ok: false,
      error: 'too-young',
    });
    expect(calls[1]).toEqual({ name: 'signOut', args: [{ scope: 'local' }] });
  });

  test('a refusal keeps the session', async () => {
    const { api, calls } = fakeClient({ rpc: { error: { code: '23514', hint: 'terms' } } });
    expect(await api.createAccount('2000-01-01', 'Artem')).toEqual({
      ok: false,
      error: 'terms-out-of-date',
    });
    expect(names(calls)).toEqual(['rpc']);
  });

  test('an answer it doesn’t know is not a success', async () => {
    const { api } = fakeClient({ rpc: { error: null, data: null } });
    expect(await api.createAccount('2000-01-01', 'Artem')).toEqual({ ok: false, error: 'unknown' });
  });
});

test('loading the account: a row, or none yet', async () => {
  const row = {
    display_name: 'Artem',
    terms_version: '2026-12-17',
    created_at: '2026-12-17T10:00:00Z',
  };
  const { api, calls } = fakeClient({
    select: [
      { error: null, data: row },
      { error: null, data: null },
    ],
  });
  expect(await api.loadAccount('user-1')).toEqual({
    ok: true,
    value: { displayName: 'Artem', termsVersion: '2026-12-17', createdAt: '2026-12-17T10:00:00Z' },
  });
  expect(await api.loadAccount('user-1')).toEqual({ ok: true, value: null });
  // Only the person's own row, whatever else row level security lets them read in later phases.
  expect(calls[1]).toEqual({
    name: 'select',
    args: ['display_name, terms_version, created_at', 'id', 'user-1'],
  });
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

test('log out signs out everywhere, once, when the server answers', async () => {
  const { api, calls } = fakeClient();
  expect(await api.signOut()).toEqual({ ok: true, value: undefined });
  expect(calls).toEqual([{ name: 'signOut', args: [undefined] }]);
});
