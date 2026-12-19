// A forgotten password, step 2 of 2 (Gemini's "Structured Flow", the owner's pick of 19 December):
// the emailed code and the new password together. They are sent together
// (api.confirmPasswordReset): the code signs the person in, the new password is set, and the account
// is logged out everywhere else, so the code alone never signs anyone in on this phone. Both are kept
// only on this screen, in memory: leaving it (Back, the app closing) forgets them, so nobody can come
// back later and set a password with someone else's code. The words say the same thing whether or not
// the email has an account.
import { Redirect, useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { type TextInputInstance, View } from 'react-native';

import type { AccountError } from '@/features/account/api';
import { useAccount } from '@/features/account/AccountProvider';
import { GoogleRow } from '@/features/account/GoogleRow';
import { accountErrorText, codeText, passwordText } from '@/features/account/messages';
import { CODE_LENGTH, checkCode, checkPassword, PASSWORD_MIN } from '@/features/account/rules';
import { useSignUpFlow } from '@/features/account/sign-up-flow';
import { useGoogleSignIn } from '@/features/account/use-google-sign-in';
import { resendLabel, useResendTimer } from '@/features/account/use-resend-timer';
import { Body, BoxName, Button, CodeField, Field, Message, Screen, Title, useTheme } from '@/ui';

type Problems = Partial<Record<'code' | 'password', string>>;

export default function ResetCode() {
  const { api } = useAccount();
  const { reset } = useSignUpFlow();
  const { space } = useTheme();
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [problems, setProblems] = useState<Problems>({});
  const [notice, setNotice] = useState<string | null>(null);
  const [failure, setFailure] = useState<AccountError | null>(null);
  const [busy, setBusy] = useState(false);
  const resend = useResendTimer();
  const passwordBox = useRef<TextInputInstance>(null);
  // For an email whose account was made with Google: it has no password to reset.
  const google = useGoogleSignIn();
  useFocusEffect(
    useCallback(
      () => () => {
        setCode('');
        setPassword('');
      },
      [],
    ),
  );

  const email = reset.email;
  if (!email) return <Redirect href="/reset-password" />;

  const save = async () => {
    // The keyboard's Enter calls this too: the same limit as the button.
    if (busy) return;
    setFailure(null);
    setNotice(null);
    const checkedCode = checkCode(code);
    const checkedPassword = checkPassword(password);
    setProblems({
      code: checkedCode.ok ? undefined : codeText,
      password: checkedPassword.ok ? undefined : passwordText[checkedPassword.problem],
    });
    if (!checkedCode.ok || !checkedPassword.ok) return;
    setBusy(true);
    const result = await api.confirmPasswordReset(email, checkedCode.code, password);
    setBusy(false);
    // On success the account watcher signs the person in: nothing to do here.
    if (result.ok) return;
    if (result.error === 'wrong-or-expired-code') {
      // The code is wrong or old: empty boxes for the right one, the password kept on screen.
      setCode('');
      setProblems({ code: accountErrorText[result.error] });
      return;
    }
    // Any other answer may come after the code worked (the server refused the password, the
    // connection dropped), which uses it up: empty boxes, so the next try isn't the used code.
    setCode('');
    if (result.error === 'weak-password' || result.error === 'same-password') {
      setProblems({ password: accountErrorText[result.error] });
      return;
    }
    setFailure(result.error);
  };

  const sendAgain = async () => {
    setProblems({});
    setNotice(null);
    setFailure(null);
    const sent = await resend.run(() => api.requestPasswordReset(email));
    if (sent.ok) {
      setCode('');
      setNotice('We sent a new code. Only the newest one works.');
    } else setFailure(sent.error);
  };

  return (
    <Screen
      back
      footer={
        <Button
          label="Save and log in"
          busy={busy}
          disabled={code.length < CODE_LENGTH || password === ''}
          onPress={() => void save()}
        />
      }
    >
      <View style={{ gap: space.sm }}>
        <Title>Create a new password</Title>
        <Body muted>
          Enter the code we sent to {email} if it has an account. Don’t share it with anyone.
        </Body>
      </View>
      <View style={{ gap: space.md }}>
        <View style={{ gap: space.sm }}>
          <BoxName>{`${CODE_LENGTH}-digit code`}</BoxName>
          <CodeField
            length={CODE_LENGTH}
            value={code}
            onChange={(digits) => {
              setCode(digits);
              if (problems.code) setProblems((now) => ({ ...now, code: undefined }));
              // All the digits typed: on to the new password.
              if (digits.length === CODE_LENGTH) passwordBox.current?.focus();
            }}
            label="The code from the email"
            error={problems.code}
            autoFocus
          />
        </View>
        {notice ? <Message tone="info">{notice}</Message> : null}
        <Button
          label={resendLabel(resend.wait)}
          variant="quiet"
          busy={resend.busy}
          disabled={resend.wait > 0}
          onPress={() => void sendAgain()}
        />
      </View>
      <View style={{ gap: space.md }}>
        <View style={{ gap: space.sm }}>
          <BoxName>New password</BoxName>
          <Field
            ref={passwordBox}
            label="New password"
            password
            value={password}
            onChangeText={(text) => {
              setPassword(text);
              if (problems.password) setProblems((now) => ({ ...now, password: undefined }));
            }}
            error={problems.password}
            hint={`${PASSWORD_MIN}+ characters, with a letter and a digit.`}
            autoComplete="new-password"
            textContentType="newPassword"
            autoCapitalize="none"
            returnKeyType="done"
            onSubmitEditing={() => void save()}
          />
        </View>
      </View>
      {failure ? <Message>{accountErrorText[failure]}</Message> : null}
      {failure === 'google-account' && google.available ? (
        <GoogleRow busy={google.busy} onPress={google.start} />
      ) : null}
      {failure === 'google-account' && google.failure ? <Message>{google.failure}</Message> : null}
    </Screen>
  );
}
