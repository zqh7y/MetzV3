// Reads the legal drafts' Markdown into blocks a screen can draw: headings, paragraphs, lists,
// quotes and tables, with bold, code and links inside. Only what docs/legal uses: a test reads every
// bundled document and fails on anything this doesn't understand, so nothing shows as raw Markdown.

export type Span = { text: string; bold?: boolean; code?: boolean; href?: string };

export type Block =
  | { kind: 'heading'; level: number; spans: Span[] }
  | { kind: 'paragraph'; spans: Span[] }
  | { kind: 'bullet'; depth: number; spans: Span[] }
  | { kind: 'numbered'; number: number; spans: Span[] }
  | { kind: 'quote'; spans: Span[] }
  | { kind: 'table'; header: Span[][]; rows: Span[][][] };

const INLINE = /\*\*(.+?)\*\*|`([^`]+)`|\[([^\]]+)\]\(([^)\s]+)\)/g;

/** Bold, `code` and [links](href) inside one line of text. Bold may hold code and links. */
export function parseInline(text: string, inherited: Omit<Span, 'text'> = {}): Span[] {
  const spans: Span[] = [];
  let last = 0;
  for (const match of text.matchAll(INLINE)) {
    const at = match.index ?? 0;
    if (at > last) spans.push({ ...inherited, text: text.slice(last, at) });
    const [, bold, code, label, href] = match;
    if (bold !== undefined) spans.push(...parseInline(bold, { ...inherited, bold: true }));
    else if (code !== undefined) spans.push({ ...inherited, text: code, code: true });
    else spans.push(...parseInline(label, { ...inherited, href }));
    last = at + match[0].length;
  }
  if (last < text.length) spans.push({ ...inherited, text: text.slice(last) });
  return spans;
}

function cells(line: string): string[] {
  const inner = line.trim().replace(/^\|/, '').replace(/\|$/, '');
  return inner.split(/(?<!\\)\|/).map((cell) => cell.trim().replace(/\\\|/g, '|'));
}

const isTableRule = (line: string) =>
  /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)*\|?\s*$/.test(line);

/** The blocks of a whole document. */
export function parseMarkdown(markdown: string): Block[] {
  const lines = markdown.replace(/\r\n?/g, '\n').split('\n');
  const blocks: Block[] = [];
  let i = 0;

  const startsBlock = (line: string) =>
    /^#{1,6} /.test(line) ||
    /^>/.test(line) ||
    /^\s*[-*] /.test(line) ||
    /^\d+\. /.test(line) ||
    /^\|/.test(line);

  while (i < lines.length) {
    const line = lines[i];
    if (line.trim() === '') {
      i += 1;
      continue;
    }
    const heading = /^(#{1,6}) (.*)$/.exec(line);
    if (heading) {
      blocks.push({ kind: 'heading', level: heading[1].length, spans: parseInline(heading[2]) });
      i += 1;
      continue;
    }
    if (line.startsWith('>')) {
      const text: string[] = [];
      while (i < lines.length && lines[i].startsWith('>')) {
        text.push(lines[i].replace(/^>\s?/, ''));
        i += 1;
      }
      blocks.push({ kind: 'quote', spans: parseInline(text.join(' ').trim()) });
      continue;
    }
    if (line.startsWith('|') && i + 1 < lines.length && isTableRule(lines[i + 1])) {
      const header = cells(line).map((cell) => parseInline(cell));
      i += 2;
      const rows: Span[][][] = [];
      while (i < lines.length && lines[i].startsWith('|')) {
        rows.push(cells(lines[i]).map((cell) => parseInline(cell)));
        i += 1;
      }
      blocks.push({ kind: 'table', header, rows });
      continue;
    }
    const bullet = /^(\s*)[-*] (.*)$/.exec(line);
    const numbered = /^(\d+)\. (.*)$/.exec(line);
    if (bullet || numbered) {
      const indent = bullet ? bullet[1].length : 0;
      const text = [bullet ? bullet[2] : (numbered as RegExpExecArray)[2]];
      i += 1;
      // A wrapped line of the same item is indented further and starts no block of its own.
      while (
        i < lines.length &&
        lines[i].trim() !== '' &&
        /^\s+/.test(lines[i]) &&
        !startsBlock(lines[i])
      ) {
        text.push(lines[i].trim());
        i += 1;
      }
      const spans = parseInline(text.join(' '));
      blocks.push(
        bullet
          ? { kind: 'bullet', depth: Math.floor(indent / 2), spans }
          : { kind: 'numbered', number: Number((numbered as RegExpExecArray)[1]), spans },
      );
      continue;
    }
    const text: string[] = [];
    while (i < lines.length && lines[i].trim() !== '' && !startsBlock(lines[i])) {
      text.push(lines[i].trim());
      i += 1;
    }
    blocks.push({ kind: 'paragraph', spans: parseInline(text.join(' ')) });
  }
  return blocks;
}

/** Markdown this reader would show as raw symbols: a test checks the bundled documents have none. */
export function leftovers(blocks: Block[]): string[] {
  const texts: string[] = [];
  const visit = (spans: Span[]) => {
    for (const span of spans) if (!span.code) texts.push(span.text);
  };
  for (const block of blocks) {
    if (block.kind === 'table') {
      block.header.forEach(visit);
      block.rows.forEach((row) => row.forEach(visit));
    } else visit(block.spans);
  }
  return texts.filter((text) => /\*\*|__|\]\(|^#|<\/?[a-z]/i.test(text));
}
