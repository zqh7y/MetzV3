// Signing up, step 2: the date of birth. Someone under 16 is stopped here, before anything is sent,
// and this phone remembers it (age-refusal.ts). The date is kept in memory for the database's own
// check when the account is made, and never stored.
import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { birthDateText } from '@/features/account/messages';
import { checkBirthDate } from '@/features/account/rules';
import { useSignUpFlow } from '@/features/account/sign-up-flow';
import { birthDateOf, type DateParts, useRefusal } from '@/features/account/use-refusal';
import { Body, Button, DateField, Screen, Title, useTheme } from '@/ui';

export default function Birthday() {
  const { signUp, setSignUp, clearSignUp } = useSignUpFlow();
  const { space } = useTheme();
  const refusal = useRefusal();
  const saved = signUp.birthDate;
  const [birth, setBirth] = useState<DateParts>(
    saved
      ? { day: String(saved.day), month: String(saved.month), year: String(saved.year) }
      : { day: '', month: '', year: '' },
  );
  const [problem, setProblem] = useState<string | null>(null);

  // Opened without the first step (a web address opened directly, or the page reloaded), or this
  // phone remembers an age refusal: back to the first screen.
  if (!signUp.email || refusal.until) return <Redirect href="/" />;

  const next = async () => {
    const checked = checkBirthDate(birth);
    if (!checked.ok && checked.problem === 'too-young') {
      // Nothing is sent. The first screen now says "Not yet", and the steps forget the email, so
      // opening a later step's address can't carry on.
      await refusal.refuse(birthDateOf(birth));
      router.dismissTo('/');
      clearSignUp();
      return;
    }
    if (!checked.ok) {
      setProblem(birthDateText[checked.problem]);
      return;
    }
    setProblem(null);
    setSignUp({ birthDate: birthDateOf(birth) });
    router.push('/sign-up/password');
  };

  const empty = birth.day === '' || birth.month === '' || birth.year === '';

  return (
    <Screen
      back
      footer={
        <Button label="Continue" disabled={empty || !refusal.checked} onPress={() => void next()} />
      }
    >
      <View style={{ gap: space.sm }}>
        <Title>When’s your birthday?</Title>
        <Body muted>Used only to check your age. Never stored or shown.</Body>
      </View>
      <DateField
        value={birth}
        onChange={(value) => {
          setBirth(value);
          if (problem) setProblem(null);
        }}
        error={problem}
        autoFocus
      />
    </Screen>
  );
}
