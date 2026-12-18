import type { AccountApi } from '@/features/account/api';
import {
  createDraftBox,
  forgettingDraft,
  type SignUpDraft,
} from '@/features/account/sign-up-draft';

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
});

describe('forgettingDraft', () => {
  const result = { ok: true, value: undefined } as const;

  function fakeApi() {
    return {
      signIn: jest.fn(async () => result),
      signInWithGoogle: jest.fn(async () => result),
      signOut: jest.fn(async () => result),
      renameAccount: jest.fn(async () => result),
    } as unknown as AccountApi;
  }

  it.each(['signIn', 'signInWithGoogle', 'signOut'] as const)(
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
      else await api[call]();
      expect(seen).toEqual([null]);
      expect(box.get()).toBeNull();
      if (call === 'signIn') expect(base.signIn).toHaveBeenCalledWith('a@example.com', 'pw');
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
