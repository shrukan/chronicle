import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import type { Expr } from '@chronicle/engine';

const content = new URL('../../../content/', import.meta.url);
const scenarios = readdirSync(content, { recursive: true, encoding: 'utf8' }).filter((f) =>
  f.endsWith('scenario.json'),
);

/** Every hand-over text in a tree of nodes. */
function handovers(node: unknown): { key: string; args?: Expr[] }[] {
  if (!node || typeof node !== 'object') return [];
  const own = (node as { role?: string }).role === 'handover' ? [node as { key: string }] : [];
  return [...own, ...Object.values(node).flatMap(handovers)];
}

// The app shows the notice alone, full screen: a name in a text after it would come too late.
test('every hand-over says in its own text whom the storybook goes to', () => {
  assert.ok(scenarios.length);
  for (const file of scenarios) {
    const read = (name: string) => JSON.parse(readFileSync(new URL(name, content), 'utf8'));
    const strings = read(file.replace('scenario.json', 'strings.en.json'));
    const unnamed = handovers(read(file)).filter(({ key, args }) => {
      const text: string = (strings.strings ?? strings)[key].full;
      return /\bto (Player )?\**\s*$/.test(text) || (text.includes('{0}') && !args?.length);
    });
    assert.deepEqual(
      unnamed.map((h) => h.key),
      [],
      file,
    );
  }
});
