// The first screen for someone signed out: signing up, in Gemini's "Structured Flow" (the owner's
// pick of 19 December). Google on Android first, or the email (nothing is sent yet: the next screen,
// About you, asks the name, the date of birth and the password, and only then is a code emailed).
// "Already have an account? Log in" at the bottom.
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { View } from 'react-native';

import { GoogleRow } from '@/features/account/GoogleRow';
import { emailText } from '@/features/account/messages';
import { checkEmail } from '@/features/account/rules';
import { useSignUpFlow } from '@/features/account/sign-up-flow';
import { offersGoogle, useGoogleSignIn } from '@/features/account/use-google-sign-in';
import { NotYet } from '@/features/account/NotYet';
import { useRefusal } from '@/features/account/use-refusal';
import { openLegalPage } from '@/features/legal/open';
import {
  BandLink,
  Body,
  BoxName,
  Button,
  EmailField,
  Logo,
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
  const { signUp, setSignUp, restartSignUp } = useSignUpFlow();
  const { space } = useTheme();
  const refusal = useRefusal();
  const google = useGoogleSignIn();
  const [email, setEmail] = useState(signUp.email ?? '');
  const [problem, setProblem] = useState<string | null>(null);
  // Back on this screen, the sign-up starts again: the later steps' answers are forgotten.
  useFocusEffect(useCallback(() => restartSignUp(), [restartSignUp]));

  const logIn = (
    <BandLink
      question="Already have an account?"
      action="Log in"
      onPress={() => router.push('/log-in')}
    />
  );

  if (!refusal.checked) return <Screen>{null}</Screen>;

  // This phone remembers that someone under 16 was refused.
  if (refusal.until) {
    return (
      <Screen centered>
        <NotYet until={refusal.until}>{logIn}</NotYet>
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
    router.push('/sign-up/about');
  };

  return (
    <Screen>
      <Logo />
      <View style={{ gap: space.sm }}>
        <Title>Create your account</Title>
        <Body muted>One sentence in, one link out for your next meetup.</Body>
      </View>
      {showGoogle ? (
        <View style={{ gap: space.md }}>
          <GoogleRow busy={google.busy} onPress={google.start} />
          {google.failure ? <Message>{google.failure}</Message> : null}
          <OrDivider />
        </View>
      ) : null}
      <View style={{ gap: space.md }}>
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
              returnKeyType="next"
              onSubmitEditing={next}
            />
          </View>
        </View>
        <Button label="Continue" disabled={email.trim() === '' || google.busy} onPress={next} />
      </View>
      <Small center>
        We use your email only for your account.{' '}
        <TextLink onPress={() => openLegalPage('privacy')}>Privacy Policy</TextLink>
      </Small>
      <View style={{ alignItems: 'center' }}>{logIn}</View>
    </Screen>
  );
}
