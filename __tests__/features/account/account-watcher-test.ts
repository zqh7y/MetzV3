import type { SupabaseClient } from '@supabase/supabase-js';

import type { Result } from '../../../src/features/account/api';
import {
  type AccountState,
  signInMethods,
  signInWaysOf,
  watchAccount,
} from '../../../src/features/account/account-watcher';

type Listener = (event: string, session: unknown) => void;
// An access token as Supabase Auth makes one: base64url JSON, with the sign-in methods in "amr".
const base64url = (value: unknown) => Buffer.from(JSON.stringify(value)).toString('base64url');
const tokenWith = (claims: unknown) =>
  `${base64url({ alg: 'ES256', typ: 'JWT' })}.${base64url(claims)}.c2lnbmF0dXJl`;
const tokenFor = (methods: string[]) =>
  tokenWith({ amr: methods.map((method) => ({ method, timestamp: 1765965600 })) });
const sessionOf = (id: string, methods = ['password']) => ({
  access_token: tokenFor(methods),
  user: { id, email: `${id}@example.test` },
});
const account = {
  displayName: 'Artem',
  termsVersion: '2026-12-17',
  createdAt: '2026-12-17T10:00:00Z',
  interests: null,
};

function setup(answers: Result<typeof account | null>[]) {
  let listener: Listener = () => {};
  const unsubscribe = jest.fn();
  const signOut = jest.fn(() => Promise.resolve({ error: null }));
  const client = {
    auth: {
      signOut,
      onAuthStateChange: (fn: Listener) => {
        listener = fn;
        return { data: { subscription: { unsubscribe } } };
      },
    },
  } as unknown as SupabaseClient;
  const pending: ((r: Result<typeof account | null>) => void)[] = [];
  const loadAccount = jest.fn(
    () =>
      new Promise<Result<typeof account | null>>((resolve) => {
        const next = answers.shift();
        if (next) resolve(next);
        else pending.push(resolve);
      }),
  );
  const states: AccountState[] = [];
  const watcher = watchAccount(client, { loadAccount }, (s) => states.push(s));
  const emit = async (event: string, session: unknown) => {
    listener(event, session);
    await jest.runOnlyPendingTimersAsync();
  };
  const fire = (event: string, session: unknown) => listener(event, session);
  return { watcher, states, emit, fire, loadAccount, unsubscribe, pending, signOut };
}

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

test('no session: signed out', async () => {
  const { states, emit, loadAccount } = setup([]);
  await emit('INITIAL_SESSION', null);
  expect(states).toEqual([{ status: 'signed-out' }]);
  expect(loadAccount).not.toHaveBeenCalled();
});

test('a session with an account: ready; without one: needs-account', async () => {
  const { states, emit } = setup([
    { ok: true, value: account },
    { ok: true, value: null },
  ]);
  await emit('INITIAL_SESSION', sessionOf('a'));
  await emit('SIGNED_IN', sessionOf('b'));
  expect(states).toEqual([
    {
      status: 'ready',
      account,
      signsInWith: { password: false, google: false },
      userId: 'a',
      email: 'a@example.test',
    },
    { status: 'needs-account', userId: 'b', email: 'b@example.test' },
  ]);
});

test('a session that appears after an empty start is followed', async () => {
  const { states, emit } = setup([{ ok: true, value: account }]);
  await emit('INITIAL_SESSION', null);
  await emit('SIGNED_IN', sessionOf('a'));
  expect(states.map((s) => s.status)).toEqual(['signed-out', 'ready']);
});

test('no connection: unavailable, and refresh tries again', async () => {
  const { watcher, states, emit } = setup([
    { ok: false, error: 'offline' },
    { ok: true, value: account },
  ]);
  await emit('INITIAL_SESSION', sessionOf('a'));
  await watcher.refresh();
  expect(states.map((s) => s.status)).toEqual(['unavailable', 'ready']);
});

test('a refreshed token for the same person loads nothing again', async () => {
  const { emit, loadAccount } = setup([{ ok: true, value: account }]);
  await emit('INITIAL_SESSION', sessionOf('a'));
  await emit('TOKEN_REFRESHED', sessionOf('a'));
  expect(loadAccount).toHaveBeenCalledTimes(1);
});

