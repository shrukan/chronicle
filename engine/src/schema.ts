/**
 * Chronicle story data format.
 *
 * A scenario is pure data: passages contain a tree of nodes (logic + references to
 * translatable text), and all human-readable text lives in per-language string tables.
 * The same data drives the app, the story tester and any exporter.
 */

export const FORMAT_VERSION = 1;

/** Story values are strictly typed; a variable keeps the type of its initial value. */
export type Value = string | number | boolean | Value[];

/** The name variable of each player, A to E: a game has up to five players. */
export const PLAYER_NAME_VARIABLES = ['nameA', 'nameB', 'nameC', 'nameD', 'nameE'] as const;

/**
 * Variables the app sets instead of the story, the same in every scenario: the setup (player
 * count, village, a name per player) and the winner the scoring screens report. Name → type.
 */
export const APP_VARIABLES = {
  players: 'number',
  townname: 'string',
  ...Object.fromEntries(PLAYER_NAME_VARIABLES.map((v) => [v, 'string'])),
  winnerName: 'string',
} as const satisfies Record<string, 'number' | 'string'>;

export interface Scenario {
  format: typeof FORMAT_VERSION;
  id: string;
  /** Passage the story starts in. */
  start: string;
  /** Initial value of every story variable; it also fixes the variable's type. */
  variables: Record<string, Value>;
  passages: Record<string, Passage>;
}

export interface Passage {
  name: string;
  /** Tags from the original, plus `ending` for passages that end the story. */
  tags: string[];
  body: Node[];
  /** Named sub-threads revealed by hook links (Harlowe hooks / Cradle fragments). */
  fragments: Record<string, Node[]>;
  source?: SourceRef;
}

export interface SourceRef {
  file: string;
  line: number;
}

// ---------------------------------------------------------------------------
// Nodes
// ---------------------------------------------------------------------------

export type Node =
  | TextNode
  | BreakNode
  | BlockNode
  | IfNode
  | SetNode
  | LinkNode
  | GotoNode
  | IncludeNode
  | PromptNode
  | UiNode
  | ManualNode;

/**
 * What a piece of text is for: `narrative` (flavour text), `instruction` (game rules and
 * actions), `command` (instructions about the app itself, e.g. handing the storybook to a
 * player), `title`. Reading modes may only rewrite `narrative`.
 */
export type TextKind = 'narrative' | 'instruction' | 'command' | 'title';

/**
 * A run of inline rich text. The string table entry may contain:
 *   **bold**  *italic*  {icon:NAME}  {0} {1} … (placeholders filled from `args`)
 */
export interface TextNode {
  t: 'text';
  key: string;
  kind: TextKind;
  /** Set on a `command` that passes the storybook to another player. */
  role?: TextRole;
  args?: Expr[];
}

export type TextRole = 'handover';

export interface BreakNode {
  t: 'br';
}

/** Visually grouped content, e.g. a setup box or a hub section. */
export interface BlockNode {
  t: 'block';
  style: BlockStyle;
  body: Node[];
  /** Setup pop-ups: passage to continue with once the players confirm. */
  next?: Expr;
  /** How the box's lines read: separate `items` (a list) or `steps` in order (numbered). */
  list?: BlockList;
}

export type BlockList = 'items' | 'steps';

/** String key for the button that confirms a setup pop-up. */
export const SETUP_CONTINUE_KEY = 'common.setupContinue';

export type BlockStyle = 'setup' | 'setupEvent' | 'hubTitle' | 'hubDetails' | 'heading';

export interface IfNode {
  t: 'if';
  /** Evaluated in order; a branch without `cond` is the `else`. */
  branches: { cond?: Expr; body: Node[] }[];
}

export interface SetNode {
  t: 'set';
  var: string;
  value: Expr;
}

/**
 * A clickable link. It either navigates to a passage (`to`) or reveals a fragment of
 * the current passage in place (`reveal`). A reveal link works once: with `replace: true`
 * the fragment's output takes its place, otherwise the output follows the link, which
 * stays visible as plain text.
 */
export interface LinkNode {
  t: 'link';
  key: string;
  /** Placeholder values for the label, as in TextNode. */
  args?: Expr[];
  to?: Expr;
  reveal?: string;
  /** Passage that owns the revealed fragment, when it isn't the current one. */
  revealFrom?: string;
  replace?: boolean;
  /** Set on a link that only moves the reading on ("Continue…"): no decision, no secret. */
  role?: LinkRole;
}

