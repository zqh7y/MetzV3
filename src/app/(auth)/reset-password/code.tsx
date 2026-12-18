// A forgotten password, step 2: the emailed code. It is only kept here (in memory) and checked
// together with the new password on the next step (api.confirmPasswordReset), so the code alone never
// signs anyone in on this phone. The boxes empty when this step is left, as the next step forgets the
// code when it is left: coming Back here means typing the code again.
import { Redirect, router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { View } from 'react-native';

import { useAccount } from '@/features/account/AccountProvider';
import { accountErrorText, codeText } from '@/features/account/messages';
import { CODE_LENGTH, checkCode } from '@/features/account/rules';
import { useSignUpFlow } from '@/features/account/sign-up-flow';
import { useResendTimer } from '@/features/account/use-resend-timer';
import { Body, Button, CodeField, Message, Screen, Title, useTheme } from '@/ui';

export default function ResetCode() {
  const { api } = useAccount();
  const { reset, setReset } = useSignUpFlow();
  const { space } = useTheme();
  const [typed, setTyped] = useState('');
  const [problem, setProblem] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const resend = useResendTimer();
  useFocusEffect(useCallback(() => () => setTyped(''), []));

  // Sent back from the next step with the code refused: empty boxes for the right one, until the
  // person types again.
  const code = reset.codeRefused ? '' : typed;

  const email = reset.email;
  if (!email) return <Redirect href="/reset-password" />;

  const next = (typed: string) => {
    const checked = checkCode(typed);
    if (!checked.ok) {
      setProblem(codeText);
      return;
    }
    setProblem(null);
    setReset({ code: checked.code, codeRefused: false });
    router.push('/reset-password/new');
  };

  const sendAgain = async () => {
    setProblem(null);
    setNotice(null);
    setFailure(null);
    const sent = await resend.run(() => api.requestPasswordReset(email));
    if (sent.ok) {
      setTyped('');
      setReset({ codeRefused: false });
      setNotice('We sent a new code. Only the newest one works.');
    } else setFailure(accountErrorText[sent.error]);
  };

  return (
    <Screen
      back
      footer={
        <Button label="Continue" disabled={code.length < CODE_LENGTH} onPress={() => next(code)} />
      }
    >
      <View style={{ gap: space.sm }}>
        <Title>Enter the {CODE_LENGTH}-digit code</Title>
        <Body muted>Sent to {email} if it has an account. Don’t share it with anyone.</Body>
      </View>
      <CodeField
        length={CODE_LENGTH}
        value={code}
        onChange={(digits) => {
          setTyped(digits);
          if (problem) setProblem(null);
          if (reset.codeRefused) setReset({ codeRefused: false });
          if (digits.length === CODE_LENGTH) next(digits);
        }}
        label="The code from the email"
        // The next step sends the person back here when the code turned out wrong or expired.
        error={problem ?? (reset.codeRefused ? accountErrorText['wrong-or-expired-code'] : null)}
        autoFocus
      />
      {failure ? <Message>{failure}</Message> : null}
      {notice ? <Message tone="info">{notice}</Message> : null}
      <Button
        label={resend.wait > 0 ? `Send a new code in ${resend.wait} s` : 'Send a new code'}
        variant="quiet"
        busy={resend.busy}
        disabled={resend.wait > 0}
        onPress={() => void sendAgain()}
      />
    </Screen>
  );
}
