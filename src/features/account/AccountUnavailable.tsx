// What the screens of someone signed in show when their account couldn't be loaded (no connection):
// try again, or log out (which still works on the phone without a connection). The main screen,
// the account screen and New meeting show it; the last two with their back arrow.
import { useState } from 'react';

import { Button, Message, Screen, Title } from '@/ui';

import type { AccountError } from './api';
import { useAccount } from './AccountProvider';
import { accountErrorText } from './messages';

type Props = {
  /** Shows "Back" at the top left, as on the screen it stands in for. */
  back?: boolean;
};

export function AccountUnavailable({ back = false }: Props) {
  const { api, refresh } = useAccount();
  const [retrying, setRetrying] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [failure, setFailure] = useState<AccountError | null>(null);

  const logOut = async () => {
    setFailure(null);
    setLoggingOut(true);
    const result = await api.signOut();
    // On success the screens go back to the start by themselves.
    if (!result.ok) {
      setLoggingOut(false);
      setFailure(result.error);
    }
  };

  return (
    <Screen centered back={back}>
      <Title center>Your account</Title>
      <Message>{accountErrorText.offline}</Message>
      <Button
        label="Try again"
        busy={retrying}
        onPress={async () => {
          setRetrying(true);
          await refresh();
          setRetrying(false);
        }}
      />
      <Button label="Log out" variant="secondary" busy={loggingOut} onPress={logOut} />
      {failure ? <Message>{accountErrorText[failure]}</Message> : null}
    </Screen>
  );
}
