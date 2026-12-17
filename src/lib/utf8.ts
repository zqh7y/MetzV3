// UTF-8 encoding without relying on TextEncoder/TextDecoder, so it behaves the same on every
// JavaScript engine the app runs on. Invalid input never throws: bad bytes become U+FFFD.

export function utf8Encode(text: string): Uint8Array {
  const out: number[] = [];
  for (const char of text) {
    let cp = char.codePointAt(0)!;
    // A lone surrogate is not a valid character: encode it as U+FFFD.
    if (cp >= 0xd800 && cp <= 0xdfff) cp = 0xfffd;
    if (cp < 0x80) {
      out.push(cp);
    } else if (cp < 0x800) {
      out.push(0xc0 | (cp >> 6), 0x80 | (cp & 0x3f));
    } else if (cp < 0x10000) {
      out.push(0xe0 | (cp >> 12), 0x80 | ((cp >> 6) & 0x3f), 0x80 | (cp & 0x3f));
    } else {
      out.push(
        0xf0 | (cp >> 18),
        0x80 | ((cp >> 12) & 0x3f),
        0x80 | ((cp >> 6) & 0x3f),
        0x80 | (cp & 0x3f),
      );
    }
  }
  return Uint8Array.from(out);
}

export function utf8Decode(bytes: Uint8Array): string {
  let out = '';
  let i = 0;
  while (i < bytes.length) {
    const b0 = bytes[i];
    let cp = 0xfffd;
    let size = 1;
    if (b0 < 0x80) {
      cp = b0;
    } else if (b0 >= 0xc2 && b0 <= 0xdf) {
      size = 2;
    } else if (b0 >= 0xe0 && b0 <= 0xef) {
      size = 3;
    } else if (b0 >= 0xf0 && b0 <= 0xf4) {
      size = 4;
    }
    if (size > 1) {
      const rest = bytes.subarray(i + 1, i + size);
      if (rest.length === size - 1 && rest.every((b) => (b & 0xc0) === 0x80)) {
        cp = size === 2 ? b0 & 0x1f : size === 3 ? b0 & 0x0f : b0 & 0x07;
        for (const b of rest) cp = (cp << 6) | (b & 0x3f);
        const tooSmall = (size === 3 && cp < 0x800) || (size === 4 && cp < 0x10000);
        const surrogate = cp >= 0xd800 && cp <= 0xdfff;
        if (tooSmall || surrogate || cp > 0x10ffff) cp = 0xfffd;
      } else {
        cp = 0xfffd;
        size = 1;
      }
    }
    out += String.fromCodePoint(cp);
    i += size;
  }
  return out;
}
