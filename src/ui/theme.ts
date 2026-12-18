// The one place for Metz's colours, sizes and spacing. Screens never write a colour or a size of
// their own: they take it from here, so a change is made once.
// Metz is always light: a white page (cream paper on the main screen), near-black text, lavender
// greys, and one main colour (the accent): pink, running into orange on the main buttons; plain pink
// for the ticked box and the spinner; a deeper pink, worked out below, for the focus border, the
// caret, the links and the name in the main screen's greeting. The owner's choice of 18 December,
// from a screenshot he sent, replacing violet; the other candidates below stay only to compare in
// development (preview.ts). Every text colour reads at 4.5 to 1 or more on what it sits on, except
// white words on the pink-orange, which he chose knowing they read at about 2.3 to 3 to 1
// (__tests__/ui/theme-test.ts checks every candidate, and holds that exception to his colours).
import type { ViewStyle } from 'react-native';

import { mix, readableOn } from './color';
import { preview } from './preview';

/**
 * The candidate main colours. Pink is the owner's; the others are dark enough for white text on them.
 */
export const accentChoices = {
  pink: '#FD5A81',
  violet: '#6D3BF5',
  blue: '#2563EB',
  rose: '#E11D48',
  teal: '#0F766E',
  orange: '#C2410C',
  black: '#111111',
} as const;

export type AccentName = keyof typeof accentChoices;

export const DEFAULT_ACCENT: AccentName = 'pink';

/** Where the main colour runs to on the big surfaces: orange for pink. The others stay plain. */
export const accentEnds: Partial<Record<AccentName, string>> = { pink: '#FF8C3D' };

export function isAccentName(name: unknown): name is AccentName {
  return typeof name === 'string' && Object.hasOwn(accentChoices, name);
}

/**
 * Google's "neutral" button colours for "Continue with Google" (its branding guidelines: fill
 * #F2F2F2, no border, text #1F1F1F, the standard coloured G). Google's own grey, lighter and more
 * neutral than Metz's lavender rows: its guidelines fix the fill. Pressed, a slightly darker grey of
 * its own, never Metz's lavender.
 */
export const googleNeutral = {
  fill: '#F2F2F2',
  pressed: mix('#F2F2F2', '#000000', 0.06),
  ink: '#1F1F1F',
} as const;

export type Palette = {
  background: string;
  /** The main screen's page: cream paper (the owner's pick "C Editorial"); other screens are white. */
  paper: string;
  paperPressed: string;
  /** The thin lines between the main screen's parts, on the paper: only decoration. */
  rule: string;
  /** Fields, rows, chips and the bottom band. */
  surface: string;
  surfacePressed: string;
  text: string;
  textMuted: string;
  placeholder: string;
  /** The border of an empty checkbox (3 to 1 on white). The "or" divider, only decoration, is lighter. */
  line: string;
  accent: string;
  accentPressed: string;
  /** Where the accent runs to on the big surfaces (accentFill); the accent itself where it doesn't. */
  accentEnd: string;
  accentEndPressed: string;
  onAccent: string;
  /** The border of the field being typed in, and every field's caret: the accent, deep enough to see on grey. */
  focus: string;
  /** The accent for words (links, "Log in"): a darker shade where the accent is too light on grey. */
  link: string;
  danger: string;
  dangerPressed: string;
  dangerSurface: string;
};

const neutral = {
  background: '#FFFFFF',
  paper: '#FAF7F2',
  // Lavender greys, from the owner's screenshot (18 December).
  surface: '#E5E5F3',
  surfacePressed: '#D7D7E4',
  text: '#161616',
  textMuted: '#5C5C66',
  placeholder: '#66666F',
  line: '#8A8A93',
  onAccent: '#FFFFFF',
  danger: '#C01C37',
  dangerSurface: '#FDECEF',
};

export function makePalette(accent: string, accentEnd: string = accent): Palette {
  return {
    ...neutral,
    accent,
    accentPressed: mix(accent, '#000000', 0.15),
    accentEnd,
    accentEndPressed: mix(accentEnd, '#000000', 0.15),
    paperPressed: mix(neutral.paper, neutral.text, 0.06),
    rule: mix(neutral.paper, neutral.text, 0.12),
    focus: readableOn(accent, [neutral.surface], 3),
    dangerPressed: mix(neutral.danger, '#000000', 0.15),
    link: readableOn(accent, [
      neutral.background,
      neutral.surface,
      neutral.surfacePressed,
      neutral.paper,
    ]),
  };
}

