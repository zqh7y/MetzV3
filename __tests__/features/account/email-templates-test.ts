import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

// The emails Supabase Auth sends (supabase/templates), as supabase/config.jsonc sets them.
const root = join(__dirname, '../../..');
const folder = join(root, 'supabase/templates');
const config = readFileSync(join(root, 'supabase/config.jsonc'), 'utf8');
const templates = readdirSync(folder)
  .filter((file) => file.endsWith('.html'))
  .map((file) => ({ file, html: readFileSync(join(folder, file), 'utf8') }));
const TOKEN = /\{\{-?\s*\.Token\s*-?\}\}/;
const withCode = templates.filter(({ html }) => TOKEN.test(html));

// Every email Supabase Auth sends with a code that someone could ask for. (Invitations are sent only
// with the secret key, and Metz doesn't use them.)
const CODE_EMAILS = ['confirmation', 'recovery', 'magic_link', 'email_change', 'reauthentication'];

function setting(type: string) {
  const match = config.match(
    new RegExp(
      `"${type}": \\{\\s*"subject": "([^"]*)",\\s*"content_path": "\\./supabase/templates/([^"]+)"`,
    ),
  );
  return match && { subject: match[1], file: match[2] };
}

test.each(CODE_EMAILS)('the %s email is Metz’s own, and its subject has no code', (type) => {
  const set = setting(type);
  expect(set).not.toBeNull();
  expect(existsSync(join(folder, set!.file))).toBe(true);
  expect(TOKEN.test(set!.subject) || /Token|\d{4}/.test(set!.subject)).toBe(false);
  expect(TOKEN.test(readFileSync(join(folder, set!.file), 'utf8'))).toBe(true);
});

test('every template is one the Auth settings use', () => {
  for (const { file } of templates) {
    expect(config).toContain(`"./supabase/templates/${file}"`);
  }
  expect(withCode).toHaveLength(CODE_EMAILS.length);
});

// A link can be stolen or faked, and a link or an image can tell the sender the email was opened.
test.each(templates)('$file has no link and no image', ({ html }) => {
  expect(html).not.toMatch(/<a\b|<img\b|https?:|ConfirmationURL|RedirectTo|SiteURL|TokenHash/i);
});

// Someone who started a sign-up or a reset with another person's email needs only the code: the
// warning comes before it, also in a phone's preview of the email.
test.each(withCode)('$file says never to share the code, before the code', ({ html }) => {
  const warning = html.indexOf('Never share this code. Metz will never ask you for it.');
  expect(warning).toBeGreaterThan(-1);
  expect(warning).toBeLessThan(html.search(TOKEN));
});
