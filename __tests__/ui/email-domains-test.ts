import { emailCompletions, emailDomains } from '@/ui/email-domains';

describe('emailCompletions', () => {
  it('offers every ending while no @ is typed', () => {
    expect(emailCompletions('alex')).toEqual(emailDomains.map((domain) => `alex@${domain}`));
  });

  it('keeps the endings that start with what follows the @', () => {
    expect(emailCompletions('alex@')).toHaveLength(emailDomains.length);
    expect(emailCompletions('alex@g')).toEqual(['alex@gmail.com']);
    expect(emailCompletions('alex@HO')).toEqual(['alex@hotmail.com']);
    expect(emailCompletions('alex@w')).toEqual(['alex@walla.co.il']);
  });

  it('offers nothing for an empty field, a finished address or something that is not one', () => {
    for (const typed of [
      '',
      '   ',
      'alex@gmail.com',
      'alex@example.org',
      '@gmail',
      'a@b@c',
      'alex@@',
      'alex@g@',
      'al ex',
    ]) {
      expect(emailCompletions(typed)).toEqual([]);
    }
  });

  it('ignores spaces around what is typed', () => {
    expect(emailCompletions('  alex@ic ')).toEqual(['alex@icloud.com']);
  });
});
