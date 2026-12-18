// A new meeting from one sentence (phase 3 of docs/project/plan-v1.md): src/features/meetings/
// MeetingEditor.tsx. A sentence typed on the main screen comes in memory, never from the address,
// so a forwarded link can't write a meeting.
import { useEffect, useState } from 'react';

import { useAccount } from '@/features/account/AccountProvider';
import { AccountUnavailable } from '@/features/account/AccountUnavailable';
import { forgetHandedOver, handedOver as readHandedOver } from '@/features/meetings/handoff';
import { MeetingEditor } from '@/features/meetings/MeetingEditor';
import { Screen } from '@/ui';

export default function NewMeeting() {
  const { state } = useAccount();
  // Read when the screen opens, forgotten once it shows: used once.
  const [handedOver] = useState(readHandedOver);
  useEffect(forgetHandedOver, []);

  if (state.status === 'unavailable') return <AccountUnavailable back />;
  if (state.status !== 'ready')
    return (
      <Screen back soft>
        {null}
      </Screen>
    );
  return <MeetingEditor existing={null} handedOver={handedOver} />;
}
