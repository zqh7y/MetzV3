// One of the organiser's meetings: its title and kind, then the same ticket as the main screen's Next
// up (Ticket.tsx; since 19 December, the owner's ask): the time big, the day, how soon, and the place's
// name and address; then the summary for guests, marked "Written by AI" while it is the AI's own
// words; and Edit and Delete. The link to share comes with phase 4 of docs/project/plan-v1.md. The id
// in the address only picks which of their own meetings to show: row level security shows no one
// else's.
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { View } from 'react-native';

import { useAccount } from '@/features/account/AccountProvider';
import { AccountUnavailable } from '@/features/account/AccountUnavailable';
import { deleteMeeting, loadMeeting, type Meeting } from '@/features/meetings/api';
import { kindLabel } from '@/features/meetings/kinds';
import { problemMessage } from '@/features/meetings/messages';
import { Ticket } from '@/features/meetings/Ticket';
import { isLive, isUpcoming } from '@/features/meetings/when';
import { Body, Button, Heading, Loading, Message, Screen, Small, Title, useTheme } from '@/ui';

export default function MeetingScreen() {
  const { state } = useAccount();
  const { color, space, type } = useTheme();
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
      void loadMeeting(id).then((result) => {
        if (!live) return;
        if (!result.ok) return setProblem(problemMessage(result.problem, 'load'));
        setMeeting(result.value);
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
        {kindLabel(meeting.kind)}
      </Body>
      <Ticket meeting={meeting} live={isLive(meeting.starts_at)} />
      {meeting.summary ? (
        <View style={{ gap: space.xs }}>
          <Heading style={[type.fieldName, { color: color.textMuted }]}>
            {meeting.summary_by_ai ? 'Summary for guests · Written by AI' : 'Summary for guests'}
          </Heading>
          <Body>{meeting.summary}</Body>
        </View>
      ) : null}
      <Small>
        {upcoming
          ? 'Sharing the link with guests comes in the next update.'
          : 'This meeting is over. It is deleted 30 days after it started.'}
      </Small>
      {problem ? <Message>{problem}</Message> : null}
    </Screen>
  );
}