export type LinkRole = 'continue';

/** Immediately leave the current passage. */
export interface GotoNode {
  t: 'goto';
  to: Expr;
}

/** Render another passage inline (Harlowe `(display:)`). */
export interface IncludeNode {
  t: 'include';
  passage: Expr;
}

/** Ask the players for a value and store it. */
export interface PromptNode {
  t: 'prompt';
  var: string;
  input: 'number' | 'text';
  key: string;
  /** Placeholder values for the question, as in TextNode. */
  args?: Expr[];
}

/**
 * App screen that is not story text, e.g. the end-of-round screen. With a `next` argument
 * the story waits until the app reports the screen as done (see `Story.click`).
 */
export interface UiNode {
  t: 'ui';
  ui: string;
  args?: Record<string, Expr>;
}

/** Source code the converter could not interpret. Must be resolved by hand. */
export interface ManualNode {
  t: 'manual';
  reason: string;
  code: string;
  source?: SourceRef;
}

// ---------------------------------------------------------------------------
// Expressions
// ---------------------------------------------------------------------------

export type Expr =
  | { lit: Value }
  | { var: string }
  | { op: BinaryOp; a: Expr; b: Expr }
  | { op: 'not' | 'neg'; a: Expr }
  | { fn: FnName; args: Expr[] }
  /** List element; `key` is 1-based or an ordinal ("1st", "2nd", "last", "2ndlast"). */
  | { at: Expr; key: Expr }
  /** First matching case wins; used for values that depend on a condition. */
  | { cases: { cond?: Expr; value: Expr }[] }
  | { unknown: string };

export type BinaryOp = '==' | '!=' | '<' | '<=' | '>' | '>=' | '&&' | '||' | '+' | '-' | '*' | '/' | '%';

/**
 * Built-in functions. `either` picks one argument, `random` an integer in a range,
 * `num`/`str` convert between text and numbers, `array` builds a list, `count(list, x)`
 * counts entries equal to x, `max`/`min` take numbers or one list, `replace(text, from, to)`
 * replaces every occurrence in a text.
 */
export type FnName = 'either' | 'random' | 'num' | 'str' | 'array' | 'shuffled' | 'max' | 'min' | 'count' | 'replace';

// ---------------------------------------------------------------------------
// Text
// ---------------------------------------------------------------------------

/** `easy`: plain English for non-native speakers; `short`: condensed to about a third. */
export type ReadingMode = 'full' | 'easy' | 'short';

export interface StringEntry {
  full: string;
  easy?: string;
  /** Like `shortReviewed`, for the easy text. */
  easyReviewed?: boolean;
  short?: string;
  /**
   * A person has checked the short text. Unchecked texts show too (the versions are in beta);
   * the flag tracks what is left to review.
   */
  shortReviewed?: boolean;
}

/** One language: key → text. */
export type StringTable = Record<string, StringEntry>;

/**
 * A translated string table's entry: what `StringEntry` holds, plus the hash of the English text
 * each version was translated from (`textHash`), so the tester can tell when English has changed.
 */
export interface TranslatedEntry extends StringEntry {
  from: Partial<Record<ReadingMode, string>>;
}

/**
 * Words the story logic holds and shows through placeholders (`phrases.<lang>.json`): English →
 * translation. The logic compares the English words, so they are translated only when shown.
 */
export interface Phrases {
  all: Record<string, string>;
  /** For one text (by string key) where the word needs another form, e.g. another case. */
  only?: Record<string, Record<string, string>>;
}

// ---------------------------------------------------------------------------
// Extras (`extras.json`): data the app shows outside the story text
// ---------------------------------------------------------------------------

export interface ScenarioExtras {
  /** Keyed by the `progress` argument of the end-of-round screen; values are string keys. */
  endOfRound: Record<string, { round: number; text: string; then: string }>;
  /** Log book entry per passage; values are string keys. */
  logBook: Record<string, { title: string; location: string; summary: string }>;
  /** Voice-over clips per passage, as paths of the original Unity assets. */
  voiceOver: Record<string, { male?: string; female?: string }>;
}

