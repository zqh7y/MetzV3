import { digitsOnly } from '@/ui/digits';

describe('digitsOnly', () => {
  it('keeps only the digits 0 to 9, up to the length', () => {
    expect(digitsOnly('12 34-56', 8)).toBe('123456');
    expect(digitsOnly('123456789', 8)).toBe('12345678');
    expect(digitsOnly('abc', 8)).toBe('');
  });

  it('drops digits from other scripts (the code is checked as 0 to 9)', () => {
    expect(digitsOnly('١٢٣4', 8)).toBe('4');
  });
});
