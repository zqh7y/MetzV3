// Signing up, step 3: the password. Kept in memory only; it is set after the emailed code, on the
// code screen (api.confirmEmail).
import { Redirect, router } from 'expo-router';
import { useState } from 'react';

import { passwordText } from '@/features/account/messages';
import { checkPassword, PASSWORD_MIN } from '@/features/account/rules';
import { useSignUpFlow } from '@/features/account/sign-up-flow';
import { useRefusal } from '@/features/account/use-refusal';
import { Button, Field, Screen, Title } from '@/ui';

export default function Password() {
  const { signUp, setSignUp } = useSignUpFlow();
  const refusal = useRefusal();
  const [password, setPassword] = useState(signUp.password ?? '');
  const [problem, setProblem] = useState<string | null>(null);

  // Opened without the steps before, or this phone remembers an age refusal: back to the start.
  if (!signUp.email || !signUp.birthDate || refusal.until) return <Redirect href="/" />;

  const next = () => {
    const checked = checkPassword(password);
    if (!checked.ok) {
      setProblem(passwordText[checked.problem]);
      return;
    }
    setProblem(null);
    setSignUp({ password });
    router.push('/sign-up/name');
  };

  return (
    <Screen back footer={<Button label="Continue" disabled={password === ''} onPress={next} />}>
      <Title>Create a password</Title>
      <Field
        label="Password"
        password
        value={password}
        onChangeText={(text) => {
          setPassword(text);
          if (problem) setProblem(null);
        }}
        error={problem}
        hint={`At least ${PASSWORD_MIN} characters, with letters and digits.`}
        autoComplete="new-password"
        textContentType="newPassword"
        autoCapitalize="none"
        autoFocus
        returnKeyType="next"
        onSubmitEditing={next}
      />
    </Screen>
  );
}
