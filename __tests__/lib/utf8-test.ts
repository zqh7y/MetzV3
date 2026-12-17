import { TextDecoder, TextEncoder } from 'util';

import { utf8Decode, utf8Encode } from '../../src/lib/utf8';

const samples = [
  '',
  'hello',
  'שלום עולם',
  'مرحبا',
  'Привет',
  'emoji 🏃‍♀️👍🏽🇮🇱',
  '{"a":"\\u0000","b":[1,2,3]}',
  '\u0000\u007f\u0080\u07ff\u0800\uffff',
  '\u{10000}\u{10ffff}',
];

describe('utf8', () => {
  test.each(samples)('matches the platform encoder for %j', (text) => {
    expect(Array.from(utf8Encode(text))).toEqual(Array.from(new TextEncoder().encode(text)));
    expect(utf8Decode(utf8Encode(text))).toBe(text);
  });

  test('matches the platform encoder for random text', () => {
    for (let n = 0; n < 200; n++) {
      let text = '';
      for (let i = 0; i < 50; i++) {
        let cp = Math.floor(Math.random() * 0x110000);
        if (cp >= 0xd800 && cp <= 0xdfff) cp = 0x41;
        text += String.fromCodePoint(cp);
      }
      const bytes = utf8Encode(text);
      expect(Array.from(bytes)).toEqual(Array.from(new TextEncoder().encode(text)));
      expect(utf8Decode(bytes)).toBe(new TextDecoder().decode(bytes));
    }
  });

  test('encodes a lone surrogate as U+FFFD, like the platform encoder', () => {
    const text = 'a\ud800b';
    expect(Array.from(utf8Encode(text))).toEqual(Array.from(new TextEncoder().encode(text)));
  });

  test('never throws on invalid bytes, and marks them with U+FFFD', () => {
    const invalid = [
      [0x80],
      [0xc0, 0x80], // overlong
      [0xe0, 0x80, 0x80], // overlong
      [0xed, 0xa0, 0x80], // surrogate
      [0xf4, 0x90, 0x80, 0x80], // above U+10FFFF
      [0xe2, 0x82], // cut short
      [0xff],
    ];
    for (const bytes of invalid) {
      const text = utf8Decode(Uint8Array.from(bytes));
      expect(text).toContain('\ufffd');
    }
    expect(utf8Decode(Uint8Array.from([0x61, 0xff, 0x62]))).toBe('a\ufffdb');
  });
});
