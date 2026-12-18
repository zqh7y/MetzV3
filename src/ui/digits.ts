/** Keeps only digits (0 to 9), at most `length` of them. */
export function digitsOnly(input: string, length: number): string {
  return input.replace(/\D/g, '').slice(0, length);
}

/**
 * A time typed as digits on the number pad: "1930" reads "19:30". The colon comes by itself after the
 * hour, so no key for it is needed; anything but digits is dropped, and at most 4 digits are kept.
 */
export function typedTime(input: string): string {
  const digits = digitsOnly(input, 4);
  return digits.length > 2 ? `${digits.slice(0, 2)}:${digits.slice(2)}` : digits;
}
