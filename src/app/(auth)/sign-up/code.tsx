// Signing up, step 2 of 3 after the email: the emailed code. Typing all the digits sends it: the code confirms the email,
// then the app sets the password chosen earlier and signs in with it (api.confirmEmail). The screens
// then move on by themselves to "Finish signing up", which makes the account.
import { Redirect, router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';

import type { AccountError } from '@/features/account/api';
import { useAccount } from '@/features/account/AccountProvider';
import { GoogleRow } from '@/features/account/GoogleRow';
import { accountErrorText, codeText } from '@/features/account/messages';
import { CODE_LENGTH, checkCode } from '@/features/account/rules';
import { useGoogleSignIn } from '@/features/account/use-google-sign-in';
import { useRefusal } from '@/features/account/use-refusal';
import { resendLabel, useResendTimer } from '@/features/account/use-resend-timer';
import { BandLink, Body, Button, CodeField, Message, Screen, Title, useTheme } from '@/ui';

export default function Code() {
  const { api, draft } = useAccount();
  const { space } = useTheme();
  const [signUp] = useState(() => draft.get());
  const [code, setCode] = useState('');
  const [problem, setProblem] = useState<AccountError | 'code' | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const resend = useResendTimer();
  // For an email whose account was made with Google: it can't use a code and a password.
  const google = useGoogleSignIn();
  const refusal = useRefusal();

  // Leaving this step without confirming (back, or the app moving elsewhere) forgets the draft.
  const open = useRef(false);
  useEffect(() => {
    open.current = true;
    return () => {
      open.current = false;
      draft.dropUnconfirmed();
    };
  }, [draft]);

  // Opened without the steps before (the app restarted, which forgets them), or this phone
  // remembers an age refusal: back to the start.
  if (!signUp || refusal.until) return <Redirect href="/" />;

  const confirm = async (typed: string) => {
    const checked = checkCode(typed);
    if (!checked.ok) {
      setProblem('code');
      return;
    }
    setProblem(null);
    setNotice(null);
    setBusy(true);
    // Only this code check lets "Finish signing up" make the account from what was typed.
    draft.confirming(signUp);
    const result = await api.confirmEmail(signUp.email, checked.code, signUp.password);
    setBusy(false);
    // On success the account watcher moves on to "Finish signing up": nothing to do here.
    if (!result.ok) {
      draft.checkFailed(signUp, open.current);
      setProblem(result.error);
    }
  };

  const sendAgain = async () => {
    setProblem(null);
    setNotice(null);
    const sent = await resend.run(() => api.sendSignUpCode(signUp.email));
    if (sent.ok) {
      setCode('');
      setNotice('We sent a new code. Only the newest one works.');
    } else setProblem(sent.error);
  };

  const onChange = (digits: string) => {
    setCode(digits);
    if (problem === 'code' || problem === 'wrong-or-expired-code') setProblem(null);
    if (digits.length === CODE_LENGTH && !busy) void confirm(digits);
  };

  const codeProblem =
    problem === 'code'
      ? codeText
      : problem === 'wrong-or-expired-code'
        ? accountErrorText[problem]
        : null;
  const otherProblem =
    problem && problem !== 'code' && problem !== 'wrong-or-expired-code'
      ? accountErrorText[problem]
      : null;

  return (
    <Screen
      back
      step="2 of 3"
      footer={
        <Button
          label="Continue"
          busy={busy}
          disabled={code.length < CODE_LENGTH}
          onPress={() => void confirm(code)}
        />
      }
    >
      <View style={{ gap: space.sm }}>
        <Title>Enter the code</Title>
        <Body muted>
          We sent a {CODE_LENGTH}-digit code to {signUp.email}. Don’t share it with anyone.
        </Body>
      </View>
      <CodeField
        length={CODE_LENGTH}
        value={code}
        onChange={onChange}
        label="The code from the email"
        error={codeProblem}
        autoFocus
      />
      {otherProblem ? <Message>{otherProblem}</Message> : null}
      {problem === 'google-account' && google.available ? (
        <GoogleRow busy={google.busy} onPress={google.start} />
      ) : null}
      {problem === 'google-account' && google.failure ? <Message>{google.failure}</Message> : null}
      {problem === 'weak-password' ? (
        <Button
          label="Choose another password"
          variant="quiet"
          onPress={() => router.dismissTo('/sign-up/about')}
        />
      ) : null}
      {notice ? <Message tone="info">{notice}</Message> : null}
      <Button
        label={resendLabel(resend.wait)}
        variant="quiet"
        busy={resend.busy}
        disabled={resend.wait > 0}
        onPress={() => void sendAgain()}
      />
      <View style={{ alignItems: 'center' }}>
        <BandLink
          question="Wrong email?"
          action="Change it"
          // Back to the first screen, which keeps the email to correct and forgets the rest.
          onPress={() => router.dismissTo('/')}
        />
      </View>
    </Screen>
  );
}
