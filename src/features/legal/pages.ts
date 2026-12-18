// The legal pages inside the app: the terms, the privacy policy, the community guidelines, the child
// safety standards and how to delete an account. They are copied from docs/legal by
// scripts/bundle-legal.mjs, so the app shows exactly the drafts (with their "Draft" notice), even
// offline. Once they are on Metz's website, links can point there instead.
import documents from './documents.json';

export type LegalPageId = keyof typeof documents;

export type LegalPage = { file: string; title: string; markdown: string };

export const legalPages: Record<LegalPageId, LegalPage> = documents;

export function isLegalPageId(id: unknown): id is LegalPageId {
  return typeof id === 'string' && Object.hasOwn(documents, id);
}

export type LinkTarget = { kind: 'page'; id: LegalPageId } | { kind: 'web'; url: string } | null;

/**
 * Where a link in a legal page goes: another legal page in the app, a web page or an email, or
 * nowhere (links to the project's own files, which aren't part of the app).
 */
export function linkTarget(href: string): LinkTarget {
  if (/^(https:\/\/|mailto:)/i.test(href)) return { kind: 'web', url: href };
  const file = href.split('#')[0];
  const id = (Object.keys(documents) as LegalPageId[]).find((key) => documents[key].file === file);
  return id ? { kind: 'page', id } : null;
}
