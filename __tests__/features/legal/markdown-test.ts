import { execFileSync } from 'node:child_process';
import { join } from 'node:path';

import { leftovers, parseInline, parseMarkdown } from '../../../src/features/legal/markdown';
import { isLegalPageId, legalPages, linkTarget } from '../../../src/features/legal/pages';

describe('parseInline', () => {
  test('bold, code and links, with plain text between', () => {
    expect(parseInline('a **b** `c` [d](e.md) f')).toEqual([
      { text: 'a ' },
      { text: 'b', bold: true },
      { text: ' ' },
      { text: 'c', code: true },
      { text: ' ' },
      { text: 'd', href: 'e.md' },
      { text: ' f' },
    ]);
  });

  test('a link inside bold stays bold', () => {
    expect(parseInline('**see [the terms](terms-of-service.md)**')).toEqual([
      { text: 'see ', bold: true },
      { text: 'the terms', bold: true, href: 'terms-of-service.md' },
    ]);
  });
});

describe('parseMarkdown', () => {
  test('headings, a quote, a paragraph over two lines, lists and a table', () => {
    const blocks = parseMarkdown(
      [
        '# Title',
        '',
        '> **Draft.** Not',
        '> final.',
        '',
        'One line',
        'and the next.',
        '',
        '- first',
        '  wrapped',
        '  - inner',
        '1. step',
        '',
        '| What | Why |',
        '|---|---|',
        '| **Email** | To sign in \\| and more |',
      ].join('\n'),
    );
    expect(blocks).toEqual([
      { kind: 'heading', level: 1, spans: [{ text: 'Title' }] },
      { kind: 'quote', spans: [{ text: 'Draft.', bold: true }, { text: ' Not final.' }] },
      { kind: 'paragraph', spans: [{ text: 'One line and the next.' }] },
      { kind: 'bullet', depth: 0, spans: [{ text: 'first wrapped' }] },
      { kind: 'bullet', depth: 1, spans: [{ text: 'inner' }] },
      { kind: 'numbered', number: 1, spans: [{ text: 'step' }] },
      {
        kind: 'table',
        header: [[{ text: 'What' }], [{ text: 'Why' }]],
        rows: [[[{ text: 'Email', bold: true }], [{ text: 'To sign in | and more' }]]],
      },
    ]);
  });

  test('leftovers finds Markdown that would show as symbols', () => {
    expect(leftovers(parseMarkdown('a **b'))).toEqual(['a **b']);
    expect(leftovers(parseMarkdown('a **b**'))).toEqual([]);
  });
});

describe('the legal pages in the app', () => {
  test('are the same as docs/legal (run node scripts/bundle-legal.mjs after changing one)', () => {
    expect(() =>
      execFileSync(
        'node',
        [join(__dirname, '..', '..', '..', 'scripts', 'bundle-legal.mjs'), '--check'],
        {
          stdio: 'pipe',
        },
      ),
    ).not.toThrow();
  });

  test.each(Object.keys(legalPages))('%s shows no raw Markdown', (id) => {
    const page = legalPages[id as keyof typeof legalPages];
    expect(leftovers(parseMarkdown(page.markdown))).toEqual([]);
  });

  test('links between the pages open in the app; links to project files go nowhere', () => {
    expect(linkTarget('privacy-policy.md')).toEqual({ kind: 'page', id: 'privacy' });
    expect(linkTarget('account-deletion.md#in-the-app')).toEqual({
      kind: 'page',
      id: 'delete-account',
    });
    expect(linkTarget('https://example.org')).toEqual({ kind: 'web', url: 'https://example.org' });
    expect(linkTarget('mailto:someone@example.org')).toEqual({
      kind: 'web',
      url: 'mailto:someone@example.org',
    });
    expect(linkTarget('data-inventory.json')).toBeNull();
    expect(linkTarget('javascript:alert(1)')).toBeNull();
    expect(linkTarget('http://example.org')).toBeNull();
  });

  test('every link in a page that goes somewhere goes to a page of the app or the web', () => {
    for (const page of Object.values(legalPages)) {
      for (const block of parseMarkdown(page.markdown)) {
        const spans =
          block.kind === 'table' ? [...block.header, ...block.rows.flat()].flat() : block.spans;
        for (const span of spans) {
          if (!span.href) continue;
          const target = linkTarget(span.href);
          if (target?.kind === 'page') expect(isLegalPageId(target.id)).toBe(true);
        }
      }
    }
  });

  test('only known pages open', () => {
    expect(isLegalPageId('terms')).toBe(true);
    expect(isLegalPageId('toString')).toBe(false);
    expect(isLegalPageId('../secrets')).toBe(false);
    expect(isLegalPageId(undefined)).toBe(false);
  });
});
