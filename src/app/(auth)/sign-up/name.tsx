// Signing up, step 4: the name, and the terms, which have to be accepted before the account is made.
// Then Supabase emails a code. Everything typed so far waits in memory (never saved) until the code is
// typed, and the database checks it all again.
import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { useAccount } from '@/features/account/AccountProvider';
import { accountErrorText, displayNameText, termsText } from '@/features/account/messages';
import { checkDisplayName } from '@/features/account/rules';
import { useSignUpFlow } from '@/features/account/sign-up-flow';
import { useRefusal } from '@/features/account/use-refusal';
import { openLegalPage } from '@/features/legal/open';
import { Body, Button, Checkbox, Field, Message, Screen, TextLink, Title, useTheme } from '@/ui';

export default function Name() {
  const { api, draft } = useAccount();
  const { signUp, setSignUp } = useSignUpFlow();
  const refusal = useRefusal();
  const { space } = useTheme();
  const [name, setName] = useState(signUp.displayName ?? '');
  const [accepted, setAccepted] = useState(false);
  const [problems, setProblems] = useState<{ name?: string; terms?: string }>({});
  const [failure, setFailure] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const { email, birthDate, password } = signUp;
  // Opened without the steps before, or this phone remembers an age refusal: back to the start.
  if (!email || !birthDate || !password || refusal.until) return <Redirect href="/" />;

  const submit = async () => {
    setFailure(null);
    const checked = checkDisplayName(name);
    setProblems({
      name: checked.ok ? undefined : displayNameText[checked.problem],
      terms: accepted ? undefined : termsText,
    });
    if (!checked.ok || !accepted) return;
    setSignUp({ displayName: checked.name });
    setBusy(true);
    const sent = await api.sendSignUpCode(email);
    setBusy(false);
    if (!sent.ok) {
      setFailure(accountErrorText[sent.error]);
      return;
    }
    // For "Finish signing up", which makes the account once the code has confirmed the email.
    draft.set({ email, password, displayName: checked.name, birthDate });
    router.push('/sign-up/code');
  };

  return (
    <Screen
      back
      footer={
        <Button
          label="Sign up"
          busy={busy}
          disabled={name.trim() === '' || !refusal.checked}
          onPress={() => void submit()}
        />
      }
    >
      <View style={{ gap: space.sm }}>
        <Title>What’s your name?</Title>
        <Body muted>Shown to anyone with your meeting’s link.</Body>
      </View>
      <Field
        label="Your name"
        value={name}
        onChangeText={(text) => {
          setName(text);
          if (problems.name) setProblems((now) => ({ ...now, name: undefined }));
        }}
        error={problems.name}
        autoComplete="name"
        textContentType="name"
        autoCapitalize="words"
        autoFocus
        returnKeyType="done"
        onSubmitEditing={() => void submit()}
      />
      <View style={{ gap: space.md }}>
        <Checkbox
          checked={accepted}
          onChange={(value) => {
            setAccepted(value);
            if (value) setProblems((now) => ({ ...now, terms: undefined }));
          }}
          accessibilityLabel="I agree to the Terms of Use and the Community Guidelines"
          error={problems.terms}
        >
          <Body>
            I agree to the <TextLink onPress={() => openLegalPage('terms')}>Terms of Use</TextLink>{' '}
            and the{' '}
            <TextLink onPress={() => openLegalPage('guidelines')}>Community Guidelines</TextLink>.
          </Body>
        </Checkbox>
      </View>
      {failure ? <Message>{failure}</Message> : null}
    </Screen>
  );
}