test('an older answer that arrives late is dropped', async () => {
  const { states, emit, pending } = setup([]);
  await emit('INITIAL_SESSION', sessionOf('a'));
  await emit('SIGNED_OUT', null);
  pending[0]({ ok: true, value: account });
  await jest.runOnlyPendingTimersAsync();
  expect(states).toEqual([{ status: 'signed-out' }]);
});

test('stop unsubscribes and ignores what was still loading', async () => {
  const { watcher, states, emit, unsubscribe, pending } = setup([]);
  await emit('INITIAL_SESSION', sessionOf('a'));
  watcher.stop();
  pending[0]({ ok: true, value: account });
  await jest.runOnlyPendingTimersAsync();
  expect(unsubscribe).toHaveBeenCalled();
  expect(states).toEqual([]);
});

test('loads on the next turn, never inside the Supabase callback', async () => {
  const { fire, loadAccount } = setup([{ ok: true, value: account }]);
  fire('INITIAL_SESSION', sessionOf('a'));
  expect(loadAccount).not.toHaveBeenCalled();
  await jest.runOnlyPendingTimersAsync();
  expect(loadAccount).toHaveBeenCalledTimes(1);
  expect(loadAccount).toHaveBeenCalledWith('a');
});

test('an event just before stop() reports nothing', async () => {
  const { watcher, fire, states } = setup([]);
  fire('SIGNED_OUT', null);
  watcher.stop();
  await jest.runOnlyPendingTimersAsync();
  expect(states).toEqual([]);
});

test('a session the server no longer accepts: signed out, not "try again"', async () => {
  const { states, emit } = setup([{ ok: false, error: 'signed-out' }]);
  await emit('INITIAL_SESSION', sessionOf('a'));
  expect(states).toEqual([{ status: 'signed-out' }]);
});

test('other events for the same person load again, and so does a token for someone else', async () => {
  const { emit, loadAccount } = setup([
    { ok: true, value: account },
    { ok: true, value: account },
    { ok: true, value: account },
  ]);
  await emit('INITIAL_SESSION', sessionOf('a'));
  await emit('USER_UPDATED', sessionOf('a'));
  await emit('TOKEN_REFRESHED', sessionOf('b'));
  expect(loadAccount).toHaveBeenCalledTimes(3);
});

describe('a session from Google ("oauth")', () => {
  test('is signed in, and loads the account', async () => {
    const { states, emit, loadAccount } = setup([{ ok: true, value: null }]);
    await emit('SIGNED_IN', sessionOf('g', ['oauth']));
    expect(loadAccount).toHaveBeenCalledWith('g');
    expect(states).toEqual([{ status: 'needs-account', userId: 'g', email: 'g@example.test' }]);
  });

  test('only a password or Google sign-in counts: no other way the login service can name', async () => {
    const others = [
      'otp',
      'recovery',
      'magiclink',
      'email/signup',
      'invite',
      'anonymous',
      'totp',
      'sso/saml',
      'web3',
      'passkey',
      'token_refresh',
      'oauth_provider/authorization_code',
      '',
    ];
    const { states, emit, loadAccount } = setup([]);
    for (const method of others) await emit('SIGNED_IN', sessionOf('a', [method]));
    expect(states).toEqual(others.map(() => ({ status: 'signed-out' })));
    expect(loadAccount).not.toHaveBeenCalled();
  });

  test('found when the app starts, is kept', async () => {
    const { states, emit, signOut } = setup([{ ok: true, value: account }]);
    await emit('INITIAL_SESSION', sessionOf('g', ['oauth']));
    expect(signOut).not.toHaveBeenCalled();
    expect(states.map((s) => s.status)).toEqual(['ready']);
  });
});

