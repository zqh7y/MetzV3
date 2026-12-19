// What the organiser likes to do, chosen from Metz's fixed list (interests.ts): the main screen
// suggests what to do together from it. Shown once in place of the main screen to an account that was
// never asked (right after signing up, and once after logging in for accounts made before), with
// "Skip for now", which saves an empty list so it isn't asked again; and from the account screen to
// change them (`first` false: Back and "Save"). The owner's decisions of 18 December. Since 19 December
// in Gemini's "Structured Flow": the last of the sign-up's three steps ("3 of 3"), straight after the
// code, and the chosen interests near-black with white words, without their emoji.
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Body, Button, Chip, Message, Screen, Title, useTheme } from '@/ui';

import type { AccountError } from './api';
import { useAccount } from './AccountProvider';
import { AccountUnavailable } from './AccountUnavailable';
import { INTERESTS, type InterestId, tidyInterests } from './interests';
import { accountErrorText } from './messages';

export function InterestsScreen({ first }: { first: boolean }) {
  const { state } = useAccount();
  if (state.status === 'unavailable') return <AccountUnavailable back={!first} />;
  if (state.status !== 'ready') return <Screen back={!first}>{null}</Screen>;
  // The form starts from the saved interests only once they are loaded, so "Save" can never write
  // an empty list over them.
  return <InterestsForm first={first} saved={state.account.interests ?? []} />;
}

function InterestsForm({ first, saved }: { first: boolean; saved: InterestId[] }) {
  const { api, refresh } = useAccount();
  const { space } = useTheme();
  const [chosen, setChosen] = useState<InterestId[]>(saved);
  const [busy, setBusy] = useState<'save' | 'skip' | null>(null);
  const [failure, setFailure] = useState<AccountError | null>(null);

  const changed = chosen.join() !== saved.join();
  const toggle = (id: InterestId) => {
    setFailure(null);
    setChosen((now) =>
      now.includes(id) ? now.filter((other) => other !== id) : (tidyInterests([...now, id]) ?? []),
    );
  };
  const save = async (list: InterestId[], which: 'save' | 'skip') => {
    setFailure(null);
    setBusy(which);
    const result = await api.setInterests(list);
    if (result.ok) await refresh();
    setBusy(null);
    if (!result.ok) setFailure(result.error);
    // The first time, the main screen takes this one's place by itself once the account has its
    // interests.
    else if (!first) router.back();
  };

  return (
    <Screen
      back={!first}
      step={first ? '3 of 3' : undefined}
      footer={
        <Button
          label={first ? 'Continue' : 'Save'}
          busy={busy === 'save'}
          disabled={busy !== null || (first ? chosen.length === 0 : !changed)}
          onPress={() => void save(chosen, 'save')}
        />
      }
    >
      <View style={{ gap: space.sm }}>
        <Title>{first ? 'What do you like to do?' : 'Your interests'}</Title>
        <Body muted>
          {first
            ? 'Pick a few so Metz can suggest ideas on your main screen. Only you see them, and you can change them any time in your account.'
            : 'Metz suggests what to do together from these. Only you see them.'}
        </Body>
      </View>
      <View role="group" aria-label="Interests" style={[styles.chips, { gap: space.sm }]}>
        {INTERESTS.map((interest) => (
          <Chip
            key={interest.id}
            label={interest.label}
            multiple
            dark
            selected={chosen.includes(interest.id)}
            onPress={() => toggle(interest.id)}
          />
        ))}
      </View>
      {failure ? <Message>{accountErrorText[failure]}</Message> : null}
      {first ? (
        <Button
          label="Skip for now"
          variant="quiet"
          busy={busy === 'skip'}
          disabled={busy !== null}
          onPress={() => void save([], 'skip')}
        />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap' },
});
