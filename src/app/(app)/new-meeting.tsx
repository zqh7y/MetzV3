// A new meeting from one sentence, in the owner's pick "A Soft and rounded" (18 December). Not built
// yet: the AI that fills in the meeting is phase 3 of docs/project/plan-v1.md, and waits for the
// owner's go. The box is here so the screen can be seen; "Create meeting" only says it's coming.
// What's typed stays on this screen: it is never saved or sent anywhere, and it's forgotten when the
// screen closes. The box never takes its text from the address, so a forwarded link can't write a
// meeting.
import { useState } from 'react';

import { useAccount } from '@/features/account/AccountProvider';
import { AccountUnavailable } from '@/features/account/AccountUnavailable';
import { Body, Button, Field, Message, Screen, Title } from '@/ui';

export default function NewMeeting() {
  const { state } = useAccount();
  const [sentence, setSentence] = useState('');
  const [pressed, setPressed] = useState(false);

  if (state.status === 'unavailable') return <AccountUnavailable back />;
  if (state.status !== 'ready')
    return (
      <Screen back soft>
        {null}
      </Screen>
    );

  return (
    <Screen
      back
      soft
      footer={
        <Button
          label="Create meeting"
          size="large"
          disabled={sentence.trim() === ''}
          onPress={() => setPressed(true)}
        />
      }
    >
      <Title display>New meeting</Title>
      <Body muted lead>
        Say it in one sentence. We fill in the rest, and you check it before posting.
      </Body>
      <Field
        label="Describe your meeting in one sentence"
        example="Dinner with friends at Sokolov 80, Holon, at 19:30. Bring 50 shekels."
        hint="Where, when, what to bring, any rules."
        card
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
