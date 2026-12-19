// Signing up, step 1 of 3 after the email (Gemini's "Structured Flow", the owner's pick of 19
// December): the name and the date of birth, the password, and the terms, on one screen. Someone under
// 16 is stopped here, before anything is sent, and this phone remembers it (age-refusal.ts). Then
// Supabase emails a code. Everything typed waits in memory (never saved) until the code is typed, and
// the database checks it all again. The password is never filled in from memory and empties when the
// step is left, so going back shows an empty field and nobody can "Show" what someone else typed.
import { Redirect, router, useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { View } from 'react-native';

import { useAccount } from '@/features/account/AccountProvider';
import {
  accountErrorText,
  birthDateText,
  displayNameText,
  passwordText,
  termsText,
} from '@/features/account/messages';
import {
  checkBirthDate,
  checkDisplayName,
  checkPassword,
  PASSWORD_MIN,
} from '@/features/account/rules';
import { useSignUpFlow } from '@/features/account/sign-up-flow';
import { birthDateOf, type DateParts, useRefusal } from '@/features/account/use-refusal';
import { openLegalPage } from '@/features/legal/open';
import {
  Body,
  BoxName,
  Button,
  Checkbox,
  DateField,
  Field,
  Message,
  Screen,
  Small,
  TextLink,
  Title,
  useTheme,
} from '@/ui';

type Problems = Partial<Record<'name' | 'birth' | 'password' | 'terms', string>>;

export default function AboutYou() {
  const { api, draft } = useAccount();
  const { signUp, setSignUp, clearSignUp } = useSignUpFlow();
  const refusal = useRefusal();
  const { space } = useTheme();
  const saved = signUp.birthDate;
  const [name, setName] = useState(signUp.displayName ?? '');
  const [birth, setBirth] = useState<DateParts>(
    saved
      ? { day: String(saved.day), month: String(saved.month), year: String(saved.year) }
      : { day: '', month: '', year: '' },
  );
  const [password, setPassword] = useState('');
  const [accepted, setAccepted] = useState(false);
  const [problems, setProblems] = useState<Problems>({});
  const [failure, setFailure] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // Whether this step is still the one showing: Back while the code is being sent must not carry on.
  const showing = useRef(true);
  useFocusEffect(
    useCallback(() => {
      showing.current = true;
      return () => {
        showing.current = false;
        setPassword('');
      };
    }, []),
  );

  const { email } = signUp;
  // Opened without the email (a web address opened directly, or the page reloaded), or this phone
  // remembers an age refusal: back to the first screen.
  if (!email || refusal.until) return <Redirect href="/" />;

  const clear = (which: keyof Problems) => {
    if (problems[which]) setProblems((now) => ({ ...now, [which]: undefined }));
  };

  const submit = async () => {
    // The keyboard's Enter calls this too: the same limits as the button.
    if (busy || !refusal.checked) return;
    setFailure(null);
    const checkedBirth = checkBirthDate(birth);
    if (!checkedBirth.ok && checkedBirth.problem === 'too-young') {
      // Nothing is sent. The first screen now says "Not yet", and the steps forget the email, so
      // opening a later step's address can't carry on.
      await refusal.refuse(birthDateOf(birth));
      router.dismissTo('/');
      clearSignUp();
      return;
    }
    const checkedName = checkDisplayName(name);
    const checkedPassword = checkPassword(password);
    setProblems({
      name: checkedName.ok ? undefined : displayNameText[checkedName.problem],
      birth: checkedBirth.ok ? undefined : birthDateText[checkedBirth.problem],
      password: checkedPassword.ok ? undefined : passwordText[checkedPassword.problem],
      terms: accepted ? undefined : termsText,
    });
    if (!checkedName.ok || !checkedBirth.ok || !checkedPassword.ok || !accepted) return;
    const birthDate = birthDateOf(birth);
    setSignUp({ displayName: checkedName.name, birthDate });
    setBusy(true);
    const sent = await api.sendSignUpCode(email);
    setBusy(false);
    if (!showing.current) return;
    if (!sent.ok) {
      setFailure(accountErrorText[sent.error]);
      return;
    }
    // For "Finish signing up", which makes the account once the code has confirmed the email.
    draft.set({ email, password, displayName: checkedName.name, birthDate });
    router.push('/sign-up/code');
  };

  const empty =
    name.trim() === '' ||
    birth.day === '' ||
    birth.month === '' ||
    birth.year === '' ||
    password === '';

  return (
    <Screen
      back
      step="1 of 3"
      footer={
        <Button
          label="Continue"
          busy={busy}
          disabled={empty || !refusal.checked}
          onPress={() => void submit()}
        />
      }
    >
      <Title>About you</Title>
      <View style={{ gap: space.md }}>
        <View style={{ gap: space.sm }}>
          <BoxName>Name</BoxName>
          <Field
            label="Your name"
            example="e.g. Dana Levi"
            value={name}
            onChangeText={(text) => {
              setName(text);
              clear('name');
            }}
            error={problems.name}
            hint="Shown to anyone with your meeting’s link."
            autoComplete="name"
            textContentType="name"
            autoCapitalize="words"
            autoFocus
            returnKeyType="next"
          />
        </View>
        <View style={{ gap: space.sm }}>
          <BoxName>Birthday</BoxName>
          <DateField
            value={birth}
            onChange={(value) => {
              setBirth(value);
              clear('birth');
            }}
            error={problems.birth}
          />
          <Small>Used only to check your age. Never stored or shown.</Small>
        </View>
      </View>
      <View style={{ gap: space.md }}>
        <View style={{ gap: space.sm }}>
          <BoxName>Password</BoxName>
          <Field
            label="Password"
            password
            value={password}
            onChangeText={(text) => {
              setPassword(text);
              clear('password');
            }}
            error={problems.password}
            hint={`${PASSWORD_MIN}+ characters, with a letter and a digit.`}
            autoComplete="new-password"
            textContentType="newPassword"
            autoCapitalize="none"
            returnKeyType="done"
            onSubmitEditing={() => void submit()}
          />
        </View>
      </View>
      <View style={{ gap: space.md }}>
        <Checkbox
          checked={accepted}
          onChange={(value) => {
            setAccepted(value);
            if (value) clear('terms');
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
        <Small>
          Read our <TextLink onPress={() => openLegalPage('privacy')}>Privacy Policy</TextLink>.
        </Small>
      </View>
      {failure ? <Message>{failure}</Message> : null}
    </Screen>
  );
}
