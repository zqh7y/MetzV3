import { digitsOnly, typedTime } from '@/ui/digits';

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

describe('typedTime', () => {
  it('puts the colon in after the hour', () => {
    expect(typedTime('1')).toBe('1');
    expect(typedTime('19')).toBe('19');
    expect(typedTime('193')).toBe('19:3');
    expect(typedTime('1930')).toBe('19:30');
  });
  it('keeps a time typed with its colon, and drops anything else', () => {
    expect(typedTime('19:30')).toBe('19:30');
    expect(typedTime('19.30')).toBe('19:30');
    expect(typedTime('19:305')).toBe('19:30');
  });
  it('lets the colon go when the person deletes back to the hour', () => {
    expect(typedTime('19:')).toBe('19');
  });
});
