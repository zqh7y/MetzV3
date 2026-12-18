import { initialOf } from '@/ui/initial';

describe('initialOf', () => {
  it('takes the first letter, in capitals', () => {
    expect(initialOf('artem')).toBe('A');
    expect(initialOf('Dana Levi')).toBe('D');
    expect(initialOf('  noa ')).toBe('N');
  });

  it('keeps a letter with its accent whole', () => {
    // "e" followed by a combining acute accent.
    expect(initialOf('e\u0301mile')).toBe('E\u0301');
  });

  it('keeps letters of scripts without capitals as they are', () => {
    expect(initialOf('ארטיום')).toBe('א');
    expect(initialOf('محمد')).toBe('م');
  });

  it('keeps a letter that would become two in capitals as it is', () => {
    expect(initialOf('ßeta')).toBe('ß');
  });

  it('never cuts an emoji or a flag in half', () => {
    // A flag: two regional indicator letters.
    expect(initialOf('\u{1F1EE}\u{1F1F1} Dana')).toBe('\u{1F1EE}\u{1F1F1}');
    // An emoji with a skin tone.
    expect(initialOf('\u{1F44B}\u{1F3FD}hi')).toBe('\u{1F44B}\u{1F3FD}');
    // Emoji joined with zero-width joiners (a family).
    expect(initialOf('\u{1F468}\u200D\u{1F469}\u200D\u{1F467} us')).toBe(
      '\u{1F468}\u200D\u{1F469}\u200D\u{1F467}',
    );
    // An emoji with its variation selector, and a keycap.
    expect(initialOf('\u2764\uFE0F love')).toBe('\u2764\uFE0F');
    expect(initialOf('1\uFE0F\u20E3 first')).toBe('1\uFE0F\u20E3');
    // A subdivision flag: a black flag and tag letters.
    const england = '\u{1F3F4}\u{E0067}\u{E0062}\u{E0065}\u{E006E}\u{E0067}\u{E007F}';
    expect(initialOf(`${england} fan`)).toBe(england);
  });

  it('gives nothing for an empty name', () => {
    expect(initialOf('')).toBe('');
    expect(initialOf('   ')).toBe('');
  });
});
