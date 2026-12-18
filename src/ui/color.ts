// Colour arithmetic for the theme: how readable one colour is on another (the WCAG contrast ratio),
// and mixing two colours. Colours are always '#RRGGBB'.

function channels(hex: string): [number, number, number] {
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];
}

function luminance(hex: string): number {
  const [r, g, b] = channels(hex).map((value) => {
    const c = value / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** The contrast ratio of two colours, from 1 (the same) to 21 (black on white). */
export function contrast(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

/** `from` moved a share `amount` (0 to 1) of the way to `to`. */
export function mix(from: string, to: string, amount: number): string {
  const a = channels(from);
  const b = channels(to);
  return `#${a
    .map((value, i) =>
      Math.round(value + (b[i] - value) * amount)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')
    .toUpperCase()}`;
}

/**
 * The colour itself if it reads at `minimum` on every ground, otherwise the lightest darker shade of
 * it that does (black at worst).
 */
export function readableOn(colour: string, grounds: readonly string[], minimum = 4.5): string {
  for (let step = 0; step <= 50; step += 1) {
    const shade = mix(colour, '#000000', step / 50);
    if (grounds.every((ground) => contrast(shade, ground) >= minimum)) return shade;
  }
  return '#000000';
}
