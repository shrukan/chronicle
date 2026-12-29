/** Checks of a translated string table against the English one; reports keys, never texts. */
import {
  textHash,
  type Expr,
  type Node,
  type ReadingMode,
  type Scenario,
  type StringTable,
  type TranslatedEntry,
} from '@chronicle/engine';
import { eachNode } from './walk.ts';

export interface TranslationReport {
  /** English texts without a translation. */
  missing: string[];
  /** Translations of texts that no longer exist. */
  unknown: string[];
  /** Translated from an English text that has changed since (`key mode`). */
  outdated: string[];
  /** Placeholders, icons, bold or line breaks differ from the English text (`key mode`). */
  broken: string[];
}

/** What a translation has to keep: icons and placeholders (in any order), bold pairs, lines. */
const frame = (s: string) =>
  JSON.stringify([
    (s.match(/\{[^}]*\}/g) ?? []).sort(),
    (s.match(/\*\*/g) ?? []).length,
    (s.match(/\n/g) ?? []).length,
  ]);

export function checkTranslation(
  english: StringTable,
  table: Record<string, TranslatedEntry>,
): TranslationReport {
  const report: TranslationReport = { missing: [], unknown: [], outdated: [], broken: [] };
  for (const key of Object.keys(english)) if (!table[key]) report.missing.push(key);
  for (const [key, entry] of Object.entries(table)) {
    const en = english[key];
    if (!en) {
      report.unknown.push(key);
      continue;
    }
    for (const mode of ['full', 'short'] as ReadingMode[]) {
      const [from, to] = [en[mode], entry[mode]];
      if (from === undefined && to === undefined) continue;
      if (from === undefined || to === undefined || entry.from[mode] !== textHash(from))
        report.outdated.push(`${key} ${mode}`);
      else if (frame(from) !== frame(to)) report.broken.push(`${key} ${mode}`);
    }
  }
  return report;
}

/** Keys of rules texts (all but the story and its titles) whose translation has other numbers. */
export function otherNumbers(s: Scenario, english: StringTable, table: StringTable): string[] {
  const numbers = (key: string, t: StringTable) =>
    JSON.stringify((t[key]?.full.replace(/\{[^}]*\}/g, '').match(/\d+/g) ?? []).sort());
  const keys = new Set<string>();
  eachNode(s, (n: Node) => {
    if (
      n.t === 'link' ||
      n.t === 'prompt' ||
      (n.t === 'text' && (n.kind === 'instruction' || n.kind === 'command'))
    )
      keys.add(n.key);
  });
  return [...keys].filter((k) => table[k] && numbers(k, english) !== numbers(k, table));
}

/**
 * The words in the story logic that players get to see: texts given to placeholders, directly or
 * through variables. Each is a piece as the engine shows it (see `ShownArgs.parts`).
 */
export function shownWords(s: Scenario): string[] {
  const sets = new Map<string, Expr[]>();
  const shown: Expr[] = [];
  eachNode(s, (n: Node) => {
    if (n.t === 'set') sets.set(n.var, [...(sets.get(n.var) ?? []), n.value]);
    if (n.t === 'text' || n.t === 'link' || n.t === 'prompt') shown.push(...(n.args ?? []));
    if (n.t === 'ui' && n.args?.['textArgs']) shown.push(n.args['textArgs']);
  });
  const words = new Set<string>();
  const seen = new Set<string>();
  const literal = (v: unknown): void => {
    if (Array.isArray(v)) v.forEach(literal);
    else if (typeof v === 'string' && /\p{L}/u.test(v)) words.add(v);
  };
  const visit = (e: Expr): void => {
    if ('lit' in e) literal(e.lit);
    else if ('var' in e) {
      if (seen.has(e.var)) return;
      seen.add(e.var);
      literal(s.variables[e.var]);
      sets.get(e.var)?.forEach(visit);
    } else if ('cases' in e) e.cases.forEach((c) => visit(c.value));
    else if ('fn' in e) e.args.forEach(visit);
    // The key only picks an element; it is not shown.
    else if ('at' in e) visit(e.at);
    else if ('op' in e && e.op === '+' && 'b' in e) [e.a, e.b].forEach(visit);
  };
  shown.forEach(visit);
  return [...words].sort();
}