describe('a session from an emailed code alone', () => {
  test('is not signed in, and loads nothing', async () => {
    const { states, emit, loadAccount, signOut } = setup([]);
    await emit('SIGNED_IN', sessionOf('a', ['otp']));
    await emit('USER_UPDATED', sessionOf('a', ['otp']));
    expect(states).toEqual([{ status: 'signed-out' }, { status: 'signed-out' }]);
    expect(loadAccount).not.toHaveBeenCalled();
    // In the middle of signing up or resetting: the step itself replaces it.
    expect(signOut).not.toHaveBeenCalled();
  });

  test('found when the app starts, is forgotten on this phone and the server', async () => {
    const { states, emit, signOut } = setup([]);
    await emit('INITIAL_SESSION', sessionOf('a', ['otp']));
    expect(signOut).toHaveBeenCalledWith({ scope: 'local' });
    expect(states).toEqual([{ status: 'signed-out' }]);
  });

  test('then the password session that replaces it loads the account', async () => {
    const { states, emit } = setup([{ ok: true, value: null }]);
    await emit('SIGNED_IN', sessionOf('a', ['otp']));
    await emit('SIGNED_IN', sessionOf('a', ['password']));
    expect(states.map((s) => s.status)).toEqual(['signed-out', 'needs-account']);
  });

  test('refresh() still counts it as signed out', async () => {
    const { watcher, states, emit, loadAccount } = setup([]);
    await emit('SIGNED_IN', sessionOf('a', ['otp']));
    await watcher.refresh();
    expect(states).toEqual([{ status: 'signed-out' }, { status: 'signed-out' }]);
    expect(loadAccount).not.toHaveBeenCalled();
  });

  test('a start with a password session forgets nothing', async () => {
    const { emit, signOut } = setup([{ ok: true, value: account }]);
    await emit('INITIAL_SESSION', sessionOf('a'));
    expect(signOut).not.toHaveBeenCalled();
  });
});

describe('signInMethods', () => {
  test('reads the methods, as objects or as plain strings', () => {
    expect(signInMethods({ access_token: tokenFor(['otp', 'password']) })).toEqual([
      'otp',
      'password',
    ]);
    expect(signInMethods({ access_token: tokenWith({ amr: ['password'] }) })).toEqual(['password']);
  });

  test('reads a token whose other claims are not ASCII, or need no padding', () => {
    const token = tokenWith({ email: 'אָרְטֶם@דוגמה.ישראל', amr: [{ method: 'password' }] });
    expect(signInMethods({ access_token: token })).toEqual(['password']);
    for (const pad of ['', 'x', 'xx', 'xxx']) {
      const padded = tokenWith({ p: pad, amr: [{ method: 'password' }] });
      expect(signInMethods({ access_token: padded })).toEqual(['password']);
    }
  });

  test('a token it can’t read has no methods', () => {
    for (const access_token of ['', 'not-a-token', 'a.%%%.c', tokenWith({ amr: 'password' })]) {
      expect(signInMethods({ access_token })).toEqual([]);
    }
    expect(signInMethods({ access_token: tokenWith({ amr: [{ method: 7 }, null] }) })).toEqual([]);
  });
});

describe('the ways an account signs in, for the delete confirmation', () => {
  const identity = (provider: string) => ({ provider, id: provider, user_id: 'a' });

  test('read from the session’s identities', () => {
    expect(signInWaysOf({ identities: [identity('email')] })).toEqual({
      password: true,
      google: false,
    });
    expect(signInWaysOf({ identities: [identity('google')] })).toEqual({
      password: false,
      google: true,
    });
    expect(signInWaysOf({ identities: [identity('email'), identity('google')] })).toEqual({
      password: true,
      google: true,
    });
  });

  test('nothing else counts: no identities, a phone, or another provider', () => {
    for (const identities of [undefined, [], [identity('phone')], [identity('github')]]) {
      expect(signInWaysOf({ identities } as never)).toEqual({ password: false, google: false });
    }
  });

  test('the ready state carries them', async () => {
    const { states, emit } = setup([{ ok: true, value: account }]);
    await emit('SIGNED_IN', {
      ...sessionOf('g', ['oauth']),
      user: { id: 'g', email: 'g@example.test', identities: [identity('google')] },
    });
    expect(states).toEqual([
      expect.objectContaining({ status: 'ready', signsInWith: { password: false, google: true } }),
    ]);
  });
});
