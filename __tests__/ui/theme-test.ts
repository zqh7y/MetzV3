// Every candidate main colour must keep every text readable (4.5 to 1, WCAG AA for normal text) and
// the lines a person must see (an empty checkbox, a field's border) at 3 to 1 (WCAG 1.4.11).
// One exception, the owner's choice of 18 December: white words on his pink-orange read at about 2.3
// to 3 to 1 (docs/project/decisions.md). They are held at that, so they can't quietly get worse.
import { contrast } from '@/ui/color';
import {
  accentChoices,
  accentEnds,
  accentFill,
  type AccentName,
  DEFAULT_ACCENT,
  googleNeutral,
  isAccentName,
  makePalette,
  palette,
  shadowsFor,
} from '@/ui/theme';

const TEXT = 4.5;
const LINE = 3;
/** White words on the owner's pink-orange: his choice, at the orange end about 2.3 to 1. */
const OWNERS_PINK = 2.3;

describe.each(Object.entries(accentChoices))('the %s palette (%s)', (name, accent) => {
  const p = makePalette(accent, accentEnds[name as AccentName]);
  const onMain = name === 'pink' ? OWNERS_PINK : TEXT;

  it.each([
    ['the main colour', p.accent],
    ['the pressed main colour', p.accentPressed],
    ['the far end of the main colour', p.accentEnd],
    ['the pressed far end of the main colour', p.accentEndPressed],
  ])(`white words on %s read at ${onMain} to 1`, (_what, ground) => {
    expect(contrast(p.onAccent, ground)).toBeGreaterThanOrEqual(onMain);
  });

  it.each([
    ['links on the page', p.link, p.background],
    ['links on grey (the band, a field)', p.link, p.surface],
    ['links on pressed grey', p.link, p.surfacePressed],
    ['text on the page', p.text, p.background],
    ['text on grey', p.text, p.surface],
    ['text on pressed grey', p.text, p.surfacePressed],
    ['muted text on the page', p.textMuted, p.background],
    ["muted text on grey (the map's place on the web preview and iPhone)", p.textMuted, p.surface],
    ['placeholders in a field', p.placeholder, p.surface],
    ['problems on the page', p.danger, p.background],
    ['problems in their pink box', p.danger, p.dangerSurface],
    ['problems on grey (a field with a problem)', p.danger, p.surface],
    ['white words on the delete button', p.onAccent, p.danger],
    ['white words on the pressed delete button', p.onAccent, p.dangerPressed],
    ['text on the info box', p.text, p.surface],
    ["text on soft grey (the main screen's cards)", p.text, p.canvas],
    ['muted text on soft grey (the "Written by AI" mark)', p.textMuted, p.canvas],
    ['text on pale pink (a chosen chip)', p.text, p.accentSoft],
    ['placeholders in a white box (the box for Metz AI)', p.placeholder, p.background],
    ['the "Hi," pill on the map, and the white cards (text on white)', p.text, p.background],
    ['the "Hi," pill while pressed', p.text, p.surface],
    ['text in a white box to type in', p.text, p.field],
    ['examples in a white box to type in', p.placeholder, p.field],
    ['problems in a white box (a field with a problem)', p.danger, p.field],
    ['links in a white box ("Show" in a password field)', p.link, p.field],
  ])('%s read at 4.5 to 1', (_what, ink, ground) => {
    expect(contrast(ink, ground)).toBeGreaterThanOrEqual(TEXT);
  });

  it.each([
    ['the focus border on a grey field', p.focus, p.surface],
    ['the focus border on a white box', p.focus, p.field],
    ['the focus border against the page', p.focus, p.background],
    ['the edge of a chosen chip on its pale pink', p.focus, p.accentSoft],
    ['an empty checkbox on the page', p.line, p.background],
    ['a ticked checkbox on the page', p.accent, p.background],
  ])('%s shows at 3 to 1', (_what, mark, ground) => {
    expect(contrast(mark, ground)).toBeGreaterThanOrEqual(LINE);
  });
});

it('darkens the delete button while it is pressed', () => {
  const p = makePalette(accentChoices[DEFAULT_ACCENT]);
  expect(p.dangerPressed).not.toBe(p.danger);
  expect(contrast(p.onAccent, p.dangerPressed)).toBeGreaterThan(contrast(p.onAccent, p.danger));
});

it('follows Google’s neutral button colours, and its words read on it', () => {
  expect(googleNeutral.fill).toBe('#F2F2F2');
  expect(googleNeutral.ink).toBe('#1F1F1F');
  expect(contrast(googleNeutral.ink, googleNeutral.fill)).toBeGreaterThanOrEqual(TEXT);
  expect(contrast(googleNeutral.ink, googleNeutral.pressed)).toBeGreaterThanOrEqual(TEXT);
});

it('keeps the Google row a neutral grey while pressed, never Metz’s lavender', () => {
  const [r, g, b] = [1, 3, 5].map((i) => googleNeutral.pressed.slice(i, i + 2));
  expect(r).toBe(g);
  expect(g).toBe(b);
  expect(contrast('#000000', googleNeutral.pressed)).toBeLessThan(
    contrast('#000000', googleNeutral.fill),
  );
});

it("uses the owner's choice, pink into orange, outside a development browser", () => {
  expect(DEFAULT_ACCENT).toBe('pink');
  expect(isAccentName(DEFAULT_ACCENT)).toBe(true);
  expect(palette.accent).toBe('#FD5A81');
  expect(palette.accentEnd).toBe('#FF8C3D');
});

it('keeps the other candidates plain: no second colour to run into', () => {
  const p = makePalette(accentChoices.violet);
  expect(p.accentEnd).toBe(p.accent);
  expect(p.accentEndPressed).toBe(p.accentPressed);
});

it('fills the big surfaces with the main colour running into its far end, darker when pressed', () => {
  const p = makePalette(accentChoices.pink, accentEnds.pink);
  expect(accentFill(p, false, 90)).toEqual({
    backgroundColor: p.accent,
    backgroundImage: `linear-gradient(90deg, ${p.accent}, ${p.accentEnd})`,
  });
  expect(accentFill(p, true, 135)).toEqual({
    backgroundColor: p.accentPressed,
    backgroundImage: `linear-gradient(135deg, ${p.accentPressed}, ${p.accentEndPressed})`,
  });
});

it('accepts only the candidate names, not names every object has', () => {
  expect(isAccentName('pink')).toBe(true);
  for (const name of ['toString', '__proto__', 'constructor', 'hasOwnProperty', '', 'Violet', 1]) {
    expect(isAccentName(name)).toBe(false);
  }
});

// The soft shadows (the glow around the box for Metz AI): colours a phone can read (#RRGGBBAA), and
// faint, so a card never looks dirty.
describe.each(Object.entries(shadowsFor()))('the %s shadow', (_name, style) => {
  const colours = style.boxShadow.match(/#[0-9A-Fa-f]+/g) ?? [];

  it('names its colours as #RRGGBBAA', () => {
    expect(colours.length).toBeGreaterThan(0);
    for (const colour of colours) expect(colour).toMatch(/^#[0-9A-Fa-f]{8}$/);
  });

  it('stays faint: under a third opaque', () => {
    for (const colour of colours) expect(parseInt(colour.slice(7), 16) / 255).toBeLessThan(1 / 3);
  });
});
