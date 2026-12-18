// The one place for Metz's colours, sizes and spacing. Screens never write a colour or a size of
// their own: they take it from here, so a change is made once.
// Metz is always light: a white page (a soft lavender grey with white cards on New meeting),
// near-black text, lavender greys, and one main colour (the accent): pink, running into orange on
// the main buttons; plain pink for the ticked box and the spinner;
// a deeper pink, worked out below, for the focus border, the caret and the links. The owner's
// choice of 18 December, from a screenshot he sent, replacing violet; the other candidates below
// stay only to compare in development (preview.ts). Every text colour reads at 4.5 to 1 or more
// on what it sits on, except white words on the pink-orange, which he chose knowing they read at
// about 2.3 to 3 to 1 (__tests__/ui/theme-test.ts checks every candidate, and holds that exception
// to his colours).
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
  /**
   * The page of New meeting: a soft lavender grey under white cards (the owner's
   * pick "A Soft and rounded"); other screens are white.
   */
  canvas: string;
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
  /**
   * The border of the field being typed in, and every field's caret: the accent, deep enough to see
   * on grey.
   */
  focus: string;
  /** The accent for words (links, "Log in"): a darker shade where the accent is too light on grey. */
  link: string;
  danger: string;
  dangerPressed: string;
  dangerSurface: string;
};

const neutral = {
  background: '#FFFFFF',
  canvas: '#F4F3F8',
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
    focus: readableOn(accent, [neutral.surface], 3),
    dangerPressed: mix(neutral.danger, '#000000', 0.15),
    link: readableOn(accent, [
      neutral.background,
      neutral.surface,
      neutral.surfacePressed,
      neutral.canvas,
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
 * Corners: sm for the checkbox; md for fields, buttons, rows and chips; lg for New meeting's large
 * button and the main screen's white cards; xl for New meeting's white card (the owner's pick "A Soft
 * and rounded") and the top of the main screen's sheet. The main screen's "Create meeting" has square
 * corners (the owner's ask of 18 December).
 */
export const radius = { sm: 4, md: 8, lg: 16, xl: 24 } as const;

/**
 * The soft shadows, in the text's colour, faint: card under New meeting's sentence box and the main
 * screen's white cards, low under the round Back (the owner's pick "A Soft and rounded"); float
 * under what floats on the map (the main screen's "Hi," pill), a little darker so it stands out from
 * the streets; sheet over the map's bottom edge, where the white sheet starts. Only decoration: a
 * phone that can't draw them shows the cards without.
 */
export function shadowsFor(color: Pick<Palette, 'text'>) {
  // #RRGGBB plus its opacity as two more hex digits.
  const ink = (alpha: number) =>
    `${color.text}${Math.round(alpha * 255)
      .toString(16)
      .padStart(2, '0')}`;
  return {
    card: { boxShadow: `0 1px 2px ${ink(0.04)}, 0 12px 32px ${ink(0.08)}` },
    low: { boxShadow: `0 1px 2px ${ink(0.04)}, 0 4px 16px ${ink(0.06)}` },
    float: { boxShadow: `0 1px 2px ${ink(0.08)}, 0 4px 14px ${ink(0.16)}` },
    sheet: { boxShadow: `0 -2px 16px ${ink(0.1)}` },
  } satisfies Record<string, ViewStyle>;
}

export const shadow = shadowsFor(palette);

/**
 * Inter (assets/fonts, SIL Open Font License, its licence in assets/fonts/OFL.txt), the font of every
 * text but the screens' titles (titleFontFamily below), loaded by useAppFonts in fonts.ts in three
 * weights: 400, 600 and 700. Until it loads, or if it can't, the phone's own font is used.
 */
export const fontFamily = 'Inter';

/**
 * Bricolage Grotesque (assets/fonts, SIL Open Font License, its licence in
 * assets/fonts/OFL-BricolageGrotesque.txt), only for the screens' titles ("Sign up for Metz", "Log
 * in to Metz", each step's question), in one weight: 800. The owner's ask of 18 December: titles in
 * another font, big and styled. It has no Hebrew letters: a Hebrew title shows in the phone's font.
 */
export const titleFontFamily = 'BricolageGrotesque';

export const type = {
  /** New meeting's big title. */
  display: { fontFamily, fontSize: 32, lineHeight: 38, fontWeight: '700', letterSpacing: -0.6 },
  /** New meeting's line under its title. */
  lead: { fontFamily, fontSize: 16, lineHeight: 24, fontWeight: '400' },
  /** What's typed in New meeting's sentence box. */
  entry: { fontFamily, fontSize: 18, lineHeight: 26, fontWeight: '400' },
  /** The large button's words (New meeting), and the main screen's "Hi," pill. */
  labelLarge: { fontFamily, fontSize: 16, lineHeight: 22, fontWeight: '600' },
  /** Every screen's title but New meeting's (display). */
  screenTitle: {
    fontFamily: titleFontFamily,
    fontSize: 34,
    // The font's own line is 40.8 high at 34: 40 keeps accents and descenders inside it on Android.
    lineHeight: 40,
    fontWeight: '800',
    letterSpacing: -0.8,
  },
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

/** Height of New meeting's large button. */
export const controlHeightLarge = 52;

/**
 * Height of the main screen's "Hi," pill floating on the map, at least: a little more than a
 * control's, as the floating pill in the owner's pick. It grows with the phone's text size.
 */
export const pillHeight = controlHeight + space.xs;

/**
 * How much of the main screen's height the map takes before the white sheet over its bottom starts
 * (the owner's pick of 18 December: a map with a sheet under it, as Airbnb's map screen).
 */
export const mapShare = 0.48;

export type Theme = {
  color: Palette;
  space: typeof space;
  radius: typeof radius;
  type: typeof type;
  shadow: typeof shadow;
};

const theme: Theme = { color: palette, space, radius, type, shadow };

/** Metz's theme. A hook, so screens don't change if a second theme ever comes. */
export function useTheme(): Theme {
  return theme;
}
