// Changing one of the organiser's meetings: the same form as a new one. The id in the address only
// picks which of their own meetings to load (row level security shows no one else's); nothing in the
// form comes from the address.
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';

import { useAccount } from '@/features/account/AccountProvider';
import { AccountUnavailable } from '@/features/account/AccountUnavailable';
import { loadMeeting, type Meeting } from '@/features/meetings/api';
import { MeetingEditor } from '@/features/meetings/MeetingEditor';
import { problemMessage } from '@/features/meetings/messages';
import { Loading, Message, Screen } from '@/ui';

export default function EditMeeting() {
  const { state } = useAccount();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [meeting, setMeeting] = useState<Meeting | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  useEffect(() => {
    if (state.status !== 'ready' || typeof id !== 'string') return;
    void loadMeeting(id).then((result) =>
      result.ok ? setMeeting(result.value) : setProblem(problemMessage(result.problem, 'load')),
    );
  }, [id, state.status]);

  if (state.status === 'unavailable') return <AccountUnavailable back />;
  if (meeting) return <MeetingEditor existing={meeting} />;
  if (problem)
    return (
      <Screen back>
        <Message>{problem}</Message>
      </Screen>
    );
  return <Loading />;
}