// ---------------------------------------------------------------------------
// Assets (`assets/manifest.json`) and screen texts (`ui.en.json`)
// ---------------------------------------------------------------------------

/** Paths are relative to the assets folder. */
export interface AssetManifest {
  /** Icon name as used in `{icon:NAME}`. */
  icons: Record<string, string>;
  /** Setup picture name as set in `_SetupImage`. */
  setup: Record<string, string>;
  /** UI art, keyed by its path in the original (lower-case, dashes). */
  ui: Record<string, string>;
  /** Story music per scenario (a scenario without its own track uses the title music) and the endings' music. */
  music: { title: string; scenario: Record<string, string>; ending?: string };
  effects: Record<string, string>;
  /** Passage → voice-over clips. */
  voiceOver: Record<string, { male?: string; female?: string }>;
  /** Source files that were not available when the assets were extracted. */
  missing: string[];
}

/**
 * Generated voice-over (`assets/voices.json`, written by tools/voice): voices beside the
 * original recordings, and per passage and voice a clip for each reading mode with its own text.
 */
export interface GeneratedVoices {
  /** Voice id → name shown in the settings. */
  voices: Record<string, string>;
  clips: Record<string, Record<string, Partial<Record<ReadingMode, string>>>>;
  /** Scenario id → its introduction's passage, for the voice test page. */
  intros?: Record<string, string>;
}

// ---------------------------------------------------------------------------
// Rules (`rules.en.json`): the board game's rulebook; `glossary.en.json`: its terms in short
// ---------------------------------------------------------------------------

/** The rules of the rulebook, word for word. Texts use the string-table markup. */
export interface Rules {
  chapters: { title: string; sections: RuleSection[] }[];
}

export interface RuleSection {
  id: string;
  title: string;
  /** Page of the printed rulebook; none for the glossary, which is the app's own. */
  page?: number;
  /** Words that point to this section when a storybook page uses them (exact case, or plural). */
  terms?: string[];
  /** Icons (`{icon:NAME}`) that point to it. */
  icons?: string[];
  /** App screens (`UiNode.ui`) that point to it. */
  screens?: string[];
  body: RuleBlock[];
}

/**
 * A paragraph, a list, a framed example or note, a picture (`assets/rules/<image>.webp`), or
 * terms with their explanations (the glossary).
 */
export type RuleBlock =
  | string
  | { list: string[]; ordered?: boolean }
  | { example: string[]; image?: string; alt?: string }
  | { image: string; alt: string }
  | { terms: GlossaryTerm[] };

export interface GlossaryTerm {
  id?: string;
  term: string;
  text: string;
  /** The rule behind it (a section's id). */
  rule?: string;
  /** Its other forms (plural, cases): a page's words are looked up with them too. */
  forms?: string[];
  /** In a translation: the name on the components, which are in English. */
  printed?: string;
}

/** The game's terms, explained in the app's own words (`glossary.en.json`). */
export interface Glossary {
  title: string;
  intro: string;
  groups: { id: string; title: string; terms: (GlossaryTerm & { id: string })[] }[];
  /** Names on tiles that contain a term but do not mean it ("Personal Library"). */
  names?: string[];
}

/**
 * A translation of the rules (`rules.<lang>.json`): texts only, block by block; pages, links and
 * pictures without labels of their own stay in the English file. `from`: `textHash` of the English `[title, body]`.
 */
export interface RulesTranslation {
  chapters: string[];
  sections: Record<string, { title: string; body: RuleBlockText[]; from: string }>;
}
/** `image`: a copy of the picture with translated labels (`de/knowledge`); otherwise the English one. */
export type RuleBlockText = string | { list?: string[]; example?: string[]; image?: string; alt?: string };

/** A translation of the glossary; `from`: `textHash` of the English `[term, text]`. */
export interface GlossaryTranslation {
  title: string;
  intro: string;
  groups: Record<string, string>;
  terms: Record<string, { term: string; text: string; forms?: string[]; from: string }>;
}

/**
 * Screen texts of the original app: object paths (`UI/MainMenu/…`) → text, and
 * `@Script.field` → text or list (texts the original's scripts assemble). A text with easy or
 * short variants (e.g. a scenario's description) is an entry like a story string.
 */
export type UiText = Record<string, string | string[] | StringEntry>;
