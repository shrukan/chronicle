import assert from 'node:assert/strict';
import { existsSync, globSync, readFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { describe, it } from 'node:test';
import { textHash } from '@chronicle/engine';
import type {
  Glossary,
  GlossaryTranslation,
  Phrases,
  RuleBlock,
  RuleBlockText,
  Rules,
  RulesTranslation,
  Scenario,
  StringTable,
  TranslatedEntry,
  UiText,
} from '@chronicle/engine';
import { checkTranslation, otherNumbers, shownWords } from './translations.ts';

const ROOT = join(import.meta.dirname, '../../..');
const json = <T>(file: string): T => JSON.parse(readFileSync(join(ROOT, file), 'utf8')) as T;
const LOCALE = 'frontend/src/locale';
const languages = globSync(`${LOCALE}/messages.!(en).json`, { cwd: ROOT }).map(
  (f) => basename(f).split('.')[1]!,
);
const source = globSync('frontend/src/app/**/*.{ts,html}', { cwd: ROOT })
  .filter((f) => !f.endsWith('.spec.ts') && !f.includes('/dev/'))
  .map((f) => readFileSync(join(ROOT, f), 'utf8'));
type Messages = { translations: Record<string, string> };

it('finds the translations', () => assert.ok(languages.includes('de')));

for (const lang of languages) {
  describe(`translation: ${lang}`, () => {
    it("has every one of the app's own texts, with their placeholders, and no others", () => {
      // Extracted by `task frontend:i18n`; project:check fails while it is out of date.
      const english = json<Messages>(`${LOCALE}/messages.en.json`).translations;
      const texts = json<Messages>(`${LOCALE}/messages.${lang}.json`).translations;
      const holes = (s = '') => (s.match(/\{\$[^}]+\}/g) ?? []).sort();
      for (const [id, en] of Object.entries(english)) {
        assert.ok(id in texts, `not translated: ${id} "${en}"`);
        assert.deepEqual(holes(texts[id]), holes(en), en);
      }
      assert.deepEqual(
        Object.keys(texts).filter((id) => !(id in english)),
        [],
      );
    });

    it('has every screen text the app shows', () => {
      const ui = json<UiText>(`content/ui.${lang}.json`);
      const english = json<UiText>('content/ui.en.json');
      assert.deepEqual(
        Object.keys(ui).filter((k) => !(k in english)),
        [],
      );
      const all = source.join('\n');
      // Lists of passage names are not texts.
      const shown = Object.keys(english).filter(
        (k) => all.includes(`'${k}'`) && !k.startsWith('@PassageTracker'),
      );
      assert.deepEqual(
        shown.filter((k) => !(k in ui)),
        [],
      );
    });

    it('has the whole rulebook, block by block, with the same numbers and icons, and up to date', () => {
      const { chapters } = json<Rules>('content/rules.en.json');
      const rules = json<RulesTranslation>(`content/rules.${lang}.json`);
      const sections = chapters.flatMap((c) => c.sections);
      assert.equal(rules.chapters.length, chapters.length);
      assert.deepEqual(Object.keys(rules.sections).sort(), sections.map((s) => s.id).sort());
      const shape = (b: RuleBlock | RuleBlockText) =>
        typeof b === 'string'
          ? 'text'
          : {
              list: 'list' in b ? b.list?.length : undefined,
              example: 'example' in b ? b.example?.length : undefined,
              alt: 'alt' in b && !!b.alt,
            };
      const numbers = (x: unknown) =>
        (JSON.stringify(x).match(/\$?\d+|\{icon:\w+\}/g) ?? []).sort();
      for (const s of sections) {
        const own = rules.sections[s.id]!;
        assert.deepEqual(own.body.map(shape), s.body.map(shape), s.id);
        const texts = s.body.map((b) =>
          typeof b === 'object' && 'image' in b ? { ...b, image: '' } : b,
        );
        assert.deepEqual(numbers(own.body), numbers(texts), s.id);
        assert.equal(
          own.from,
          textHash(JSON.stringify([s.title, s.body])),
          `${s.id}: the English has changed`,
        );
      }
    });

    it('has every term of the glossary, up to date', () => {
      const { groups } = json<Glossary>('content/glossary.en.json');
      const own = json<GlossaryTranslation>(`content/glossary.${lang}.json`);
      const terms = groups.flatMap((g) => g.terms);
      assert.deepEqual(
        Object.keys(own.groups),
        groups.map((g) => g.id),
      );
      assert.deepEqual(Object.keys(own.terms).sort(), terms.map((t) => t.id).sort());
      for (const t of terms)
        assert.equal(
          own.terms[t.id]!.from,
          textHash(JSON.stringify([t.term, t.text])),
          `${t.id}: the English has changed`,
        );
    });

    for (const file of globSync(`content/*/strings.${lang}.json`, { cwd: ROOT })) {
      const dir = dirname(file);
      it(`${basename(dir)}: keeps placeholders, icons and markup, and is up to date`, () => {
        const report = checkTranslation(
          json<StringTable>(join(dir, 'strings.en.json')),
          json<Record<string, TranslatedEntry>>(file),
        );
        // Keys only: the texts would give the story away.
        assert.deepEqual(
          { ...report, missing: report.missing.length },
          { missing: 0, unknown: [], outdated: [], broken: [] },
        );
      });
      it(`${basename(dir)}: gives the same numbers in its rules`, () => {
        const scenario = json<Scenario>(join(dir, 'scenario.json'));
        assert.deepEqual(
          otherNumbers(
            scenario,
            json<StringTable>(join(dir, 'strings.en.json')),
            json<StringTable>(file),
          ),
          [],
        );
      });
      it(`${basename(dir)}: translates the words the story logic shows`, () => {
        assert.ok(existsSync(join(ROOT, dir, `phrases.${lang}.json`)));
        const phrases = json<Phrases>(join(dir, `phrases.${lang}.json`));
        const missing = shownWords(json<Scenario>(join(dir, 'scenario.json'))).filter(
          (w) => !Object.hasOwn(phrases.all, w),
        );
        assert.equal(missing.length, 0, `${missing.length} words without a translation`);
      });
    }
  });
}
