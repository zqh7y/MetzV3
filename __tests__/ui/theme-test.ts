// Every candidate main colour must keep every text readable (4.5 to 1, WCAG AA for normal text) and
// the lines a person must see (an empty checkbox, a field's border) at 3 to 1 (WCAG 1.4.11).
import { contrast } from '@/ui/color';
import {
  accentChoices,
  DEFAULT_ACCENT,
  googleNeutral,
  isAccentName,
  makePalette,
  palette,
} from '@/ui/theme';

const TEXT = 4.5;
const LINE = 3;

describe.each(Object.entries(accentChoices))('the %s palette (%s)', (_name, accent) => {
  const p = makePalette(accent);

  it.each([
    ['white words on the main button', p.onAccent, p.accent],
    ['white words on the pressed main button', p.onAccent, p.accentPressed],
    ['links on the page', p.link, p.background],
    ['links on grey (the band, a field)', p.link, p.surface],
    ['links on pressed grey', p.link, p.surfacePressed],
    ['text on the page', p.text, p.background],
    ['text on grey', p.text, p.surface],
    ['text on pressed grey', p.text, p.surfacePressed],
    ['muted text on the page', p.textMuted, p.background],
    ['muted text on grey', p.textMuted, p.surface],
    ['placeholders in a field', p.placeholder, p.surface],
    ['problems on the page', p.danger, p.background],
    ['problems in their pink box', p.danger, p.dangerSurface],
    ['white words on the delete button', p.onAccent, p.danger],
    ['white words on the pressed delete button', p.onAccent, p.dangerPressed],
    ['text on the info box', p.text, p.surface],
  ])('%s read at 4.5 to 1', (_what, ink, ground) => {
    expect(contrast(ink, ground)).toBeGreaterThanOrEqual(TEXT);
  });

  it.each([
    ['the focus border on a grey field', p.accent, p.surface],
    ['an empty checkbox on the page', p.line, p.background],
    ['a ticked checkbox on the page', p.accent, p.background],
  ])('%s shows at 3 to 1', (_what, mark, ground) => {
    expect(contrast(mark, ground)).toBeGreaterThanOrEqual(LINE);
  });
});

it('darkens the delete button while it is pressed', () => {
  const p = makePalette(accentChoices.violet);
  expect(p.dangerPressed).not.toBe(p.danger);
  expect(contrast(p.onAccent, p.dangerPressed)).toBeGreaterThan(contrast(p.onAccent, p.danger));
});

it('follows Google’s neutral button colours, and its words read on it', () => {
  expect(googleNeutral).toEqual({ fill: '#F2F2F2', ink: '#1F1F1F' });
  expect(contrast(googleNeutral.ink, googleNeutral.fill)).toBeGreaterThanOrEqual(TEXT);
});

it("uses the owner's choice, violet, outside a development browser", () => {
  expect(DEFAULT_ACCENT).toBe('violet');
  expect(isAccentName(DEFAULT_ACCENT)).toBe(true);
  expect(palette.accent).toBe(accentChoices[DEFAULT_ACCENT]);
});

it('accepts only the candidate names, not names every object has', () => {
  expect(isAccentName('violet')).toBe(true);
  for (const name of ['toString', '__proto__', 'constructor', 'hasOwnProperty', '', 'Violet', 1]) {
    expect(isAccentName(name)).toBe(false);
  }
});
