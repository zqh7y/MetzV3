// "Continue with Google" in Google's "neutral" style (its branding guidelines: grey fill, no border,
// dark text, the standard coloured G at its own size). Tapping it only calls onPress: the sign-in
// itself is in api.ts.
import { Image } from 'expo-image';

import { RowButton } from '@/ui/RowButton';
import { googleNeutral } from '@/ui/theme';

type Props = { onPress: () => void; busy?: boolean; disabled?: boolean };

export function GoogleRow({ onPress, busy, disabled }: Props) {
  return (
    <RowButton
      label="Continue with Google"
      icon={
        <Image
          source={require('../../../assets/images/google-g.svg')}
          style={{ width: 20, height: 20 }}
          accessibilityElementsHidden
          aria-hidden
        />
      }
      colours={googleNeutral}
      onPress={onPress}
      busy={busy}
      disabled={disabled}
    />
  );
}
