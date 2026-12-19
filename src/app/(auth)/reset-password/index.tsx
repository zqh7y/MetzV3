// A forgotten password, step 1 of 2 (Gemini's "Structured Flow", the owner's pick of 19 December):
// the email. The screens say the same thing whether or not the email has an account, so nobody can
// use them to find out who uses Metz.
import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { useAccount } from '@/features/account/AccountProvider';
import { accountErrorText, emailText } from '@/features/account/messages';
import { checkEmail } from '@/features/account/rules';
import { useSignUpFlow } from '@/features/account/sign-up-flow';
import { Body, BoxName, Button, EmailField, Message, Screen, Title, useTheme } from '@/ui';

export default function ResetPassword() {
  const { api } = useAccount();
  const { reset, setReset } = useSignUpFlow();
  const { space } = useTheme();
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
    setReset({ email: checked.email });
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
      <View style={{ gap: space.sm }}>
        <Title>Reset your password</Title>
        <Body muted>Enter your email and we’ll send you a code.</Body>
      </View>
      <View style={{ gap: space.md }}>
        <View style={{ gap: space.sm }}>
          <BoxName>Email</BoxName>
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
        </View>
      </View>
      {failure ? <Message>{failure}</Message> : null}
    </Screen>
  );
}
