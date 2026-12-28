import type { Glossary, Out, Rules, RuleSection, TextKind } from '@chronicle/engine';
import { eachOut } from './story-output';

/** Finding rules: by the words of a storybook page, and by searching. Plain functions. */

/** The glossary as a chapter of the rules. */
export function glossaryChapter({ title, intro, groups }: Glossary): Rules['chapters'][number] {
  return {
    title,
    sections: groups.map((g) => ({
      id: `glossary-${g.id}`,
      title: g.title,
      body: [intro, { terms: g.terms }],
    })),
  };
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * The sections a page's instructions and choices mention, in reading order. Flavour text doesn't
 * count, and terms match in their exact case: the game writes its own words with a capital.
 */
export function rulesFor(
  sections: readonly RuleSection[],
  page: Out[],
  text: (key: string, kind?: TextKind) => string,
): RuleSection[] {
  const targets = new Map<string, RuleSection[]>();
  const point = (key: string, section: RuleSection) =>
    targets.set(key, [...(targets.get(key) ?? []), section]);
  for (const s of sections) {
    for (const t of s.terms ?? []) point(t, s);
    for (const i of s.icons ?? []) point(`{icon:${i}}`, s);
    for (const u of s.screens ?? []) point(`screen:${u}`, s);
  }
  // Longest first: "Vanity Estate Upgrade" is not also an "Estate Upgrade".
  const terms = [...targets.keys()].filter((k) => !/^(\{icon|screen):/.test(k));
  terms.sort((a, b) => b.length - a.length);
  if (!terms.length) return [];
  const mention = new RegExp(`\\{icon:\\w+\\}|\\b(${terms.map(escape).join('|')})s?\\b`, 'g');

  const found = new Set<RuleSection>();
  const add = (key: string) => targets.get(key)?.forEach((s) => found.add(s));
  eachOut(page, (o) => {
    if (o.t === 'ui') add(`screen:${o.ui}`);
    const shown =
      o.t === 'link' ? text(o.key) : o.t === 'text' && o.kind === 'instruction' ? text(o.key) : '';
    for (const m of shown.matchAll(mention)) add(m[1] ?? m[0]);
  });
  return [...found];
}

/** A section's texts without markup. */
export function plainText(section: RuleSection): string {
  return section.body
    .flatMap((b) =>
      typeof b === 'string'
        ? [b]
        : 'list' in b
          ? b.list
          : 'example' in b
            ? b.example
            : 'terms' in b
              ? b.terms.map((t) => `${t.term} – ${t.text}`)
              : [],
    )
    .join(' ')
    .replace(/\{icon:\w+\}|\*/g, '')
    .replace(/\s+/g, ' ');
}

export interface RuleHit {
  section: RuleSection;
  /** The text around the first match; empty when only the title matches. */
  before: string;
  match: string;
  after: string;
}

/** Same length as `s`, so positions found in it hold for the original too. */
const fold = (s: string) => s.toLowerCase().replace(/’/g, "'");

/** Words of a question that say nothing about its subject ("what is a resource?"). */
const FILLER = new Set(
  'a an the is are do does can could i we you my what when where which who how why to of'.split(
    ' ',
  ),
);

/** Matches a text at the start of a word: "tie" finds "tied", not "abilities"; "VP" finds "8VP". */
const wordStart = (s: string) => new RegExp(`(?<!\\p{L})${escape(s)}`, 'u');

/** Sections with every word of the query; by title first, then by the whole phrase. */
export function searchRules(sections: readonly RuleSection[], query: string): RuleHit[] {
  const all = fold(query)
    .split(/[\s?!.,;:"“”]+/)
    .filter(Boolean);
  const words = all.some((w) => !FILLER.has(w)) ? all.filter((w) => !FILLER.has(w)) : all;
  if (!words.length) return [];
  const phrase = words.join(' ');
  const starts = words.map(wordStart);
  const hits = sections.flatMap((section) => {
    const title = fold(section.title);
    const body = plainText(section);
    const folded = fold(body);
    if (!starts.every((w) => w.test(title) || w.test(folded))) return [];
    const found = [wordStart(phrase), ...starts].map((w) => w.exec(folded)).find((m) => m);
    const at = found?.index ?? -1;
    const end = at + (found?.[0].length ?? 0);
    const from = Math.max(0, body.lastIndexOf(' ', Math.max(0, at - 40)) + 1);
    const to = body.indexOf(' ', end + 70);
    const inTitle = starts.filter((w) => w.test(title)).length;
    const rank = [
      title.startsWith(phrase),
      inTitle === starts.length,
      wordStart(phrase).test(folded),
      inTitle > 0,
      true,
    ].indexOf(true);
    return [
      {
        rank,
        section,
        before: at < 0 ? '' : (from > 0 ? '… ' : '') + body.slice(from, at),
        match: at < 0 ? '' : body.slice(at, end),
        after: at < 0 ? '' : to < 0 ? body.slice(end) : `${body.slice(end, to)} …`,
      },
    ];
  });
  return hits
    .sort((a, b) => a.rank - b.rank)
    .map(({ section, before, match, after }) => ({ section, before, match, after }));
}
