/** Finding words in the game's texts: shared by the search, the glossary and the tappable terms. */

/** A text as part of a regular expression. */
export const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** With straight apostrophes, as they are typed; the same length, so positions still hold. */
export const straight = (s: string) => s.replace(/’/g, "'");

/** The names in a glossary entry: "Journal, Journal Track" are two of one term. */
export const splitNames = (term: string) => term.split(', ');