/** The main colour in use: DEFAULT_ACCENT, or in development another candidate (preview.ts). */
export const accentName: AccentName = isAccentName(preview.accent)
  ? preview.accent
  : DEFAULT_ACCENT;

export const palette: Palette = makePalette(accentChoices[accentName], accentEnds[accentName]);

/**
 * A big surface in the main colour (the main button): the accent running into
 * accentEnd, darker while pressed. The plain accent stays underneath, for anything that can't draw
 * the gradient.
 */
export function accentFill(color: Palette, pressed: boolean, angle: number): ViewStyle {
  const from = pressed ? color.accentPressed : color.accent;
  const to = pressed ? color.accentEndPressed : color.accentEnd;
  return { backgroundColor: from, backgroundImage: `linear-gradient(${angle}deg, ${from}, ${to})` };
}

/** Spacing on a base of 4. */
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, xxxl: 48 } as const;

/**
 * Corners: sm for the checkbox, md for fields, buttons, rows, chips and the main screen's photo.
 */
export const radius = { sm: 4, md: 8 } as const;

/**
 * Inter (assets/fonts, SIL Open Font License, its licence in assets/fonts/OFL.txt), the font of every
 * text but the main screen's big words, loaded by useAppFonts in fonts.ts in three weights: 400, 600
 * and 700. Until it loads, or if it can't, the phone's own font is used.
 */
export const fontFamily = 'Inter';

/**
 * Instrument Serif, a magazine-like serif (assets/fonts, SIL Open Font License, its licence in
 * assets/fonts/OFL-InstrumentSerif.txt), the owner's pick "C Editorial" of 18 December for the main
 * screen's big words: the greeting, "Your plans", the empty list's title, the initial and the caption
 * under the photo. One weight, upright and italic. It has no Hebrew letters: Hebrew shows in the
 * phone's own font. Loaded by useAppFonts in fonts.ts.
 */
export const displayFontFamily = 'InstrumentSerif';

const greeting = {
  fontFamily: displayFontFamily,
  fontSize: 52,
  lineHeight: 56,
  fontWeight: '400',
  letterSpacing: -0.5,
} as const;

export const type = {
  greeting,
  /** The person's name in the greeting: italic. */
  greetingName: { ...greeting, fontStyle: 'italic' },
  sectionTitle: { fontFamily: displayFontFamily, fontSize: 34, lineHeight: 40, fontWeight: '400' },
  cardTitle: { fontFamily: displayFontFamily, fontSize: 24, lineHeight: 32, fontWeight: '400' },
  caption: {
    fontFamily: displayFontFamily,
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '400',
    fontStyle: 'italic',
  },
  /** Small capitals with wide spacing: the date at the top of the main screen. */
  overline: {
    fontFamily,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '600',
    letterSpacing: 1.6,
    textTransform: 'uppercase',
  },
  title: { fontFamily, fontSize: 22, lineHeight: 28, fontWeight: '700', letterSpacing: -0.3 },
  body: { fontFamily, fontSize: 14, lineHeight: 20, fontWeight: '400' },
  label: { fontFamily, fontSize: 14, lineHeight: 20, fontWeight: '600' },
  small: { fontFamily, fontSize: 12, lineHeight: 16, fontWeight: '400' },
  button: { fontFamily, fontSize: 14, lineHeight: 20, fontWeight: '600' },
  code: { fontFamily, fontSize: 18, lineHeight: 24, fontWeight: '600' },
} as const;

/** Phones and tablets: the content never grows wider than this. */
export const contentMaxWidth = 400;

/** Height of every field, row and button: 44, the smallest a finger reliably hits. */
export const controlHeight = 44;

export type Theme = {
  color: Palette;
  space: typeof space;
  radius: typeof radius;
  type: typeof type;
};

const theme: Theme = { color: palette, space, radius, type };

/** Metz's theme. A hook, so screens don't change if a second theme ever comes. */
export function useTheme(): Theme {
  return theme;
}
