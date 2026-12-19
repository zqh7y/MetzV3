// Logging in, in Gemini's "Structured Flow" (the owner's pick of 19 December): email and password,
// or Google on Android under "or". "Forgot password?" starts a reset with the email typed here. "New
// to Metz? Sign up" at the bottom.
import { router, useCanGoBack } from 'expo-router';
import { useRef, useState } from 'react';
import type { TextInputInstance } from 'react-native';
import { View } from 'react-native';

import type { AccountError } from '@/features/account/api';
import { useAccount } from '@/features/account/AccountProvider';
import { GoogleRow } from '@/features/account/GoogleRow';
import { accountErrorText, emailText } from '@/features/account/messages';
import { checkEmail } from '@/features/account/rules';
import { useSignUpFlow } from '@/features/account/sign-up-flow';
import { offersGoogle, useGoogleSignIn } from '@/features/account/use-google-sign-in';
import { useRefusal } from '@/features/account/use-refusal';
import {
  BandLink,
  Body,
  BoxName,
  Button,
  EmailField,
  Field,
  Logo,
  Message,
  OrDivider,
  Screen,
  TextLink,
  Title,
  useTheme,
} from '@/ui';
import { preview } from '@/ui/preview';

export default function LogIn() {
  const { api } = useAccount();
  const { setReset } = useSignUpFlow();
  const { space } = useTheme();
  const canGoBack = useCanGoBack();
  const refusal = useRefusal();
  const google = useGoogleSignIn();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [problems, setProblems] = useState<{ email?: string; password?: string }>({});
  const [failure, setFailure] = useState<AccountError | null>(null);
  const [busy, setBusy] = useState(false);
  const passwordField = useRef<TextInputInstance>(null);

  // The sign-up screen is under this one, or not (a web address opened directly).
  const toSignUp = () => (canGoBack ? router.back() : router.replace('/'));
  const showGoogle = google.available || (preview.google && offersGoogle(true, refusal));

  const logIn = async () => {
    setFailure(null);
    const checked = checkEmail(email);
    setProblems({
      email: checked.ok ? undefined : emailText,
      password: password === '' ? 'Enter your password.' : undefined,
    });
    if (!checked.ok || password === '') return;
    setBusy(true);
    const result = await api.signIn(checked.email, password);
    setBusy(false);
    // On success the account watcher opens the account: nothing to do here.
    if (!result.ok) setFailure(result.error);
  };

  const forgot = () => {
    const checked = checkEmail(email);
    setReset({ email: checked.ok ? checked.email : undefined });
    router.push('/reset-password');
  };

  return (
    <Screen>
      <Logo />
      <Title>Log in</Title>
      <View style={{ gap: space.md }}>
        <View style={{ gap: space.md }}>
          <View style={{ gap: space.sm }}>
            <BoxName>Email</BoxName>
            <EmailField
              value={email}
              onChangeText={(text) => {
                setEmail(text);
                if (problems.email) setProblems((now) => ({ ...now, email: undefined }));
              }}
              error={problems.email}
              returnKeyType="next"
              onSubmitEditing={() => passwordField.current?.focus()}
            />
          </View>
          <View style={{ gap: space.sm }}>
            <BoxName>Password</BoxName>
            <Field
              ref={passwordField}
              label="Password"
              password
              value={password}
              onChangeText={(text) => {
                setPassword(text);
                if (problems.password) setProblems((now) => ({ ...now, password: undefined }));
              }}
              error={problems.password}
              autoComplete="current-password"
              textContentType="password"
              autoCapitalize="none"
              returnKeyType="go"
              onSubmitEditing={() => void logIn()}
            />
          </View>
        </View>
        <Body style={{ textAlign: 'right' }}>
          <TextLink onPress={forgot}>Forgot password?</TextLink>
        </Body>
        {failure ? <Message>{accountErrorText[failure]}</Message> : null}
        <Button
          label="Log in"
          busy={busy}
          disabled={email.trim() === '' || password === '' || google.busy}
          onPress={() => void logIn()}
        />
      </View>
      {showGoogle ? (
        <View style={{ gap: space.md }}>
          <OrDivider />
          <GoogleRow busy={google.busy} disabled={busy} onPress={google.start} />
          {google.failure ? <Message>{google.failure}</Message> : null}
        </View>
      ) : null}
      <View style={{ alignItems: 'center' }}>
        <BandLink question="New to Metz?" action="Sign up" onPress={toSignUp} />
      </View>
    </Screen>
  );
}
