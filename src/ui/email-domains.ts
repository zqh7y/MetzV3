// The email endings offered under an email field, to save typing: the most used addresses worldwide
// and in Israel.
export const emailDomains = [
  'gmail.com',
  'outlook.com',
  'hotmail.com',
  'icloud.com',
  'yahoo.com',
  'walla.co.il',
] as const;

/**
 * What tapping each ending would make of the typed text: the name plus "@" and the ending while no
 * "@" is typed yet, then only the endings that start with what follows the "@". None for an empty
 * field, a finished address, or more than one "@".
 */
export function emailCompletions(typed: string): string[] {
  const text = typed.trim();
  if (text === '' || /\s/.test(text)) return [];
  const parts = text.split('@');
  if (parts.length > 2 || parts[0] === '') return [];
  const [name, after] = parts;
  if (after === undefined) return emailDomains.map((domain) => `${name}@${domain}`);
  const lower = after.toLowerCase();
  return emailDomains
    .filter((domain) => domain.startsWith(lower) && domain !== lower)
    .map((domain) => `${name}@${domain}`);
}
