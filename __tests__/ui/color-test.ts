import { contrast, mix, readableOn } from '@/ui/color';

describe('contrast', () => {
  it('gives 21 for black on white and 1 for a colour on itself', () => {
    expect(contrast('#000000', '#FFFFFF')).toBeCloseTo(21, 5);
    expect(contrast('#FFFFFF', '#000000')).toBeCloseTo(21, 5);
    expect(contrast('#6D3BF5', '#6D3BF5')).toBe(1);
  });

  it('matches known WCAG ratios', () => {
    // #767676 is the lightest grey that reads at 4.5 to 1 on white.
    expect(contrast('#767676', '#FFFFFF')).toBeCloseTo(4.54, 2);
    expect(contrast('#777777', '#FFFFFF')).toBeLessThan(4.5);
  });
});

describe('mix', () => {
  it('returns the ends at 0 and 1, and the middle at 0.5', () => {
    expect(mix('#204060', '#000000', 0)).toBe('#204060');
    expect(mix('#204060', '#000000', 1)).toBe('#000000');
    expect(mix('#000000', '#FFFFFF', 0.5)).toBe('#808080');
  });

  it('writes upper-case #RRGGBB', () => {
    expect(mix('#0a0b0c', '#0a0b0c', 0.3)).toBe('#0A0B0C');
  });
});

describe('readableOn', () => {
  it('keeps a colour that already reads on every ground', () => {
    expect(readableOn('#111111', ['#FFFFFF', '#F2F2F2'])).toBe('#111111');
  });

  it('darkens a colour that is too light, until it reads on every ground', () => {
    const shade = readableOn('#FF6B00', ['#FFFFFF', '#F2F2F2', '#E4E4E7']);
    expect(shade).not.toBe('#FF6B00');
    for (const ground of ['#FFFFFF', '#F2F2F2', '#E4E4E7']) {
      expect(contrast(shade, ground)).toBeGreaterThanOrEqual(4.5);
    }
    // The lightest shade that does, in steps of 1/50 towards black: one step lighter would not.
    const step = Array.from({ length: 51 }, (_, i) => i).find(
      (i) => mix('#FF6B00', '#000000', i / 50) === shade,
    );
    expect(step).toBeGreaterThan(0);
    expect(contrast(mix('#FF6B00', '#000000', (step! - 1) / 50), '#E4E4E7')).toBeLessThan(4.5);
  });

  it('falls back to black when nothing else reads', () => {
    expect(readableOn('#FFFFFF', ['#FFFFFF'], 21)).toBe('#000000');
  });
});
