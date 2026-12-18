// A new meeting from one sentence. Not built yet: the AI that fills in the meeting is phase 3 of
// docs/project/plan-v1.md, and waits for the owner's go. The box is here so the screen can be seen;
// "Create meeting" only says it's coming. What's typed stays on this screen: it is never saved or
// sent anywhere, and it's forgotten when the screen closes.
import { useState } from 'react';

import { useAccount } from '@/features/account/AccountProvider';
import { AccountUnavailable } from '@/features/account/AccountUnavailable';
import { Button, Field, Message, Screen, Title } from '@/ui';

export default function NewMeeting() {
  const { state } = useAccount();
  const [sentence, setSentence] = useState('');
  const [pressed, setPressed] = useState(false);

  if (state.status === 'unavailable') return <AccountUnavailable back />;
  if (state.status !== 'ready') return <Screen back>{null}</Screen>;

  return (
    <Screen
      back
      footer={
        <Button
          label="Create meeting"
          disabled={sentence.trim() === ''}
          onPress={() => setPressed(true)}
        />
      }
    >
      <Title>New meeting</Title>
      <Field
        label="Describe your meeting in one sentence"
        value={sentence}
        onChangeText={(text) => {
          setSentence(text);
          setPressed(false);
        }}
        multiline
        autoFocus
        autoCapitalize="sentences"
        autoCorrect
      />
      {pressed ? <Message tone="info">Coming soon.</Message> : null}
    </Screen>
  );
}
