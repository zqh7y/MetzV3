// One of the organiser's meetings: everything it says, and Edit and Delete. The link to share comes
// with phase 4 of docs/project/plan-v1.md. When it has an address but no map point yet, the server
// is asked to find one (once per meeting and address while the app runs). The id in the address only picks which of their own
// meetings to show: row level security shows no one else's.
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { View } from 'react-native';

import { useAccount } from '@/features/account/AccountProvider';
import { AccountUnavailable } from '@/features/account/AccountUnavailable';
import { deleteMeeting, loadMeeting, locateOnce, type Meeting } from '@/features/meetings/api';
import { problemMessage } from '@/features/meetings/messages';
import { describeWhen, isUpcoming } from '@/features/meetings/when';
import { Body, Button, Heading, Loading, Message, Screen, Small, Title, useTheme } from '@/ui';

export default function MeetingScreen() {
  const { state } = useAccount();
  const { space } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [meeting, setMeeting] = useState<Meeting | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const ready = state.status === 'ready';

  useFocusEffect(
    useCallback(() => {
      if (!ready || typeof id !== 'string') return;
      let live = true;
      void loadMeeting(id).then(async (result) => {
        if (!live) return;
        if (!result.ok) return setProblem(problemMessage(result.problem, 'load'));
        setMeeting(result.value);
        const m = result.value;
        if (
          m.address &&
          m.lat === null &&
          isUpcoming(m.starts_at) &&
          (await locateOnce(m.id, m.address))
        ) {
          const again = await loadMeeting(m.id);
          if (live && again.ok) setMeeting(again.value);
        }
      });
      return () => {
        live = false;
      };
    }, [id, ready]),
  );

  if (state.status === 'unavailable') return <AccountUnavailable back />;
  if (!meeting)
    return problem ? (
      <Screen back>
        <Message>{problem}</Message>
      </Screen>
    ) : (
      <Loading />
    );

  const upcoming = isUpcoming(meeting.starts_at);
  const section = (heading: string, text: string | null) =>
    text ? (
      <View style={{ gap: space.xs }}>
        <Heading>{heading}</Heading>
        <Body>{text}</Body>
      </View>
    ) : null;

  return (
    <Screen
      back
      footer={
        <View style={{ gap: space.sm }}>
          {upcoming ? (
            <Button
              label="Edit"
              variant="secondary"
              disabled={deleting}
              onPress={() =>
                router.push({ pathname: '/edit-meeting/[id]', params: { id: meeting.id } })
              }
            />
          ) : null}
          <Button
            label={confirming ? 'Tap again to delete it for good' : 'Delete meeting'}
            variant="danger"
            busy={deleting}
            onPress={async () => {
              if (!confirming) return setConfirming(true);
              setDeleting(true);
              const result = await deleteMeeting(meeting.id);
              setDeleting(false);
              if (!result.ok) return setProblem(problemMessage(result.problem, 'delete'));
              router.back();
            }}
          />
        </View>
      }
    >
      <Title>{meeting.title}</Title>
      <Body muted lead>
        {describeWhen(meeting.starts_at, meeting.time_zone)}
      </Body>
      {section('Place', [meeting.place_name, meeting.address].filter(Boolean).join('\n') || null)}
      {section('What it is', meeting.description)}
      {section('Notes', meeting.notes)}
      {section('Summary for guests, written by AI', meeting.summary)}
      <Small>
        {upcoming
          ? 'Sharing the link with guests comes in the next update.'
          : 'This meeting is over. It is deleted 30 days after it started.'}
      </Small>
      {problem ? <Message>{problem}</Message> : null}
    </Screen>
  );
}
