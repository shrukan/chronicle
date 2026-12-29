import {
  parseMarkup,
  type Glossary,
  type GlossaryTranslation,
  type Out,
  type TextKind,
} from '@chronicle/engine';
import type { TextOut } from './story-output';

/** The game's terms in a page's text, which open the rule behind them. */

/** A term in a text: a part of one of its spans (see `parseMarkup`), and the rule's section. */
export interface TermLink {
  span: number;
  start: number;
  end: number;
  rule: string;
  /** The term's id in the glossary. */
  id: string;
}

/** Every form of the terms that have a rule, in the language shown. */
export interface TermIndex {
  pattern: RegExp;
  byForm: ReadonlyMap<string, { id: string; rule: string }>;
  /** "Chemistry and Engineering Master's": the first word is part of a tile's name, too. */
  joined: RegExp;
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const plain = (s: string) => s.replace(/’/g, "'");
/** "Journal, Journal Track" are two names of one term. */
const names = (term: string) => term.split(', ');

export function termIndex(english: Glossary, translation?: GlossaryTranslation): TermIndex {
  const byForm = new Map<string, { id: string; rule: string }>();
  const printed = new Set<string>();
  for (const t of english.groups.flatMap((g) => g.terms)) {
    if (!t.rule) continue;
    const shown = translation?.terms[t.id] ?? t;
    for (const form of [...names(shown.term), ...(shown.forms ?? [])])
      byForm.set(plain(form), { id: t.id, rule: t.rule });
    if (translation) names(t.term).forEach((n) => printed.add(plain(n)));
  }
  // Longest first: "Vanity Estate Upgrade" is not also an "Estate Upgrade".
  const any = (words: Iterable<string>) =>
    [...words]
      .sort((a, b) => b.length - a.length)
      .map(escape)
      .join('|');
  // A translation's printed name belongs to the word before it: "Kirche (Church)".
  const bracket = printed.size ? `(?: \\((?:${any(printed)})\\))?` : '';
  // Not inside a longer word or before a hyphen ("Church-goer"); after one it counts ("A-Experiment").
  const pattern = byForm.size
    ? `(?<![\\p{L}\\p{N}])(${any([...byForm.keys(), ...(english.names ?? []).map(plain)])})(?![\\p{L}\\p{N}]|-\\p{L})${bracket}`
    : '(?!)';
  const tiles = (english.names ?? []).map(plain);
  const joined = tiles.length ? new RegExp(`^ and (?:${any(tiles)})`, 'u') : /(?!)/;
  return { pattern: new RegExp(pattern, 'gu'), byForm, joined };
}

/**
 * The first mention of each term on a page, by the text it stands in. Only in instructions:
 * flavour text stays free of links. `items` lists a level of the page as it is shown, without
 * what is a button as a whole.
 */
export function termLinks(
  index: TermIndex,
  page: Out[],
  text: (key: string, kind?: TextKind) => string,
  args: (o: TextOut) => string[],
  items: (out: Out[]) => Out[] = (out) => out,
): Map<Out, TermLink[]> {
  const links = new Map<Out, TermLink[]>();
  const seen = new Set<string>();
  const visit = (out: Out[]) => {
    for (const o of items(out)) {
      if (o.t === 'block' || o.t === 'group') visit(o.children);
      if (o.t !== 'text' || o.kind !== 'instruction') continue;
      const found: TermLink[] = [];
      const spans = parseMarkup(text(o.key, o.kind), args(o));
      /** The text from a place on, across bold and italics. */
      const from = (span: number, at: number) =>
        plain(
          spans
            .slice(span)
            .map((s) => (s.t === 'text' ? s.text : ' '))
            .join('')
            .slice(at),
        );
      spans.forEach((s, span) => {
        if (s.t !== 'text') return;
        for (const m of plain(s.text).matchAll(index.pattern)) {
          const term = index.byForm.get(m[1]!);
          if (!term || seen.has(term.id)) continue;
          if (index.joined.test(from(span, m.index + m[0].length))) continue;
          seen.add(term.id);
          found.push({ span, start: m.index, end: m.index + m[0].length, ...term });
        }
      });
      if (found.length) links.set(o, found);
    }
  };
  visit(page);
  return links;
}
