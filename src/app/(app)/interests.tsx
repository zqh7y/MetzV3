// Changing what the organiser likes to do, from the account screen: the same list as the step that
// asks once after signing up (InterestsScreen), with Back and "Save".
import { InterestsScreen } from '@/features/account/InterestsScreen';

export default function Interests() {
  return <InterestsScreen first={false} />;
}
