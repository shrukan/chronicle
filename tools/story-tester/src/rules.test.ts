import assert from 'node:assert/strict';
import { readdirSync, statSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import type {
  AssetManifest,
  Glossary,
  GlossaryTranslation,
  RulesTranslation,
  Rules,
} from '@chronicle/engine';

const content = new URL('../../../content/', import.meta.url);
const read = <T>(file: string) => JSON.parse(readFileSync(new URL(file, content), 'utf8')) as T;
const rules = read<Rules>('rules.en.json');
const sections = rules.chapters.flatMap((c) => c.sections);

test('rule sections have unique ids and a text', () => {
  assert.equal(new Set(sections.map((s) => s.id)).size, sections.length);
  assert.deepEqual(
    sections.filter((s) => !s.body.length).map((s) => s.id),
    [],
  );
});

test('every picture of the rules exists, is described and is used', () => {
  const used = sections.flatMap((s) =>
    s.body.flatMap((b) => (typeof b === 'object' && 'image' in b && b.image ? [b] : [])),
  );
  assert.deepEqual(
    used.filter((b) => !b.alt).map((b) => b.image),
    [],
  );
  const files = readdirSync(new URL('assets/rules/', content))
    .filter((f) => f.endsWith('.webp'))
    .map((f) => f.replace('.webp', ''));
  assert.deepEqual([...new Set(used.map((b) => b.image!))].sort(), files.sort());
});

test('icons that point to a rule, or stand in its text, are in the manifest', () => {
  const { icons } = read<AssetManifest>('assets/manifest.json');
  const inText = [...JSON.stringify(rules).matchAll(/\{icon:(\w+)\}/g)].map((m) => m[1]!);
  const named = [...sections.flatMap((s) => s.icons ?? []), ...inText];
  assert.deepEqual(
    named.filter((i) => !(i in icons)),
    [],
  );
});

test('glossary terms are unique and lead to rules that exist', () => {
  const terms = read<Glossary>('glossary.en.json').groups.flatMap((g) => g.terms);
  assert.equal(new Set(terms.map((t) => t.id)).size, terms.length);
  assert.deepEqual(
    terms.filter((t) => t.rule && !sections.some((s) => s.id === t.rule)).map((t) => t.id),
    [],
  );
});

test('a rule does not repeat the glossary terms that lead to it anyway', () => {
  const terms = read<Glossary>('glossary.en.json').groups.flatMap((g) => g.terms);
  const repeated = sections.flatMap((s) =>
    terms
      .filter((t) => t.rule === s.id)
      .flatMap((t) => [...t.term.split(', '), ...(t.forms ?? [])])
      .filter((f) => s.terms?.includes(f)),
  );
  assert.deepEqual(repeated, []);
});

test('every form of a glossary term belongs to one term only', () => {
  const english = read<Glossary>('glossary.en.json').groups.flatMap((g) => g.terms);
  const german = Object.values(read<GlossaryTranslation>('glossary.de.json').terms);
  for (const terms of [english, german]) {
    const forms = terms.flatMap((t) => [...t.term.split(', '), ...(t.forms ?? [])]);
    assert.deepEqual(
      forms.filter((f, i) => forms.indexOf(f) !== i),
      [],
    );
  }
});

test('the German rules use every picture with German labels, in the place of its English one', () => {
  const german = read<RulesTranslation>('rules.de.json').sections;
  const used = sections.flatMap((s) =>
    s.body.flatMap((b, i) => {
      const own = german[s.id]?.body[i];
      if (typeof own !== 'object' || !own.image) return [];
      assert.equal(own.image, `de/${typeof b === 'object' && 'image' in b ? b.image : ''}`, s.id);
      return [own.image];
    }),
  );
  const files = readdirSync(new URL('assets/rules/de/', content)).map(
    (f) => `de/${f.replace('.webp', '')}`,
  );
  assert.deepEqual([...new Set(used)].sort(), files.sort());
});

test('no picture or sound is an empty file', () => {
  const files = readdirSync(new URL('assets/', content), {
    recursive: true,
    withFileTypes: true,
  }).filter((f) => f.isFile());
  assert.deepEqual(
    files.filter((f) => !statSync(`${f.parentPath}/${f.name}`).size).map((f) => f.name),
    [],
  );
});

test('the interface pictures are the ones the manifest names', () => {
  const { ui } = read<AssetManifest>('assets/manifest.json');
  const folder = new URL('assets/ui/', content);
  const files = readdirSync(folder, { recursive: true, encoding: 'utf8' }).filter((f) =>
    f.endsWith('.webp'),
  );
  assert.deepEqual(Object.values(ui).sort(), files.map((f) => `ui/${f}`).sort());
});
