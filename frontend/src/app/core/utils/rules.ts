import type {
  Glossary,
  GlossaryTerm,
  GlossaryTranslation,
  Out,
  RuleBlock,
  Rules,
  RuleSection,
  RulesTranslation,
  TextKind,
} from '@chronicle/engine';
import { eachOut } from './story-output';
import { escapeRegExp, splitNames, straight } from './words';

/** The rules in the chosen language, and finding them: by a storybook page's words, by searching. */

/** The rulebook with another language's texts; a section not translated yet stays English. */
export function translateRules(english: Rules, translation: RulesTranslation): Rules {
  return {
    chapters: english.chapters.map((c, i) => ({
      title: translation.chapters[i] ?? c.title,
      sections: c.sections.map((s) => {
        const own = translation.sections[s.id];
        if (!own) return s;
        const body = s.body.map((b, j): RuleBlock => {
          const text = own.body[j];
          if (text === undefined || typeof text === 'string') return text ?? b;
          return { ...(b as object), ...text } as RuleBlock;
        });
        return { ...s, title: own.title, body };
      }),
    })),
  };
}

/** The rules with every word that points to a section: its own, and the glossary's terms. */
export function linkTerms(rules: Rules, glossary: Glossary): Rules {
  const terms = glossary.groups.flatMap((g) => g.terms);
  const forms = (t: GlossaryTerm) => [...splitNames(t.term), ...(t.forms ?? [])];
  const linked = (s: RuleSection): RuleSection => {
    const own = s.terms ?? [];
    const named = terms.filter(
      (t) => (t.rule === s.id && t.onPage !== false) || forms(t).some((f) => own.includes(f)),
    );
    return { ...s, terms: [...new Set([...own, ...named.flatMap(forms)])] };
  };
  return {
    chapters: rules.chapters.map((c) => ({ ...c, sections: c.sections.map(linked) })),
  };
}

/** The glossary as a chapter of the rules; in a translation with the printed English names. */
export function glossaryChapter(
  english: Glossary,
  translation?: GlossaryTranslation,
): Rules['chapters'][number] {
  const { title, intro } = translation ?? english;
  const sections = english.groups.map((g): RuleSection => {
    const terms = g.terms.map(({ id, term, text, rule, forms }) => {
      const own = translation?.terms[id];
      return own
        ? { id, term: own.term, text: own.text, rule, forms: own.forms, printed: term }
        : { id, term, text, rule, forms };
    });
    const title = translation?.groups[g.id] ?? g.title;
    return { id: `glossary-${g.id}`, title, body: [intro, { terms }] };
  });
  return { title, sections };
}

/**
 * The sections a page's instructions and choices mention, in reading order. Flavour text doesn't
 * count, and terms match in their exact case: the game writes its own words with a capital.
 * `text` gives the English text in every language, as the terms are English.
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
    for (const t of s.terms ?? []) point(straight(t), s);
    for (const i of s.icons ?? []) point(`{icon:${i}}`, s);
    for (const u of s.screens ?? []) point(`screen:${u}`, s);
  }
  // Longest first: "Vanity Estate Upgrade" is not also an "Estate Upgrade".
  const terms = [...targets.keys()].filter((k) => !/^(\{icon|screen):/.test(k));
  terms.sort((a, b) => b.length - a.length);
  if (!terms.length) return [];
  const mention = new RegExp(`\\{icon:\\w+\\}|\\b(${terms.map(escapeRegExp).join('|')})s?\\b`, 'g');

  const found = new Set<RuleSection>();
  const add = (key: string) => targets.get(key)?.forEach((s) => found.add(s));
  eachOut(page, (o) => {
    if (o.t === 'ui') add(`screen:${o.ui}`);
    const shown =
      o.t === 'link' ? text(o.key) : o.t === 'text' && o.kind === 'instruction' ? text(o.key) : '';
    for (const m of straight(shown).matchAll(mention)) add(m[1] ?? m[0]);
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
              ? b.terms.map((t) => [t.term, t.printed, t.text].filter(Boolean).join(' – '))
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
const fold = (s: string) => straight(s.toLowerCase());

/** Words of a question that say nothing about its subject ("what is a resource?"). */
const FILLER = new Set(
  (
    'a an the is are do does can could i we you my what when where which who how why to of ' +
    'der die das den dem ein eine einen ist sind kann darf ich wir ihr was wann wo wer wie warum zu von'
  ).split(' '),
);

/** Matches a text at the start of a word: "tie" finds "tied", not "abilities"; "VP" finds "8VP". */
const wordStart = (s: string) => new RegExp(`(?<!\\p{L})${escapeRegExp(s)}`, 'u');

/** The words a query is about; its filler only when there is nothing else. */
function queryWords(query: string): string[] {
  const all = fold(query)
    .split(/[\s?!.,;:"“”]+/)
    .filter(Boolean);
  return all.some((w) => !FILLER.has(w)) ? all.filter((w) => !FILLER.has(w)) : all;
}

/** Everything a term is called: "Journal, Journal Track" are two names of one term. */
const termNames = (t: GlossaryTerm) =>
  [...splitNames(t.term), ...(t.forms ?? []), ...(t.printed ? splitNames(t.printed) : [])].map(
    fold,
  );

/** The terms of the glossary, which is a part of the rules. */
export function glossaryTerms(sections: readonly RuleSection[]): GlossaryTerm[] {
  return sections.flatMap((s) =>
    s.body.flatMap((b) => (typeof b === 'object' && 'terms' in b ? b.terms : [])),
  );
}

/** The terms a query names, at most three: the exact name first, then names with a word like it. */
export function searchTerms(terms: readonly GlossaryTerm[], query: string): GlossaryTerm[] {
  const phrase = queryWords(query).join(' ');
  if (!phrase) return [];
  const named = (is: (name: string) => boolean) => terms.filter((t) => termNames(t).some(is));
  // One or two letters begin too many words.
  const like = phrase.length < 3 ? /(?!)/ : wordStart(phrase);
  return [...new Set([...named((n) => n === phrase), ...named((n) => like.test(n))])].slice(0, 3);
}

/**
 * The terms a section is about: those it is the rule of, when its title names them. What follows
 * a dash only lists places ("Ingredients - Park, Blacksmith").
 */
export function titleTerms(terms: readonly GlossaryTerm[], section: RuleSection): GlossaryTerm[] {
  const title = fold(section.title).split(/ [-–] /)[0]!;
  const named = (n: string) =>
    new RegExp(`(?<!\\p{L})${escapeRegExp(n)}(?!\\p{L})`, 'u').test(title);
  return terms.filter((t) => t.rule === section.id && termNames(t).some(named));
}

/** Sections with every word of the query; by title first, then by the whole phrase. */
export function searchRules(sections: readonly RuleSection[], query: string): RuleHit[] {
  const words = queryWords(query);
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
