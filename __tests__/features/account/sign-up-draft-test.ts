import type { AccountApi } from '@/features/account/api';
import type { AccountState } from '@/features/account/account-watcher';
import {
  createDraftBox,
  draftFor,
  forgetsDraft,
  seenState,
  forgettingDraft,
  type SignUpDraft,
} from '@/features/account/sign-up-draft';
import { laterAnswers, restartedSignUp, withoutResetCode } from '@/features/account/sign-up-flow';

const typed: SignUpDraft = {
  email: 'Alex@Example.com',
  password: 'a long password 1',
  displayName: 'Alex',
  birthDate: { year: 2000, month: 1, day: 2 },
};

describe('the sign-up draft', () => {
  it('is not usable by "Finish signing up" until the code step confirms it', () => {
    const box = createDraftBox();
    box.set(typed);
    expect(box.get()).toBe(typed);
    expect(box.confirmedFor('alex@example.com')).toBeNull();
    box.confirming(typed);
    expect(box.confirmedFor('alex@example.com')).toBe(typed);
  });

  it('is usable only for the email it was typed for', () => {
    const box = createDraftBox();
    box.confirming(typed);
    expect(box.confirmedFor('someone@example.com')).toBeNull();
    expect(box.confirmedFor('')).toBeNull();
  });

  it('becomes unusable again when the code check fails (set keeps it unconfirmed)', () => {
    const box = createDraftBox();
    box.confirming(typed);
    box.set(typed);
    expect(box.confirmedFor('alex@example.com')).toBeNull();
    expect(box.get()).toBe(typed);
  });

  it('is forgotten when the code step closes without confirming, kept while confirming', () => {
    const box = createDraftBox();
    box.set(typed);
    box.dropUnconfirmed();
    expect(box.get()).toBeNull();

    box.confirming(typed);
    box.dropUnconfirmed();
    expect(box.confirmedFor('alex@example.com')).toBe(typed);

    box.clear();
    expect(box.get()).toBeNull();
  });

  it('after a failed code check, is kept unconfirmed while the code step is open, forgotten if it closed', () => {
    const box = createDraftBox();
    box.confirming(typed);
    box.checkFailed(typed, true);
    expect(box.get()).toBe(typed);
    expect(box.confirmedFor('alex@example.com')).toBeNull();

    box.confirming(typed);
    box.checkFailed(typed, false);
    expect(box.get()).toBeNull();
  });
});

describe('draftFor', () => {
  it('gives the draft only for the email it was typed for, in any case', () => {
    expect(draftFor(typed, 'ALEX@example.COM')).toBe(typed);
    expect(draftFor(typed, 'someone@example.com')).toBeNull();
    expect(draftFor(typed, '')).toBeNull();
    expect(draftFor(null, 'alex@example.com')).toBeNull();
  });
});

describe('forgetsDraft', () => {
  type Status = AccountState['status'];
  const all: Status[] = ['starting', 'signed-out', 'needs-account', 'ready', 'unavailable'];
  // The same person throughout, where the status has one.
  const as = (status: Status, userId = 'u1'): AccountState => {
    const who = { userId, email: `${userId}@example.com` };
    if (status === 'starting' || status === 'signed-out') return { status };
    if (status === 'ready') {
      return {
        status,
        ...who,
        account: {
          displayName: 'Alex',
          termsVersion: '2026-12-17',
          createdAt: '2026-12-18',
          interests: null,
        },
        signsInWith: { password: true, google: false },
      };
    }
    return { status, ...who };
  };

  it('forgets once there is an account, whatever came before', () => {
    for (const before of all) expect(forgetsDraft(as(before), as('ready'))).toBe(true);
  });

  it('forgets when a session ends, but not while the sign-up steps are still signed out', () => {
    expect(forgetsDraft(as('needs-account'), as('signed-out'))).toBe(true);
    expect(forgetsDraft(as('unavailable'), as('signed-out'))).toBe(true);
    expect(forgetsDraft(as('starting'), as('signed-out'))).toBe(false);
    expect(forgetsDraft(as('signed-out'), as('signed-out'))).toBe(false);
  });

  it('keeps it while the same person finishes the sign-up', () => {
    for (const before of all) {
      expect(forgetsDraft(as(before), as('needs-account'))).toBe(false);
      expect(forgetsDraft(as(before), as('unavailable'))).toBe(false);
      expect(forgetsDraft(as(before), as('starting'))).toBe(false);
    }
  });

  it('forgets when someone else is signed in (another web tab)', () => {
    expect(forgetsDraft(as('needs-account', 'u1'), as('needs-account', 'u2'))).toBe(true);
    expect(forgetsDraft(as('unavailable', 'u1'), as('needs-account', 'u2'))).toBe(true);
    expect(forgetsDraft(as('needs-account', 'u1'), as('unavailable', 'u2'))).toBe(true);
  });

  it('reads who is signed in from the account state', () => {
    expect(seenState({ status: 'signed-out' })).toEqual({ status: 'signed-out', userId: null });
    expect(seenState({ status: 'needs-account', userId: 'u1', email: 'a@example.com' })).toEqual({
      status: 'needs-account',
      userId: 'u1',
    });
  });
});

