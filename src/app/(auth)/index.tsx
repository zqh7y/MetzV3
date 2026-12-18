// The first screen for someone signed out: signing up. The email first (nothing is sent yet: the
// next steps ask the date of birth, the password and the name, and only then is a code emailed), or
// Google on Android. "Log in" is in the band at the bottom.
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { View } from 'react-native';

import { GoogleRow } from '@/features/account/GoogleRow';
import { emailText } from '@/features/account/messages';
import { checkEmail } from '@/features/account/rules';
import { useSignUpFlow } from '@/features/account/sign-up-flow';
import { offersGoogle, useGoogleSignIn } from '@/features/account/use-google-sign-in';
import { dateInWords, useRefusal } from '@/features/account/use-refusal';
import { openLegalPage } from '@/features/legal/open';
import {
  BandLink,
  Body,
  Button,
  EmailField,
  Message,
  OrDivider,
  Screen,
  Small,
  TextLink,
  Title,
  useTheme,
} from '@/ui';
import { preview } from '@/ui/preview';

export default function SignUp() {
  const { signUp, setSignUp, restartSignUp, forgetResetCode } = useSignUpFlow();
  const { space } = useTheme();
  const refusal = useRefusal();
  const google = useGoogleSignIn();
  const [email, setEmail] = useState(signUp.email ?? '');
  const [problem, setProblem] = useState<string | null>(null);
  // Back on this screen, the sign-up starts again: the later steps' answers are forgotten, and so
  // is a password reset's code.
  useFocusEffect(
    useCallback(() => {
      restartSignUp();
      forgetResetCode();
    }, [restartSignUp, forgetResetCode]),
  );

  const band = (
    <BandLink
      question="Already have an account?"
      action="Log in"
      onPress={() => router.push('/log-in')}
    />
  );

  if (!refusal.checked) return <Screen band={band}>{null}</Screen>;

  // This phone remembers that someone under 16 was refused.
  if (refusal.until) {
    return (
      <Screen band={band} centered>
        <View style={{ gap: space.md }}>
          <Title center>Not yet</Title>
          <Body muted center>
            You can make a Metz account from {dateInWords(refusal.until)}. Meetings shared with you
            open without one.
          </Body>
        </View>
      </Screen>
    );
  }

  // Google's row: where this phone has Google sign-in, or in development with ?google=1 to see it.
  const showGoogle = google.available || (preview.google && offersGoogle(true, refusal));

  const next = () => {
    const checked = checkEmail(email);
    if (!checked.ok) {
      setProblem(emailText);
      return;
    }
    setProblem(null);
    setSignUp({ email: checked.email });
    router.push('/sign-up/birthday');
  };

  return (
    <Screen band={band}>
      <View style={{ paddingTop: space.xl }}>
        <Title center>Sign up for Metz</Title>
      </View>
      <View style={{ gap: space.md }}>
        <EmailField
          value={email}
          onChangeText={(text) => {
            setEmail(text);
            if (problem) setProblem(null);
          }}
          error={problem}
          returnKeyType="next"
          onSubmitEditing={next}
        />
        <Button label="Continue" disabled={email.trim() === '' || google.busy} onPress={next} />
      </View>
      {showGoogle ? (
        <View style={{ gap: space.md }}>
          <OrDivider />
          <GoogleRow busy={google.busy} onPress={google.start} />
          {google.failure ? <Message>{google.failure}</Message> : null}
        </View>
      ) : null}
      <Small center>
        We use your email only for your account.{' '}
        <TextLink onPress={() => openLegalPage('privacy')}>Privacy Policy</TextLink>
      </Small>
    </Screen>
  );
}
