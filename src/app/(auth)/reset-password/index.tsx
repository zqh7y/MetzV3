// A forgotten password, step 1: the email. The screens say the same thing whether or not the email
// has an account, so nobody can use them to find out who uses Metz.
import { router } from 'expo-router';
import { useState } from 'react';

import { useAccount } from '@/features/account/AccountProvider';
import { accountErrorText, emailText } from '@/features/account/messages';
import { checkEmail } from '@/features/account/rules';
import { useSignUpFlow } from '@/features/account/sign-up-flow';
import { Button, EmailField, Message, Screen, Title } from '@/ui';

export default function ResetPassword() {
  const { api } = useAccount();
  const { reset, setReset } = useSignUpFlow();
  const [email, setEmail] = useState(reset.email ?? '');
  const [problem, setProblem] = useState<string | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const send = async () => {
    setFailure(null);
    const checked = checkEmail(email);
    setProblem(checked.ok ? null : emailText);
    if (!checked.ok) return;
    setBusy(true);
    const sent = await api.requestPasswordReset(checked.email);
    setBusy(false);
    if (!sent.ok) {
      setFailure(accountErrorText[sent.error]);
      return;
    }
    setReset({ email: checked.email, code: undefined });
    router.push('/reset-password/code');
  };

  return (
    <Screen
      back
      footer={
        <Button
          label="Send code"
          busy={busy}
          disabled={email.trim() === ''}
          onPress={() => void send()}
        />
      }
    >
      <Title>Reset your password</Title>
      <EmailField
        value={email}
        onChangeText={(text) => {
          setEmail(text);
          if (problem) setProblem(null);
        }}
        error={problem}
        autoFocus
        returnKeyType="send"
        onSubmitEditing={() => void send()}
      />
      {failure ? <Message>{failure}</Message> : null}
    </Screen>
  );
}
