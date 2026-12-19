// The one place for Metz's colours, sizes and spacing. Screens never write a colour or a size of
// their own: they take it from here, so a change is made once.
// Metz is always light: a white page, near-black text, lavender greys, and one main colour (the
// accent): pink, plain on the main buttons, the ticked box and the spinner (since 19 December; it
// ran into orange on the main buttons before, which now marks only the box for Metz AI); a deeper pink, worked out below, for the focus border, the caret and the links. The owner's
// choice of 18 December, from a screenshot he sent, replacing violet; the other candidates below
// stay only to compare in development (preview.ts). Every text colour reads at 4.5 to 1 or more
// on what it sits on, except white words on the main colour, which he chose knowing they read at
// about 2.3 to 3 to 1 (3 to 1 on the plain pink) (__tests__/ui/theme-test.ts checks every candidate, and holds that exception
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
   * A soft lavender grey, a little different from the white page: the main screen's cards and its
   * dock, and the "Written by AI" mark on Check your meeting.
   */
  canvas: string;
  /** Rows, plain chips and the bottom band. */
  surface: string;
  /**
   * A box to type in or choose from (fields, the date and code boxes, the kind and day chips): white,
   * with a soft edge (fieldEdge) and a soft shadow (shadow.field), the owner's ask of 18 December.
   */
  field: string;
  /** The edge of such a box at rest: soft, only outlining it on the white page. */
  fieldEdge: string;
  /**
   * An empty box on Check your meeting (Gemini's "Clear Sections", the owner's pick of 19 December): a
   * hint of grey, so its example never looks typed in.
   */
  fieldEmpty: string;
  surfacePressed: string;
  text: string;
  textMuted: string;
  placeholder: string;
  /** The border of an empty checkbox (3 to 1 on white). The "or" divider, only decoration, is lighter. */
  line: string;
  accent: string;
  accentPressed: string;
  /** Where the accent runs to (accentFill): only on the box for Metz AI's send arrow since 19 December. */
  accentEnd: string;
  accentEndPressed: string;
  /** A soft tint of the accent, behind things with no words on them (chips, the success check, the map's pin). */
  accentSoft: string;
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
  /** The page dimmed behind a sheet (the profile's "Delete your account?"): only decoration. */
  scrim: string;
};

const neutral = {
  background: '#FFFFFF',
  canvas: '#F4F3F8',
  // Lavender greys, from the owner's screenshot (18 December).
  surface: '#E5E5F3',
  surfacePressed: '#D7D7E4',
  field: '#FFFFFF',
  fieldEdge: '#D9D9E4',
  fieldEmpty: '#FAFAFC',
  text: '#161616',
  textMuted: '#5C5C66',
  placeholder: '#66666F',
  line: '#8A8A93',
  onAccent: '#FFFFFF',
  danger: '#C01C37',
  dangerSurface: '#FDECEF',
  scrim: 'rgba(22, 22, 22, 0.4)',
};

