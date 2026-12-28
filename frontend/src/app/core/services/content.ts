import type { Phrases, Scenario, ScenarioExtras, StringTable } from '@chronicle/engine';

/** Everything the app needs to play one scenario (served from `/content/<id>/`). */
export interface ScenarioContent {
  scenario: Scenario;
  strings: StringTable;
  /** The English texts of a translation. */
  source?: StringTable;
  /** Translations of the words the story logic holds; none in English. */
  phrases?: Phrases;
  extras: ScenarioExtras;
}

export const SCENARIOS = [
  { id: 'cost-of-disease', title: 'The Cost of Disease' },
  { id: 'fear-of-the-unknown', title: 'Fear of the Unknown' },
  { id: 'a-time-of-war', title: 'A Time of War' },
] as const;
export type ScenarioId = (typeof SCENARIOS)[number]['id'];

export function isScenarioId(id: unknown): id is ScenarioId {
  return SCENARIOS.some((s) => s.id === id);
}

async function json<T>(url: string, signal?: AbortSignal): Promise<T> {
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`Could not load ${url} (${res.status})`);
  return (await res.json()) as T;
}

export async function loadContent(id: ScenarioId, signal?: AbortSignal): Promise<ScenarioContent> {
  const base = `content/${id}`;
  const [scenario, strings, extras] = await Promise.all([
    json<Scenario>(`${base}/scenario.json`, signal),
    json<StringTable>(`${base}/strings.en.json`, signal),
    json<ScenarioExtras>(`${base}/extras.json`, signal),
  ]);
  return { scenario, strings, extras };
}

/**
 * The content in another language: texts not translated yet stay English. The scenario itself is
 * the same object, so a running game goes on with it.
 */
export async function translateContent(
  id: ScenarioId,
  english: ScenarioContent,
  language: string,
): Promise<ScenarioContent> {
  const [strings, phrases] = await Promise.all([
    json<StringTable>(`content/${id}/strings.${language}.json`),
    json<Phrases>(`content/${id}/phrases.${language}.json`),
  ]);
  return {
    ...english,
    strings: { ...english.strings, ...strings },
    source: english.strings,
    phrases,
  };
}
