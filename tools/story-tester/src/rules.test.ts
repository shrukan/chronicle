import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import type { AssetManifest, Rules } from '@chronicle/engine';

const content = new URL('../../../content/', import.meta.url);
const read = <T>(file: string) => JSON.parse(readFileSync(new URL(file, content), 'utf8')) as T;
const rules = read<Rules>('rules.en.json');
const sections = rules.chapters.flatMap((c) => c.sections);

test('rule sections have unique ids and a text', () => {
  assert.equal(new Set(sections.map((s) => s.id)).size, sections.length);
  assert.deepEqual(sections.filter((s) => !s.body.length).map((s) => s.id), []);
});

test('every picture of the rules exists, is described and is used', () => {
  const used = sections.flatMap((s) =>
    s.body.flatMap((b) => (typeof b === 'object' && 'image' in b && b.image ? [b] : [])),
  );
  assert.deepEqual(used.filter((b) => !b.alt).map((b) => b.image), []);
  const files = readdirSync(new URL('assets/rules/', content)).map((f) => f.replace('.webp', ''));
  assert.deepEqual([...new Set(used.map((b) => b.image!))].sort(), files.sort());
});

test('icons that point to a rule, or stand in its text, are in the manifest', () => {
  const { icons } = read<AssetManifest>('assets/manifest.json');
  const inText = [...JSON.stringify(rules).matchAll(/\{icon:(\w+)\}/g)].map((m) => m[1]!);
  const named = [...sections.flatMap((s) => s.icons ?? []), ...inText];
  assert.deepEqual(named.filter((i) => !(i in icons)), []);
});