describe('laterAnswers (the first screen forgets them when it shows again)', () => {
  it('is true when anything after the email is held', () => {
    expect(laterAnswers({ email: 'a@example.com' })).toBe(false);
    expect(laterAnswers({})).toBe(false);
    expect(laterAnswers({ birthDate: typed.birthDate })).toBe(true);
    expect(laterAnswers({ password: 'x' })).toBe(true);
    expect(laterAnswers({ displayName: 'Alex' })).toBe(true);
  });
});

describe('restartedSignUp (the first screen shows again)', () => {
  it('keeps only the email', () => {
    expect(
      restartedSignUp({
        email: 'a@example.com',
        birthDate: typed.birthDate,
        password: 'metz2026test',
        displayName: 'Alex',
      }),
    ).toEqual({ email: 'a@example.com' });
  });

  it('changes nothing when there is nothing to forget', () => {
    const now = { email: 'a@example.com' };
    expect(restartedSignUp(now)).toBe(now);
    const empty = {};
    expect(restartedSignUp(empty)).toBe(empty);
  });
});

describe('withoutResetCode (a reset step closed, or the first screen or log-in shows)', () => {
  it('forgets the code and keeps the email', () => {
    expect(withoutResetCode({ email: 'a@example.com', code: '12345678' })).toEqual({
      email: 'a@example.com',
      code: undefined,
    });
    expect(
      withoutResetCode({ email: 'a@example.com', code: '12345678', codeRefused: true }),
    ).toEqual({ email: 'a@example.com', code: undefined, codeRefused: true });
  });

  it('changes nothing when there is no code', () => {
    const now = { email: 'a@example.com' };
    expect(withoutResetCode(now)).toBe(now);
  });
});

describe('forgettingDraft', () => {
  const result = { ok: true, value: undefined } as const;

  function fakeApi() {
    return {
      signIn: jest.fn(async () => result),
      signInWithGoogle: jest.fn(async () => result),
      signOut: jest.fn(async () => result),
      confirmPasswordReset: jest.fn(async () => result),
      renameAccount: jest.fn(async () => result),
    } as unknown as AccountApi;
  }

  it.each(['signIn', 'signInWithGoogle', 'signOut', 'confirmPasswordReset'] as const)(
    '%s forgets a draft, even a confirmed one, before calling through',
    async (call) => {
      const box = createDraftBox();
      const base = fakeApi();
      const api = forgettingDraft(base, box);
      box.confirming(typed);
      const seen: (SignUpDraft | null)[] = [];
      (base[call] as jest.Mock).mockImplementation(async () => {
        seen.push(box.get());
        return result;
      });
      if (call === 'signIn') await api.signIn('a@example.com', 'pw');
      else if (call === 'confirmPasswordReset')
        await api.confirmPasswordReset('a@example.com', '12345678', 'new pw 1');
      else await api[call]();
      expect(seen).toEqual([null]);
      expect(box.get()).toBeNull();
      if (call === 'signIn') expect(base.signIn).toHaveBeenCalledWith('a@example.com', 'pw');
      if (call === 'confirmPasswordReset')
        expect(base.confirmPasswordReset).toHaveBeenCalledWith(
          'a@example.com',
          '12345678',
          'new pw 1',
        );
    },
  );

  it('leaves the other calls as they are', () => {
    const box = createDraftBox();
    const base = fakeApi();
    const api = forgettingDraft(base, box);
    box.set(typed);
    expect(api.renameAccount).toBe(base.renameAccount);
    expect(box.get()).toBe(typed);
  });
});
