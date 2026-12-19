// Check your meeting's parts, in Gemini's "Clear Sections" (the owner's pick of 19 December): each part
// on a soft grey card with a thin edge (the shared `Card`), and each group in it under a short heading,
// a thin grey line icon before its name and, on the right, "Required", "(optional)", the day written
// out, or the "Written by AI" mark. Only the title is required, and it is the one part marked so.
import { type ReactNode } from 'react';

import { BoxName, Card, CardHeading } from '@/ui';

import { FORM_ICONS, type FormIcon } from './form-icons';

/** The headings' line icons (Lucide's, assets/images/icons/LICENSE-lucide.txt). */
const ICON_FILES: Record<(typeof FORM_ICONS)[FormIcon], number> = {
  type: require('../../../assets/images/icons/type.svg'),
  tag: require('../../../assets/images/icons/tag.svg'),
  'calendar-clock': require('../../../assets/images/icons/calendar-clock.svg'),
  'map-pin': require('../../../assets/images/icons/map-pin.svg'),
  'message-square-text': require('../../../assets/images/icons/message-square-text.svg'),
};

export { BoxName, Card as FormCard };

/** A group's heading in the form, with its part's icon. */
export function FormHeading({
  icon,
  ...heading
}: {
  icon: FormIcon;
  name: string;
  required?: boolean;
  aside?: ReactNode;
}) {
  return <CardHeading icon={ICON_FILES[FORM_ICONS[icon]]} {...heading} />;
}
