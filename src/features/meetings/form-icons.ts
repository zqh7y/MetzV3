// The line icons before the headings of Check your meeting's parts (Gemini's direction 1, the owner's
// pick of 19 December): the name of each file in assets/images/icons/, kept apart from the screen so
// the icons test can check every one is there and drawn the same way.

export const FORM_ICONS = {
  title: 'type',
  kind: 'tag',
  when: 'calendar-clock',
  where: 'map-pin',
  summary: 'message-square-text',
} as const;

export type FormIcon = keyof typeof FORM_ICONS;
