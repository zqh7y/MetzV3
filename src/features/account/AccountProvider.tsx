// Shares the account state with every screen: which step the person is at (signed out, finishing
// sign-up, ready), the calls to Supabase, and the sign-up draft (./sign-up-draft): what the sign-up
// steps were told, only in memory, usable only straight after this sign-up's emailed code.
import type { SupabaseClient } from '@supabase/supabase-js';
import { createContext, type ReactNode, use, useEffect, useRef, useState } from 'react';

import { type AccountApi, createAccountApi } from './api';
import { type AccountState, watchAccount } from './account-watcher';
import type { Google } from './google-types';
import { createDraftBox, type DraftBox, forgetsDraft, forgettingDraft } from './sign-up-draft';

export type { SignUpDraft } from './sign-up-draft';

type Context = {
  state: AccountState;
  api: AccountApi;
  /** Loads the account again: after creating or renaming it, or from "Try again". */
  refresh: () => Promise<void>;
  draft: DraftBox;
};

const AccountContext = createContext<Context | null>(null);

type Props = {
  client: Pick<SupabaseClient, 'auth' | 'rpc' | 'from'>;
  children: ReactNode;
  /** Google's sign-in on this phone (null on the web, or in a build without a Google client ID). */
  google?: Google | null;
  /** Tests pass their own; the app makes it from the client. */
  api?: AccountApi;
};

export function AccountProvider({ client, children, google, api: given }: Props) {
  const [box] = useState(createDraftBox);
  // Logging in, Google, logging out and a password reset forget the draft first.
  const [api] = useState(() =>
    forgettingDraft(
      given ?? createAccountApi(client as SupabaseClient, { google: google ?? null }),
      box,
    ),
  );
  const [state, setState] = useState<AccountState>({ status: 'starting' });
  const watcher = useRef<ReturnType<typeof watchAccount> | null>(null);

  useEffect(() => {
    const watching = watchAccount(client, api, setState);
    watcher.current = watching;
    return () => {
      watching.stop();
      watcher.current = null;
    };
  }, [client, api]);

  // Once there is an account the draft is never needed again, and a session that ends some other
  // way than "Log out", or someone else signing in, forgets it too (forgetsDraft).
  const before = useRef<AccountState>(state);
  useEffect(() => {
    if (forgetsDraft(before.current, state)) box.clear();
    before.current = state;
  }, [state, box]);

  const value: Context = {
    state,
    api,
    refresh: async () => {
      await watcher.current?.refresh();
    },
    draft: box,
  };

  return <AccountContext value={value}>{children}</AccountContext>;
}

export function useAccount(): Context {
  const context = use(AccountContext);
  if (!context) throw new Error('useAccount must be used inside AccountProvider');
  return context;
}