export function makePalette(accent: string, accentEnd: string = accent): Palette {
  return {
    ...neutral,
    accent,
    accentPressed: mix(accent, '#000000', 0.15),
    accentEnd,
    accentEndPressed: mix(accentEnd, '#000000', 0.15),
    accentSoft: mix(accent, '#FFFFFF', 0.88),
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
 * The main colour running into accentEnd, darker while pressed: since 19 December only the send arrow
 * in the box for Metz AI (the gradient marks the AI; the main buttons are plain pink). The plain accent stays underneath, for anything that can't draw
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
 * Corners: sm for the checkbox; md for fields, buttons, rows and chips (the main screen's "Create
 * meeting" too: the owner's "round but not too much", 18 December); lg for the main screen's cards
 * and its box for Metz AI.
 */
export const radius = { sm: 4, md: 8, lg: 16 } as const;

/**
 * The colours of the ring around the main screen's box for Metz AI (PromptBox), turning slowly:
 * Metz's pink and orange, then yellow, mint, blue and violet, and back to pink, so the ring has no
 * seam. The owner's ask of 18 December: "like in Google's AI", a moving rainbow that says it's a
 * prompt, not a search; kept when the rest of the main screen was made calm (19 December, "it's the
 * AI part"). Only decoration: the yellow and the mint are pale on white, and what marks the box is
 * its soft glow and the words in it ("Metz AI", the example, the send button).
 */
export const rainbow = [
  '#FD5A81',
  '#FF8C3D',
  '#FFC94D',
  '#4DD4A8',
  '#4D8DFF',
  '#9B6CFF',
  '#FD5A81',
] as const;

/**
 * The soft shadows, faint: glow around the main screen's box for Metz AI, pink on its left and
 * violet on its right like its ring, stronger while it is typed in (glowFocus). Only decoration: a
 * phone that can't draw them shows the box without. The colours are #RRGGBB plus their opacity as
 * two more hex digits. (The breathing glow around a "Happening now" card went on 19 December, with
 * the calm main screen.)
 */
export function shadowsFor() {
  return {
    glow: { boxShadow: `-8px 6px 24px ${rainbow[0]}29, 8px 6px 24px ${rainbow[5]}29` },
    glowFocus: { boxShadow: `-8px 6px 28px ${rainbow[0]}4D, 8px 6px 28px ${rainbow[5]}4D` },
    // Under a white box to type in: barely there, enough to lift it off the white page.
    field: { boxShadow: '0px 1px 2px #1616160D, 0px 4px 12px #1616160A' },
  } satisfies Record<string, ViewStyle>;
}

export const shadow = shadowsFor();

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

/**
 * Playfair Display (assets/fonts, SIL Open Font License, its licence in
 * assets/fonts/OFL-PlayfairDisplay.txt), for "Hi," on the main screen and the sentence in the box for
 * Metz AI (19 December), in one face: Medium (500), italic. The owner's ask of 18 December: "Hi," in a curved, elegant font, calmer than a
 * script, and the name in another font that goes with it (the titles' font). It has no Hebrew
 * letters: a Hebrew greeting or sentence would show in the phone's font.
 */
export const greetingFontFamily = 'PlayfairDisplay';

export const type = {
  /** The line under the meeting screen's title. */
  lead: { fontFamily, fontSize: 16, lineHeight: 24, fontWeight: '400' },
  /** What's typed in New meeting's sentence box. */
  entry: { fontFamily, fontSize: 18, lineHeight: 26, fontWeight: '400' },
  /**
   * The "Next up" ticket's title on the main screen, and what's typed in a box that has its name
   * inside (Check your meeting, from Gemini's drawing).
   */
  labelLarge: { fontFamily, fontSize: 16, lineHeight: 22, fontWeight: '600' },
  /**
   * A box's name written inside it, above what's typed ("TITLE", "DATE"), in capitals (Check your
   * meeting, from Gemini's drawing). The words stay as written for screen readers, which read the
   * box's own name instead.
   */
  fieldName: {
    fontFamily,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '600',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  /** Every screen's title. */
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
  /**
   * Small strong words: how soon the main screen's next meeting starts ("in 2 days"), "Metz AI" in
   * its box, "Written by AI" on Check your meeting.
   */
  badge: { fontFamily, fontSize: 12, lineHeight: 16, fontWeight: '600' },
  /**
   * "Hi," on the main screen's name pill, in an elegant italic; the font's own line is 26.7 high at
   * 20 (Gemini's pill: 19, the nearest step up).
   */
  greeting: {
    fontFamily: greetingFontFamily,
    fontSize: 20,
    lineHeight: 28,
    fontWeight: '500',
    fontStyle: 'italic',
  },
  /**
   * The name after "Hi," on the main screen, in the titles' font, as "metz" beside it is, and the same
   * size (Gemini's pill: 17, the nearest step up).
   */
  greetingName: {
    fontFamily: titleFontFamily,
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  /**
   * "metz" beside the Folded Pin mark (Logo), in the titles' font: a little smaller than the name
   * beside it, far smaller than the title (the owner found it too big at 22, 18 December).
   */
  logo: {
    fontFamily: titleFontFamily,
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  /**
   * The idea's name on the main screen ("Ideas for you", the owner's pick of 19 December), in the
   * titles' font.
   */
  cardTitle: {
    fontFamily: titleFontFamily,
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  /**
   * The time on the main screen's "Next up" ticket ("19:30"): read first, as big as a screen's title
   * and, like it, growing only up to 1.3 times with the phone's text size (TITLE_MAX_SCALE).
   */
  ticketTime: {
    fontFamily: titleFontFamily,
    fontSize: 34,
    lineHeight: 40,
    fontWeight: '800',
    letterSpacing: -0.8,
  },
  /**
   * What's typed in the main screen's box for Metz AI, and its example: the greeting's elegant
   * italic, so the box reads as a line to write a plan on (19 December).
   * No Hebrew letters: a Hebrew sentence shows in the phone's font.
   */
  sentence: {
    fontFamily: greetingFontFamily,
    fontSize: 20,
    lineHeight: 28,
    fontWeight: '500',
    fontStyle: 'italic',
  },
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
  shadow: typeof shadow;
};

const theme: Theme = { color: palette, space, radius, type, shadow };

/** Metz's theme. A hook, so screens don't change if a second theme ever comes. */
export function useTheme(): Theme {
  return theme;
}
