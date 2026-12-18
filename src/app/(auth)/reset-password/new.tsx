// A forgotten password, step 3: the new password. The code and the password go together
// (api.confirmPasswordReset): the code signs the person in, the new password is set, and the account
// is logged out everywhere else. A wrong or expired code sends the person back to the code. Leaving
// this step forgets the code, so nobody can come back to it (Forward in a browser, a link) and set a
// password with someone else's code.
import { Redirect, router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import type { AccountError } from '@/features/account/api';
import { useAccount } from '@/features/account/AccountProvider';
import { GoogleRow } from '@/features/account/GoogleRow';
import { accountErrorText, passwordText } from '@/features/account/messages';
import { checkPassword, PASSWORD_MIN } from '@/features/account/rules';
import { useSignUpFlow } from '@/features/account/sign-up-flow';
import { useGoogleSignIn } from '@/features/account/use-google-sign-in';
import { Button, Field, Message, Screen, Title } from '@/ui';

export default function NewPassword() {
  const { api } = useAccount();
  const { reset, setReset, forgetResetCode } = useSignUpFlow();
  const [password, setPassword] = useState('');
  const [problem, setProblem] = useState<string | null>(null);
  const [failure, setFailure] = useState<AccountError | null>(null);
  const [busy, setBusy] = useState(false);
  // For an email whose account was made with Google: it has no password to reset.
  const google = useGoogleSignIn();
  useFocusEffect(useCallback(() => forgetResetCode, [forgetResetCode]));

  const { email, code } = reset;
  if (!email || !code) return <Redirect href="/reset-password" />;

  const save = async () => {
    setFailure(null);
    const checked = checkPassword(password);
    setProblem(checked.ok ? null : passwordText[checked.problem]);
    if (!checked.ok) return;
    setBusy(true);
    const result = await api.confirmPasswordReset(email, code, password);
    setBusy(false);
    // On success the account watcher signs the person in: nothing to do here.
    if (result.ok) return;
    if (result.error === 'wrong-or-expired-code') {
      setReset({ codeRefused: true });
      router.back();
      return;
    }
    if (result.error === 'weak-password' || result.error === 'same-password') {
      setProblem(accountErrorText[result.error]);
      return;
    }
    setFailure(result.error);
  };

  return (
    <Screen
      back
      footer={
        <Button
          label="Reset password"
          busy={busy}
          disabled={password === ''}
          onPress={() => void save()}
        />
      }
    >
      <Title>Create a new password</Title>
      <Field
        label="New password"
        password
        value={password}
        onChangeText={(text) => {
          setPassword(text);
          if (problem) setProblem(null);
        }}
        error={problem}
        hint={`At least ${PASSWORD_MIN} characters, with letters and digits.`}
        autoComplete="new-password"
        textContentType="newPassword"
        autoCapitalize="none"
        autoFocus
        returnKeyType="done"
        onSubmitEditing={() => void save()}
      />
      {failure ? <Message>{accountErrorText[failure]}</Message> : null}
      {failure === 'google-account' && google.available ? (
        <GoogleRow busy={google.busy} onPress={google.start} />
      ) : null}
      {failure === 'google-account' && google.failure ? <Message>{google.failure}</Message> : null}
    </Screen>
  );
}
