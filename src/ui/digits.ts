/** Keeps only digits (0 to 9), at most `length` of them. */
export function digitsOnly(input: string, length: number): string {
  return input.replace(/\D/g, '').slice(0, length);
}
